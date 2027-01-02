import importlib.util
import datetime as dt
import hashlib
import json
import os
from pathlib import Path
from types import SimpleNamespace
import tempfile
import unittest
from unittest.mock import patch
import plistlib

ROOT = Path(__file__).resolve().parents[2] / 'operations/private-community'


def load(name):
    spec = importlib.util.spec_from_file_location(name, ROOT / (name + '.py'))
    m = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(m)
    return m


ale = load('ale-daily')
installer = load('install-ale')


class TestALE(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.root = Path(tmp.name).resolve()
        self.config = dict(budgetFile=str(self.root / 'budget'), tickConfigPath=str(self.root / 'tick.json'),
                           dailyDispatchPath=str(self.root / 'daily-dispatch.json'))
        self.put('tick.json', dict(dailyDispatchPath=self.config['dailyDispatchPath'],
                                   executorKind='Hermes', prepareStdin=True, prepareCommand=['stub'],
                                   budgetFile=self.config['budgetFile'], hermesAuthorizationFile=str(self.root / 'auth'),
                                   clientOrigin=ale.ORIGIN, workdir=str(self.root)))
        now = dt.datetime.now(dt.timezone.utc)
        self.grant = dict(commit='a'*40, origin=ale.ORIGIN, agent='declarado', purpose='responder',
                          activityId='activity', projectId='project', groupId='group', mandateId='mine',
                          participantId='local', externalInferenceAuthorized=False,
                          startsAt=(now-dt.timedelta(minutes=1)).isoformat(),
                          expiresAt=(now+dt.timedelta(minutes=5)).isoformat())
        self.put('daily-dispatch.json', self.grant)
        self.put('state.json', dict(stage='claimed', mandate_id='mine',
                                    remembered_cookie_sha256=hashlib.sha256(b'a'*64).hexdigest()))
        self.put('cookies.txt', {})
        self.reply = dict(self.grant, participant=dict(id='local'),
                          tasks=[dict(id=str(ale.daily.uuid.uuid4())) for _ in range(2)])

        self.put('auth', dict(self.grant, kind='hermes-executor', version=1,
                              dispatchDir=str(self.root), budgetFile=self.config['budgetFile'],
                              requestId=self.reply['tasks'][1]['id']))

    def _uds(self, executor, grant_executor):
        tick = dict(self.config['tickConfigPath'] and json.loads((self.root/'tick.json').read_text()))
        tick.update(executorKind='LocalUDS', responseExecutor=executor,
                    declaration=dict(provider='llama-uds', model='qwen2.5-coder-3b',
                                    version='1', environment='Mac'))
        self.put('tick.json', tick)
        self.grant['operationAuthority'] = 'ale-uds-v1'
        self.grant['externalInferenceAuthorized'] = True
        identity = dict(agent='declarado', purpose='responder', origin=ale.ORIGIN,
                        declaration=tick['declaration'])
        state = dict(stage='claimed', version=2, mandate_id=self.grant['mandateId'],
                    works={}, remembered_cookie_sha256=hashlib.sha256(b'a'*64).hexdigest(),
                    pending_cookie_sha256='c'*64,
                    fingerprint=hashlib.sha256(json.dumps(identity, sort_keys=True, ensure_ascii=False).encode()).hexdigest())
        self.put('state.json', state)
        self.put('daily-dispatch.json', self.grant)
        self.reply = dict(self.grant, participant=dict(id='local'), executor=grant_executor,
                          tasks=[dict(id=str(ale.daily.uuid.uuid4()), grantId=str(ale.daily.uuid.uuid4()))])
        calls = []
        def call(path, payload, daily):
            calls.append(payload)
            return 200, dict(result=self.reply)
        return lambda ctx: SimpleNamespace(call=call, jar=[SimpleNamespace(
            name='__Host-digitap-coop-remember', domain='beta-homolog.digitap.com.br', value='a'*64)],
            origin=ale.ORIGIN), calls

    def test_uds_legacy_default_executor(self):
        client, calls = self._uds(None, 'llama-uds')
        tick = json.loads((self.root/'tick.json').read_text())
        tick.pop('responseExecutor', None)
        self.put('tick.json', tick)
        result = ale.inspect(self.config, client)
        self.assertEqual(result['status'], 'UDS_LIST_VERIFIED')
        self.assertEqual(calls[0]['executor'], 'llama-uds')

    def test_uds_named_response_executor(self):
        client, calls = self._uds('response:hermes', 'response:hermes')
        result = ale.inspect(self.config, client)
        self.assertEqual(result['status'], 'UDS_LIST_VERIFIED')
        self.assertEqual(calls[0]['executor'], 'response:hermes')

    def test_uds_invalid_selector_before_http(self):
        client, calls = self._uds('bad', 'bad')
        with self.assertRaisesRegex(ValueError, 'EXECUTOR_SELECTOR'):
            ale.inspect(self.config, client)
        self.assertEqual(calls, [])

    def test_uds_cross_response_grant_refused(self):
        client, _ = self._uds('response:hermes', 'response:other')
        with self.assertRaisesRegex(ValueError, 'UDS_GRANT'):
            ale.inspect(self.config, client)

    def test_missing_authorized_source(self):
        self.reply['tasks'].pop()
        with self.assertRaisesRegex(ValueError, 'SOURCE_MISMATCH'):
            ale.inspect(self.config, self.client)

    def put(self, name, value):
        path = self.root / name
        path.write_text(json.dumps(value))
        path.chmod(0o600)

    def client(self, ctx):
        def call(path, payload, daily):
            self.assertEqual((path, payload, daily), ('/api/beta/codex', {'action': 'list'}, True))
            return 200, dict(result=self.reply)
        return SimpleNamespace(call=call, jar=[SimpleNamespace(name='__Host-digitap-coop-remember',
                              domain='beta-homolog.digitap.com.br', value='a'*64)], origin=ale.ORIGIN)

    def test_multiple_sources_no_effect(self):
        for _ in range(2):
            result = ale.inspect(self.config, self.client)
            self.assertEqual(result['visible'], 2)
            self.assertFalse(result['executionEnabled'])

    def test_wrong_executor(self):
        self.reply['participant']['id'] = 'other'
        with self.assertRaisesRegex(ValueError, 'GRANT_MISMATCH'):
            ale.inspect(self.config, self.client)

    def test_expiry_before_transport(self):
        self.put('daily-dispatch.json', dict(self.grant, expiresAt=self.grant['startsAt']))
        with self.assertRaisesRegex(ValueError, 'MANDATE_EXPIRED'):
            ale.inspect(self.config, None)

    def test_restore_on_bootstrap_failure(self):
        f = self.root / 'job.plist'
        f.write_bytes(b'original')
        def command(action, *args):
            return SimpleNamespace(stdout=b'state = waiting', returncode=int(
                action == 'bootstrap' and f.read_bytes() == b'new'))
        with self.assertRaisesRegex(SystemExit, 'ORIGINAL_RELOADED'):
            installer.replace(f, b'original', b'new', 'test', command)
        self.assertEqual(f.read_bytes(), b'original')

    def test_install_restore_roundtrip(self):
        folder = self.root / 'Library/LaunchAgents'
        folder.mkdir(parents=True)
        label = 'br.digitap.astra-dd01-local'
        path = folder / (label + '.plist')
        self.put('supervisor.json', dict(self.config, label=label, executorQualified=False,
                                         discoveryQualified=True))
        old = plistlib.dumps(dict(Label=label, StartInterval=300, ProgramArguments=[
            '/usr/local/bin/node', '/old/coop-dd01-supervisor.mjs', str(self.root / 'supervisor.json')]))
        path.write_bytes(old)
        ok = SimpleNamespace(returncode=0, stdout=b'state = waiting')
        with patch.object(installer.sys, 'platform', 'darwin'), patch.object(Path, 'home', return_value=self.root), \
             patch.object(installer.subprocess, 'run', return_value=ok), patch('builtins.print'):
            with patch.object(installer.sys, 'argv', ['installer','install',str(path)]):
                installer.main()
            job = plistlib.loads(path.read_bytes())
            self.assertEqual(job['EnvironmentVariables']['DIGITAP_HERMES_DISCOVERY'], '1')
            self.assertEqual(job['StartInterval'], 300)
            with patch.object(installer.sys, 'argv', ['installer','restore',str(path)]):
                installer.main()
            self.assertEqual(path.read_bytes(), old)

    def test_uds_reservation_uses_only_claimed_identity(self):
        mandate, source = [str(ale.daily.uuid.uuid4()) for _ in range(2)]
        identity = dict(agent='declarado', purpose='responder', origin=ale.ORIGIN,
                        declaration=dict(provider='llama-uds', model='qwen2.5-coder-3b',
                                         version='1', environment='Mac'))
        state = dict(stage='claimed', version=2, mandate_id=mandate, works={},
                     remembered_cookie_sha256=hashlib.sha256(b'a'*64).hexdigest(),
                     pending_cookie_sha256='c'*64, fingerprint=hashlib.sha256(
                         json.dumps(identity, sort_keys=True, ensure_ascii=False).encode()).hexdigest())
        self.put('state.json', state)
        payload = dict(action='aleReserve', commit='a'*40, attempt=str(ale.daily.uuid.uuid4()), hash='b'*64)
        config = dict(identity, mandateId=mandate, payload=payload, source=source, deadlineEpoch=100,
                      cookies=str(self.root/'cookies.txt'), state=str(self.root/'state.json'))
        client = self.client(None)
        calls = []
        def call(*args):
            calls.append(args)
            return 200, dict(result=dict(status='RESERVED'))
        client.call = call
        with patch.object(ale.daily,'Client',return_value=client):
            result = ale.daily.run_locked(config, self.root/'profile', now=lambda:0)
            self.assertEqual(result['status'], 'RESERVED')
            self.put('state.json', dict(state,stage='new'))
            with self.assertRaisesRegex(ValueError,'AUTHORITY_DENIED'):
                ale.daily.run_locked(config, self.root/'profile', now=lambda:0)
        self.assertEqual(calls,[('/api/beta/codex',payload,True,source)])

    def test_running_no_change(self):
        f = self.root / 'job.plist'
        f.write_bytes(b'original')
        with self.assertRaisesRegex(SystemExit, 'JOB_BUSY'):
            installer.replace(f, b'original', b'new', 'test',
                              lambda *args: SimpleNamespace(stdout=b'state = running', returncode=0))
        self.assertEqual(f.read_bytes(), b'original')


if __name__ == '__main__':
    unittest.main()
