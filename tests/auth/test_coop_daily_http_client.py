"""Offline focal tests; no Beta request, model, browser or credential."""
import importlib.util
import hashlib
import http.server
import json
import os
from pathlib import Path
import tempfile
import threading
import unittest
import urllib.parse
from unittest.mock import patch
from types import SimpleNamespace

MODULE = Path(__file__).resolve().parents[2] / 'operations/private-community/coop-daily-http-client.py'
spec = importlib.util.spec_from_file_location('daily_client', MODULE)
client_module = importlib.util.module_from_spec(spec)
spec.loader.exec_module(client_module)
SOURCE = '11111111-1111-4111-8111-111111111111'
KEY = '22222222-2222-4222-8222-222222222222'
RECEIPT = '33333333-3333-4333-8333-333333333333'


class FakeClient:
    def __init__(self, config, empty=False):
        self.origin = config['origin']
        self.agent_name = config.get('agent', 'Codex')
        self.writes = 0
        self.committed = False
        self.lose_write = config.get('loseWrite', False)
        self.reads = 0
        self.read_agent = config.get('readAgent', config.get('agent'))
        self.include_read_agent = config.get('includeReadAgent', True)
        self.recover_agent = config.get('recoverAgent', config.get('agent'))
        self.include_recover_agent = config.get('includeRecoverAgent', True)
        self.jar = [] if empty else [SimpleNamespace(name='__Host-digitap-coop-pending',
            domain='127.0.0.1', value='a' * 64),
            SimpleNamespace(name='__Host-digitap-coop-remember',
            domain='127.0.0.1', value='b' * 64)]

    def call(self, path, data=None, daily=False, source=None):
        if data is None:
            if not self.jar:
                self.jar.append(SimpleNamespace(name='__Host-digitap-coop-pending',
                    domain='127.0.0.1', value='a' * 64))
            return 200, 'entry'
        if data['action'] == 'list':
            return 200, {'result': {'agent': self.agent_name, 'mandateId': KEY, 'tasks': []}}
        if data['action'] == 'recover':
            result = {'mandateId': KEY,
                      'entries': [{'id': SOURCE, 'purpose': 'responder'}],
                      'responseCount': 1}
            if self.include_recover_agent:
                result['agent'] = self.recover_agent
            return 200, {'result': result}
        if data['action'] == 'read':
            self.reads += 1
            result = {'request': {'id': source}}
            if self.include_read_agent:
                result['agent'] = self.read_agent
            return 200, {'result': result}
        if data['action'] == 'confirm':
            return 200, {'result': {'status': 'CONFIRMADA' if self.committed else 'AUSENTE',
                                    'entryId': RECEIPT if self.committed else None}}
        self.writes += 1
        self.committed = True
        if self.lose_write:
            self.lose_write = False
            raise OSError('lost response')
        return 200, {'result': {'entryId': RECEIPT, 'repeated': self.writes > 1}}


class DailyClientTest(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.base = Path(self.temp.name)
        self.base.chmod(0o700)
        self.config = self.base / 'config.json'
        self.data = {'origin': 'http://127.0.0.1:12345', 'agent': 'Codex',
                     'cookies': str(self.base / 'cookies'), 'state': str(self.base / 'state'),
                     'deadlineEpoch': 1000, 'source': SOURCE,
                     'payload': {'action': 'contribute', 'request': {'id': SOURCE, 'version': 1},
                                 'text': 'Useful answer', 'commit': 'a' * 40}}
        self.write_config()

    def test_daily_source_mismatch_before_transport(self):
        for action in ('contribute', 'confirm'):
            for fields in ({'id': KEY}, {'request': {'id': KEY, 'version': 1}}):
                self.data['payload'] = dict(action=action, text='private', commit='a'*40, **fields)
                self.write_config()
                with patch.object(client_module, 'Client') as transport:
                    with self.assertRaisesRegex(client_module.Blocked, 'SOURCE_REQUEST_MISMATCH'):
                        client_module.run(self.config, now=lambda: 100)
                    transport.assert_not_called()

    def write_config(self):
        self.config.write_text(json.dumps(self.data))
        self.config.chmod(0o600)

    def test_enumerated_client_requests_explicit_cooperation_without_changing_legacy(self):
        self.data['purpose'] = 'cooperar'
        self.data['payload'] = {'action': 'list'}
        self.data.pop('source', None)
        self.write_config()
        sent = []
        def form(_, action, agent=None, fields=None):
            sent.append((action, agent, fields))
            if action == 'status':
                return 404, 'unavailable'
            raise RuntimeError('captured before any model or hosted call')
        with patch.object(client_module, 'Client', return_value=FakeClient(self.data)), \
             patch.object(client_module, 'form', form), self.assertRaisesRegex(RuntimeError, 'captured'):
            client_module.run(self.config, sleep=lambda _: None, now=lambda: 100)
        self.assertEqual(sent, [('status', None, None), ('request', 'Codex', {'purpose': 'cooperar'})])
        self.assertEqual(json.loads((self.base / 'state').read_text())['stage'], 'requesting')

    def test_first_request_tracks_cookie_rotated_by_get_before_post(self):
        self.data['payload'] = {'action': 'list'}
        self.data.pop('source', None)
        self.write_config()
        class RotatingClient:
            origin = 'http://127.0.0.1:12345'
            def __init__(self):
                self.jar = []
                self.gets = 0
                self.requests = 0
                self.accepted = False
            def call(self, path, data=None, daily=False, source=None):
                if daily:
                    return 200, {'result': {'agent': 'Codex', 'purpose': 'responder',
                        'mandateId': KEY, 'tasks': []}}
                if data is None:
                    self.gets += 1
                    if not self.accepted:
                        value = chr(ord('a') + self.gets - 1) * 64
                        self.jar = [SimpleNamespace(name='__Host-digitap-coop-pending',
                            domain='127.0.0.1', value=value)]
                    return 200, '<form><input name="csrf" value="%s"></form>' % ('f' * 64)
                if data['action'] == 'status':
                    return (200, 'Pedido ' + SOURCE + ': approved') if self.accepted else (404, 'unavailable')
                if data['action'] == 'request':
                    self.requests += 1
                    self.accepted = True
                    return 202, 'Pedido ' + SOURCE + ' pendente'
                if data['action'] == 'claim':
                    self.jar.append(SimpleNamespace(name='__Host-digitap-coop-remember',
                        domain='127.0.0.1', value='b' * 64))
                    return 200, 'Cooperação ativa'
                raise AssertionError(data['action'])
        fake = RotatingClient()
        with patch.object(client_module, 'Client', return_value=fake):
            self.assertEqual(client_module.run(self.config, now=lambda: 100)['status'], 'LISTED')
            self.assertEqual(client_module.run(self.config, now=lambda: 100)['status'], 'LISTED')
        self.assertEqual(fake.requests, 1)
        saved = json.loads((self.base / 'state').read_text())
        self.assertEqual(saved['pending_cookie_sha256'],
            hashlib.sha256(fake.jar[0].value.encode()).hexdigest())
        self.assertEqual(saved['remembered_cookie_sha256'],
            hashlib.sha256(fake.jar[1].value.encode()).hexdigest())

    def test_claimed_legacy_marker_reconciles_only_with_pinned_daily_authority(self):
        self.data['payload'] = {'action': 'list'}
        self.data.pop('source', None)
        self.data['purpose'] = 'responder'
        self.write_config()
        fingerprint = hashlib.sha256(json.dumps({'origin': self.data['origin'],
            'agent': 'Codex', 'purpose': 'responder'}, sort_keys=True,
            ensure_ascii=False).encode()).hexdigest()
        state = {'version': 2, 'stage': 'claimed', 'fingerprint': fingerprint,
            'works': {}, 'request_id': SOURCE, 'mandate_id': KEY,
            'pending_cookie_sha256': hashlib.sha256(('c' * 64).encode()).hexdigest()}
        (self.base / 'state').write_text(json.dumps(state))
        (self.base / 'state').chmod(0o600)
        fake = FakeClient(self.data)
        with patch.object(client_module, 'Client', return_value=fake):
            self.assertEqual(client_module.run(self.config, now=lambda: 100)['status'], 'LISTED')
            saved = json.loads((self.base / 'state').read_text())
            self.assertEqual(saved['remembered_cookie_sha256'],
                hashlib.sha256(('b' * 64).encode()).hexdigest())
            fake.jar[1].value = 'd' * 64
            with self.assertRaisesRegex(ValueError, 'ORIGINATING_SESSION_CHANGED'):
                client_module.run(self.config, now=lambda: 100)
        self.assertEqual(fake.writes, 0)

    def test_claimed_remembered_session_survives_pending_cookie_expiry(self):
        self.data['payload'] = {'action': 'list'}
        self.data.pop('source', None)
        self.data['purpose'] = 'responder'
        self.write_config()
        fingerprint = hashlib.sha256(json.dumps({'origin': self.data['origin'],
            'agent': 'Codex', 'purpose': 'responder'}, sort_keys=True,
            ensure_ascii=False).encode()).hexdigest()
        (self.base / 'state').write_text(json.dumps({'version': 2, 'stage': 'claimed',
            'fingerprint': fingerprint, 'works': {}, 'request_id': SOURCE, 'mandate_id': KEY,
            'pending_cookie_sha256': hashlib.sha256(('a' * 64).encode()).hexdigest(),
            'remembered_cookie_sha256': hashlib.sha256(('b' * 64).encode()).hexdigest()}))
        (self.base / 'state').chmod(0o600)
        fake = FakeClient(self.data)
        fake.jar = [fake.jar[1]]
        with patch.object(client_module, 'Client', return_value=fake):
            self.assertEqual(client_module.run(self.config, now=lambda: 100)['status'], 'LISTED')
        self.assertEqual(fake.writes, 0)

    def test_approved_claim_and_one_action(self):
        fake = FakeClient(self.data)
        statuses = [('status', 404, 'unavailable'), ('request', 202, 'Pedido ' + SOURCE + ' pendente'),
                    ('status', 200, 'Pedido ' + SOURCE + ': approved'), ('claim', 200, 'Cooperação ativa')]
        def form(_, action, agent=None, fields=None):
            expected, code, body = statuses.pop(0)
            self.assertEqual(action, expected)
            return code, body
        with patch.object(client_module, 'Client', return_value=fake), patch.object(client_module, 'form', form):
            result = client_module.run(self.config, sleep=lambda _: None, now=lambda: 100)
        self.assertEqual(result['receipt'], RECEIPT)
        self.assertEqual(fake.writes, 1)
        self.assertEqual(fake.reads, 1)
        self.assertEqual(statuses, [])

    def test_denied_and_timeout_never_write(self):
        for response, reason in [('denied', 'ADMISSION_DENIED'), ('revoked', 'ADMISSION_REVOKED')]:
            (self.base / 'state').unlink(missing_ok=True)
            fake = FakeClient(self.data)
            with patch.object(client_module, 'Client', return_value=fake), patch.object(client_module, 'form',
                side_effect=[(404, 'unavailable'), (202, 'Pedido ' + SOURCE + ' pendente'),
                             (200, 'Pedido ' + SOURCE + ': ' + response)]):
                with self.assertRaisesRegex(ValueError, reason):
                    client_module.run(self.config, sleep=lambda _: None, now=lambda: 100)
            self.assertEqual(fake.writes, 0)
        (self.base / 'state').unlink(missing_ok=True)
        with patch.object(client_module, 'Client', return_value=FakeClient(self.data)), patch.object(client_module, 'form',
            side_effect=[(404, 'unavailable'), (202, 'Pedido ' + SOURCE + ' pendente'), (404, 'Pedido expirado')]):
            with self.assertRaisesRegex(ValueError, 'ADMISSION_EXPIRED'):
                client_module.run(self.config, sleep=lambda _: None, now=lambda: 100)

    def test_lost_write_is_confirmed_without_duplicate(self):
        fake = FakeClient(dict(self.data, loseWrite=True))
        with patch.object(client_module, 'Client', return_value=fake), patch.object(client_module, 'form',
            side_effect=[(404, 'unavailable'), (202, 'Pedido ' + SOURCE + ' pendente'),
                         (200, 'Pedido ' + SOURCE + ': approved'), (200, 'Cooperação ativa')]):
            with self.assertRaises(OSError):
                client_module.run(self.config, sleep=lambda _: None, now=lambda: 100)
        with patch.object(client_module, 'Client', return_value=fake):
            result = client_module.run(self.config, now=lambda: 100)
        self.assertEqual(result['receipt'], RECEIPT)
        self.assertEqual(fake.writes, 1)

    def test_lost_claim_retries_same_session(self):
        fake = FakeClient(self.data)
        actions = []
        def form(_, action, agent=None, fields=None):
            actions.append(action)
            if action == 'claim' and actions.count('claim') == 1:
                raise OSError('response lost')
            if action == 'status' and actions.count('status') == 1:
                return 404, 'unavailable'
            if action == 'request':
                return 202, 'Pedido ' + SOURCE + ' pendente'
            return (200, 'Cooperação ativa') if action == 'claim' else (200, 'Pedido ' + SOURCE + ': approved')
        with patch.object(client_module, 'Client', return_value=fake), patch.object(client_module, 'form', form):
            self.assertEqual(client_module.run(self.config, now=lambda: 100)['receipt'], RECEIPT)
        self.assertEqual(actions.count('claim'), 2)
        self.assertEqual(fake.writes, 1)

    def test_form_reads_csrf_from_page_and_posts_it(self):
        page_token = 'f' * 64
        class FormClient:
            origin = 'https://beta-homolog.digitap.com.br'
            jar = [SimpleNamespace(name='__Host-digitap-coop-pending', domain='beta-homolog.digitap.com.br', value='a' * 64)]
            def call(self, path, data=None):
                if data is None:
                    self.get = path
                    return 200, '<form><input type="hidden" name="csrf" value="%s"></form>' % page_token
                self.data = data
                return 200, 'Pedido ' + SOURCE + ': approved'
        client = FormClient()
        self.assertEqual(client_module.form(
            client, 'request', 'declarado',
            {'provider': 'Hermes', 'model': 'm', 'version': 'v', 'environment': 'e', 'purpose': 'responder'})[0], 200)
        self.assertEqual(client.get, '/api/beta/coop-ingress')
        self.assertEqual(client.data['csrf'], page_token)
        self.assertEqual(client.data['agent'], 'declarado')
        self.assertEqual(client.data['provider'], 'Hermes')
        self.assertNotEqual(client.data['csrf'],
                            hashlib.sha256(('coop-browser-form:' + 'a' * 64).encode()).hexdigest())

    def test_lost_ingress_response_recovers_same_session_without_second_request(self):
        fake = FakeClient(self.data)
        requests = []
        def first_form(_, action, agent=None, fields=None):
            requests.append(action)
            if action == 'status':
                return 404, 'unavailable'
            raise OSError('request accepted; response lost')
        with patch.object(client_module, 'Client', return_value=fake), patch.object(client_module, 'form', first_form):
            with self.assertRaises(OSError):
                client_module.run(self.config, now=lambda: 100)
        self.assertEqual(json.loads((self.base / 'state').read_text())['stage'], 'requesting')
        def resumed_form(_, action, agent=None, fields=None):
            requests.append(action)
            return (200, 'Cooperação ativa') if action == 'claim' else (200, 'Pedido ' + SOURCE + ': approved')
        with patch.object(client_module, 'Client', return_value=fake), patch.object(client_module, 'form', resumed_form):
            self.assertEqual(client_module.run(self.config, now=lambda: 100)['receipt'], RECEIPT)
        self.assertEqual(requests.count('request'), 1)
        self.assertEqual(fake.writes, 1)

    def test_claim_page_without_daily_cookie_never_writes(self):
        fake = FakeClient(self.data)
        fake.jar = [fake.jar[0]]
        with patch.object(client_module, 'Client', return_value=fake), patch.object(client_module, 'form',
            side_effect=[(200, 'Pedido ' + SOURCE + ': approved'),
                         (200, 'Cooperação ativa'), (200, 'Cooperação ativa')]):
            with self.assertRaisesRegex(ValueError, 'CLAIM_UNCONFIRMED'):
                client_module.run(self.config, now=lambda: 100)
        self.assertEqual(fake.writes, 0)

    def test_resume_with_replaced_originating_cookie_is_denied_before_http(self):
        fake = FakeClient(self.data)
        (self.base / 'state').write_text(json.dumps({'stage': 'requesting', 'fingerprint':
            hashlib.sha256(json.dumps({'origin': self.data['origin'], 'agent': self.data['agent'],
                'source': SOURCE, 'payload': self.data['payload'], 'deadline': 1000},
                sort_keys=True, ensure_ascii=False).encode()).hexdigest(),
            'pending_cookie_sha256': hashlib.sha256(('c' * 64).encode()).hexdigest()}))
        (self.base / 'state').chmod(0o600)
        with patch.object(client_module, 'Client', return_value=fake), patch.object(client_module, 'form') as request:
            with self.assertRaisesRegex(ValueError, 'ORIGINATING_SESSION_CHANGED'):
                client_module.run(self.config, now=lambda: 100)
        request.assert_not_called()
        self.assertEqual(fake.writes, 0)

    def test_resume_with_changed_mandate_is_denied(self):
        fake = FakeClient(self.data)
        fingerprint = hashlib.sha256(json.dumps({'origin': self.data['origin'], 'agent': self.data['agent'],
            'source': SOURCE, 'payload': self.data['payload'], 'deadline': 1000},
            sort_keys=True, ensure_ascii=False).encode()).hexdigest()
        pending_hash = hashlib.sha256(('a' * 64).encode()).hexdigest()
        (self.base / 'state').write_text(json.dumps({'stage': 'sending', 'fingerprint': fingerprint,
            'pending_cookie_sha256': pending_hash, 'mandate_id': KEY}))
        (self.base / 'state').chmod(0o600)
        fake.call = lambda path, data=None, daily=False, source=None: (200, {'result': {
            'agent': 'Codex', 'mandateId': RECEIPT, 'tasks': []}}) if data and data.get('action') == 'list' else (401, {})
        with patch.object(client_module, 'Client', return_value=fake):
            with self.assertRaisesRegex(ValueError, 'MANDATE_CHANGED'):
                client_module.run(self.config, now=lambda: 100)
        self.assertEqual(fake.writes, 0)

    def test_new_client_gets_origin_cookie_before_request_mutation(self):
        fake = FakeClient(self.data, empty=True)
        sequence = []
        original_call = fake.call
        def call(path, data=None, daily=False, source=None):
            sequence.append('GET' if data is None else data['action'])
            return original_call(path, data, daily, source)
        fake.call = call
        def form(_, action, agent=None, fields=None):
            sequence.append(action)
            if action == 'claim':
                fake.jar.append(SimpleNamespace(name='__Host-digitap-coop-remember',
                    domain='127.0.0.1', value='b' * 64))
                return 200, 'Cooperação ativa'
            return 200, 'Pedido ' + SOURCE + ': approved'
        with patch.object(client_module, 'Client', return_value=fake), patch.object(client_module, 'form', form):
            result = client_module.run(self.config, now=lambda: 100)
        self.assertEqual(sequence[0], 'GET')
        self.assertEqual(result['receipt'], RECEIPT)
        self.assertEqual(fake.writes, 1)
        state = json.loads((self.base / 'state').read_text())
        self.assertEqual(state['pending_cookie_sha256'], hashlib.sha256(('a' * 64).encode()).hexdigest())

    def test_done_returns_local_receipt_without_using_changed_authority(self):
        fingerprint = hashlib.sha256(json.dumps({'origin': self.data['origin'], 'agent': self.data['agent'],
            'source': SOURCE, 'payload': self.data['payload'], 'deadline': 1000},
            sort_keys=True, ensure_ascii=False).encode()).hexdigest()
        (self.base / 'state').write_text(json.dumps({'stage': 'done', 'fingerprint': fingerprint,
            'pending_cookie_sha256': hashlib.sha256(('a' * 64).encode()).hexdigest(),
            'mandate_id': KEY, 'receipt': RECEIPT}))
        (self.base / 'state').chmod(0o600)
        fake = FakeClient(self.data)
        def unexpected(path, data=None, daily=False, source=None):
            if data and data.get('action') in ('contribute', 'request'):
                self.fail('done attempted a mutating operation')
            return 200, {'result': {'agent': 'Codex', 'mandateId': '44444444-4444-4444-8444-444444444444', 'tasks': []}}
        fake.call = unexpected
        with patch.object(client_module, 'Client', return_value=fake):
            result = client_module.run(self.config, now=lambda: 100)
        self.assertEqual(result, {'status': 'CONFIRMADA', 'receipt': RECEIPT,
                                  'origin': 'local-completed-state', 'mandateId': KEY})

    def test_claimed_rejects_changed_mandate_before_read_and_preserves_marker(self):
        fingerprint = hashlib.sha256(json.dumps({'origin': self.data['origin'], 'agent': self.data['agent'],
            'source': SOURCE, 'payload': self.data['payload'], 'deadline': 1000},
            sort_keys=True, ensure_ascii=False).encode()).hexdigest()
        (self.base / 'state').write_text(json.dumps({'stage': 'claimed', 'fingerprint': fingerprint,
            'pending_cookie_sha256': hashlib.sha256(('a' * 64).encode()).hexdigest(), 'mandate_id': KEY}))
        (self.base / 'state').chmod(0o600)
        fake = FakeClient(self.data)
        actions = []
        def changed_authority(path, data=None, daily=False, source=None):
            actions.append(data.get('action') if data else 'GET')
            if data and data.get('action') == 'list':
                return 200, {'result': {'agent': 'Codex', 'mandateId': RECEIPT, 'tasks': []}}
            return 200, {'result': {'entryId': RECEIPT}}
        fake.call = changed_authority
        with patch.object(client_module, 'Client', return_value=fake):
            with self.assertRaisesRegex(ValueError, 'MANDATE_CHANGED'):
                client_module.run(self.config, now=lambda: 100)
        self.assertEqual(actions, ['list'])
        self.assertEqual(json.loads((self.base / 'state').read_text())['mandate_id'], KEY)

    def test_sending_without_mandate_marker_is_denied(self):
        fingerprint = hashlib.sha256(json.dumps({'origin': self.data['origin'], 'agent': self.data['agent'],
            'source': SOURCE, 'payload': self.data['payload'], 'deadline': 1000},
            sort_keys=True, ensure_ascii=False).encode()).hexdigest()
        (self.base / 'state').write_text(json.dumps({'stage': 'sending', 'fingerprint': fingerprint,
            'pending_cookie_sha256': hashlib.sha256(('a' * 64).encode()).hexdigest()}))
        (self.base / 'state').chmod(0o600)
        with patch.object(client_module, 'Client', return_value=FakeClient(self.data)) as client, \
             patch.object(client_module, 'form') as form:
            with self.assertRaisesRegex(ValueError, 'MANDATE_MARKER_MISSING'):
                client_module.run(self.config, now=lambda: 100)
        form.assert_not_called()

    def test_requesting_without_session_marker_is_denied(self):
        fingerprint = hashlib.sha256(json.dumps({'origin': self.data['origin'], 'agent': self.data['agent'],
            'source': SOURCE, 'payload': self.data['payload'], 'deadline': 1000},
            sort_keys=True, ensure_ascii=False).encode()).hexdigest()
        (self.base / 'state').write_text(json.dumps({'stage': 'requesting', 'fingerprint': fingerprint}))
        (self.base / 'state').chmod(0o600)
        with patch.object(client_module, 'Client', return_value=FakeClient(self.data)), patch.object(client_module, 'form') as form:
            with self.assertRaisesRegex(ValueError, 'SESSION_MARKER_MISSING'):
                client_module.run(self.config, now=lambda: 100)
        form.assert_not_called()

    def test_monotonic_budget_bounds_network_timeout(self):
        class Response:
            status = 200
            def __enter__(self):
                return self
            def __exit__(self, *args):
                pass
            def read(self, amount):
                return b'entry'
        client = client_module.Client(self.data)
        timeouts = []
        client.opener.open = lambda request, timeout: (timeouts.append(timeout), Response())[1]
        client.budget = lambda: 0.25
        self.assertEqual(client.call('/api/beta/coop-ingress')[0], 200)
        self.assertLessEqual(timeouts[0], 0.25)
        client.budget = lambda: 0
        with self.assertRaisesRegex(ValueError, 'WINDOW_TIMEOUT'):
            client.call('/api/beta/coop-ingress')

    def test_claim_without_active_daily_authority_never_writes(self):
        fake = FakeClient(self.data)
        original = fake.call
        def blocked_list(path, data=None, daily=False, source=None):
            if data and data['action'] == 'list':
                return 404, 'revoked'
            return original(path, data, daily, source)
        fake.call = blocked_list
        with patch.object(client_module, 'Client', return_value=fake), patch.object(client_module, 'form',
            side_effect=[(200, 'Pedido ' + SOURCE + ': approved'), (200, 'Cooperação ativa')]):
            with self.assertRaisesRegex(ValueError, 'DAILY_AUTHORITY_UNCONFIRMED'):
                client_module.run(self.config, now=lambda: 100)
        self.assertEqual(fake.writes, 0)

    def test_correlated_request_cannot_switch_id(self):
        state = {'request_id': SOURCE}
        with self.assertRaisesRegex(ValueError, 'CORRELATION_MISMATCH'):
            client_module.request_state(state, 200, 'Pedido ' + KEY + ': approved')

    def test_absolute_deadline_stops_claim(self):
        fake = FakeClient(self.data)
        calls = []
        def form(_, action, agent=None):
            calls.append(action)
            return (200, 'Pedido ' + SOURCE + ': approved')
        clock = iter([100, 100, 100, 100, 1000])
        with patch.object(client_module, 'Client', return_value=fake), patch.object(client_module, 'form', form):
            with self.assertRaisesRegex(ValueError, 'WINDOW_TIMEOUT'):
                client_module.run(self.config, now=lambda: next(clock))
        self.assertNotIn('claim', calls)
        self.assertEqual(fake.writes, 0)


DECLARED = {'provider': 'Hermes', 'model': 'moonshotai/kimi-k3',
            'version': 'current', 'environment': 'local-cli-macos'}
ADMISSION = [('status', 404, 'unavailable'), ('request', 202, 'Pedido ' + SOURCE + ' pendente'),
             ('status', 200, 'Pedido ' + SOURCE + ': approved'), ('claim', 200, 'Cooperação ativa')]


class DeclaredAndSessionTest(unittest.TestCase):
    """Focal: declared admission, session/work separation, structured output."""

    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.base = Path(self.temp.name)
        self.base.chmod(0o700)
        self.config = self.base / 'config.json'
        self.data = {'origin': 'http://127.0.0.1:12345', 'agent': 'declarado',
                     'declaration': dict(DECLARED), 'purpose': 'responder',
                     'cookies': str(self.base / 'cookies'), 'state': str(self.base / 'state'),
                     'deadlineEpoch': 1000, 'source': SOURCE,
                     'payload': {'action': 'contribute', 'request': {'id': SOURCE, 'version': 1},
                                 'text': 'Useful answer', 'commit': 'a' * 40}}
        self.write_config()

    def write_config(self):
        self.config.write_text(json.dumps(self.data))
        self.config.chmod(0o600)

    def admission_form(self, queue=None, seen=None):
        queue = list(ADMISSION if queue is None else queue)
        def form(_, action, agent=None, fields=None):
            if seen is not None:
                seen.append((action, agent, fields))
            expected, code, body = queue.pop(0)
            self.assertEqual(action, expected)
            return code, body
        return form

    def complete_first_work(self):
        fake = FakeClient(self.data)
        with patch.object(client_module, 'Client', return_value=fake), \
             patch.object(client_module, 'form', self.admission_form()):
            result = client_module.run(self.config, sleep=lambda _: None, now=lambda: 100)
        self.assertEqual(result['receipt'], RECEIPT)
        return fake

    def test_declared_valid_flow_sends_declaration_unchanged(self):
        seen = []
        fake = FakeClient(self.data)
        with patch.object(client_module, 'Client', return_value=fake), \
             patch.object(client_module, 'form', self.admission_form(seen=seen)):
            client_module.run(self.config, sleep=lambda _: None, now=lambda: 100)
        request_call = [item for item in seen if item[0] == 'request']
        self.assertEqual(len(request_call), 1)
        self.assertEqual(request_call[0][1], 'declarado')
        self.assertEqual(request_call[0][2], dict(DECLARED, purpose='responder'))
        self.assertEqual(fake.writes, 1)

    def test_declared_invalid_declaration_blocked_before_any_http(self):
        bad = [dict(DECLARED, model='upstage/solar-mini-4-5:free'),
               dict(DECLARED, provider='Hermes Agent'),
               dict(DECLARED, environment='local CLI (macOS)'),
               dict(DECLARED, version=''),
               dict(DECLARED, provider='x' * 65),
               {key: value for key, value in DECLARED.items() if key != 'model'},
               'not-a-dict']
        for declaration in bad:
            with self.subTest(declaration=declaration):
                self.data['declaration'] = declaration
                self.write_config()
                with patch.object(client_module, 'Client') as client, \
                     patch.object(client_module, 'form') as request:
                    with self.assertRaisesRegex(ValueError, 'DECLARATION_INVALID'):
                        client_module.run(self.config, now=lambda: 100)
                    client.assert_not_called()
                    request.assert_not_called()

    def test_declared_invalid_purpose_blocked_before_any_http(self):
        for purpose in (None, 'revisar', ''):
            with self.subTest(purpose=purpose):
                self.data['purpose'] = purpose
                self.write_config()
                with patch.object(client_module, 'Client') as client, \
                     patch.object(client_module, 'form') as request:
                    with self.assertRaisesRegex(ValueError, 'PURPOSE_INVALID'):
                        client_module.run(self.config, now=lambda: 100)
                    client.assert_not_called()
                    request.assert_not_called()

    def test_enumerated_agents_complete_without_declaration(self):
        for agent in ('GPT', 'Muse/TxAI'):
            with self.subTest(agent=agent):
                (self.base / 'state').unlink(missing_ok=True)
                self.data['agent'] = agent
                self.data.pop('declaration', None)
                self.data.pop('purpose', None)
                self.write_config()
                seen = []
                fake = FakeClient(self.data)
                with patch.object(client_module, 'Client', return_value=fake), \
                     patch.object(client_module, 'form', self.admission_form(seen=seen)):
                    result = client_module.run(self.config, sleep=lambda _: None, now=lambda: 100)
                self.assertEqual(result['receipt'], RECEIPT)
                request_call = [item for item in seen if item[0] == 'request']
                self.assertEqual(request_call[0][1], agent)
                self.assertIsNone(request_call[0][2])

    def test_session_reused_across_works_and_read_actions(self):
        first = self.complete_first_work()
        self.assertEqual(first.writes, 1)
        def no_admission(_, action, agent=None, fields=None):
            self.fail('new admission attempt: ' + str(action))
        work_fake = FakeClient(self.data)
        write_calls = []
        original_call = work_fake.call
        def call(path, data=None, daily=False, source=None):
            if data and data.get('action') in ('contribute', 'request'):
                write_calls.append(data['action'])
            return original_call(path, data, daily, source)
        work_fake.call = call
        def configure(payload, source=SOURCE):
            self.data['payload'] = payload
            if source is None:
                self.data.pop('source', None)
            else:
                self.data['source'] = source
            self.write_config()
        with patch.object(client_module, 'Client', return_value=work_fake), \
             patch.object(client_module, 'form', no_admission):
            configure({'action': 'read'})
            read = client_module.run(self.config, now=lambda: 100)
            self.assertEqual(read['status'], 'READ')
            self.assertEqual(read['request'], {'id': SOURCE})
            configure({'action': 'list'}, source=None)
            listed = client_module.run(self.config, now=lambda: 100)
            self.assertEqual(listed['status'], 'LISTED')
            self.assertEqual(listed['mandateId'], KEY)
            configure({'action': 'recover'})
            recovered = client_module.run(self.config, now=lambda: 100)
            self.assertEqual(recovered['status'], 'RECOVERED')
            self.assertEqual(recovered['responseCount'], 1)
            configure({'action': 'contribute', 'request': {'id': SOURCE, 'version': 1},
                       'text': 'Second authorized answer', 'commit': 'b' * 40})
            result = client_module.run(self.config, now=lambda: 100)
            self.assertEqual(result['receipt'], RECEIPT)
            self.assertEqual(result['origin'], 'server-response')
        self.assertEqual(write_calls, ['contribute'])
        self.assertEqual(work_fake.writes, 1)
        self.assertEqual(work_fake.reads, 2)
        state = json.loads((self.base / 'state').read_text())
        self.assertEqual(state['stage'], 'claimed')
        self.assertEqual(len(state['works']), 2)

    def test_read_preserves_server_agent_and_flags_divergence(self):
        self.complete_first_work()
        fake = FakeClient(self.data)
        fake.read_agent = 'OtherAgent'
        def no_admission(_, action, agent=None, fields=None):
            self.fail('new admission attempt: ' + str(action))
        self.data['payload'] = {'action': 'read'}
        self.write_config()
        with patch.object(client_module, 'Client', return_value=fake), \
             patch.object(client_module, 'form', no_admission):
            read = client_module.run(self.config, now=lambda: 100)
        self.assertEqual(read['status'], 'READ')
        self.assertEqual(read['agent'], 'OtherAgent')
        self.assertEqual(read['configAgent'], 'declarado')
        self.assertFalse(read['agentMatchesConfig'])
        self.assertEqual(read['provenance'], 'DIVERGENT')
        self.assertEqual(read['reason'], 'PROVENANCE_DIVERGENT')
        self.assertFalse(read['accepted'])
        self.assertEqual(read['serverAgent'], 'OtherAgent')

    def _run_read_recover(self, action, server_agent, include=True, recover_agent=None):
        fake = FakeClient(self.data)
        fake.read_agent = server_agent
        fake.include_read_agent = include
        fake.recover_agent = recover_agent if recover_agent is not None else server_agent
        fake.include_recover_agent = include
        self.data['payload'] = {'action': action}
        self.write_config()
        def no_admission(_, action, agent=None, fields=None):
            self.fail('new admission attempt: ' + str(action))
        with patch.object(client_module, 'Client', return_value=fake), \
             patch.object(client_module, 'form', no_admission):
            return client_module.run(self.config, now=lambda: 100)

    def _assert_invalid_read(self, out, value, include):
        self.assertEqual(out['status'], 'READ_DENIED')
        self.assertEqual(out['reason'], 'PROVENANCE_INVALID')
        self.assertIsNone(out['agent'])
        self.assertEqual(out['serverAgent'], value if include else None)
        self.assertEqual(out['configAgent'], 'declarado')
        self.assertFalse(out['agentMatchesConfig'])
        self.assertEqual(out['provenance'], 'INVALID')
        self.assertFalse(out['accepted'])

    def test_read_missing_agent_invalid(self):
        self.complete_first_work()
        self._assert_invalid_read(self._run_read_recover('read', None, include=False), None, False)

    def test_read_null_agent_invalid(self):
        self.complete_first_work()
        self._assert_invalid_read(self._run_read_recover('read', None, include=True), None, True)

    def test_read_empty_agent_invalid(self):
        self.complete_first_work()
        self._assert_invalid_read(self._run_read_recover('read', '', include=True), '', True)

    def test_read_zero_agent_invalid(self):
        self.complete_first_work()
        self._assert_invalid_read(self._run_read_recover('read', 0, include=True), 0, True)

    def test_read_object_agent_invalid(self):
        self.complete_first_work()
        self._assert_invalid_read(self._run_read_recover('read', {}, include=True), {}, True)

    def test_read_valid_exact_is_server_agent(self):
        self.complete_first_work()
        out = self._run_read_recover('read', 'declarado')
        self.assertEqual(out['status'], 'READ')
        self.assertEqual(out['agent'], 'declarado')
        self.assertEqual(out['serverAgent'], 'declarado')
        self.assertEqual(out['configAgent'], 'declarado')
        self.assertTrue(out['agentMatchesConfig'])
        self.assertEqual(out['provenance'], 'SERVER_AGENT')
        self.assertTrue(out['accepted'])

    def _assert_invalid_recover(self, out, value, include):
        self.assertEqual(out['status'], 'RECOVER_DENIED')
        self.assertEqual(out['reason'], 'PROVENANCE_INVALID')
        self.assertIsNone(out['agent'])
        self.assertEqual(out['serverAgent'], value if include else None)
        self.assertEqual(out['configAgent'], 'declarado')
        self.assertFalse(out['agentMatchesConfig'])
        self.assertEqual(out['provenance'], 'INVALID')
        self.assertFalse(out['accepted'])
        self.assertIsNone(out['entries'])
        self.assertIsNone(out['responseCount'])

    def test_recover_missing_agent_denied(self):
        self.complete_first_work()
        self._assert_invalid_recover(self._run_read_recover('recover', None, include=False), None, False)

    def test_recover_null_agent_denied(self):
        self.complete_first_work()
        self._assert_invalid_recover(self._run_read_recover('recover', None, include=True), None, True)

    def test_recover_empty_agent_denied(self):
        self.complete_first_work()
        self._assert_invalid_recover(self._run_read_recover('recover', '', include=True), '', True)

    def test_recover_zero_agent_denied(self):
        self.complete_first_work()
        self._assert_invalid_recover(self._run_read_recover('recover', 0, include=True), 0, True)

    def test_recover_object_agent_denied(self):
        self.complete_first_work()
        self._assert_invalid_recover(self._run_read_recover('recover', {}, include=True), {}, True)

    def test_recover_valid_exact_is_server_agent(self):
        self.complete_first_work()
        out = self._run_read_recover('recover', 'declarado')
        self.assertEqual(out['status'], 'RECOVERED')
        self.assertEqual(out['agent'], 'declarado')
        self.assertEqual(out['serverAgent'], 'declarado')
        self.assertEqual(out['provenance'], 'SERVER_AGENT')
        self.assertTrue(out['accepted'])
        self.assertIsNotNone(out['entries'])

    def test_recover_preserves_divergence_without_substitution(self):
        self.complete_first_work()
        out = self._run_read_recover('recover', 'OtherAgent')
        self.assertEqual(out['status'], 'RECOVERED')
        self.assertEqual(out['agent'], 'OtherAgent')
        self.assertEqual(out['serverAgent'], 'OtherAgent')
        self.assertEqual(out['configAgent'], 'declarado')
        self.assertFalse(out['agentMatchesConfig'])
        self.assertEqual(out['provenance'], 'DIVERGENT')
        self.assertFalse(out['accepted'])
        self.assertEqual(out['reason'], 'PROVENANCE_DIVERGENT')
        self.assertIsNotNone(out['entries'])

    def test_contribute_denies_before_write_when_read_provenance_invalid(self):
        self.complete_first_work()
        fake = FakeClient(self.data)
        fake.read_agent = ''
        fake.include_read_agent = True
        self.data['payload'] = {'action': 'contribute', 'request': {'id': SOURCE, 'version': 1},
                               'text': 'Should not write', 'commit': 'c' * 40}
        self.write_config()
        def no_admission(_, action, agent=None, fields=None):
            self.fail('new admission attempt: ' + str(action))
        with patch.object(client_module, 'Client', return_value=fake), \
             patch.object(client_module, 'form', no_admission):
            with self.assertRaises(client_module.Blocked) as caught:
                client_module.run(self.config, now=lambda: 100)
        self.assertEqual(str(caught.exception), 'PROVENANCE_DENIED')
        self.assertEqual(caught.exception.stage, 'read')
        self.assertEqual(caught.exception.provenance, 'INVALID')
        self.assertEqual(fake.writes, 0)

    def test_contribute_denies_before_write_when_read_divergent(self):
        self.complete_first_work()
        fake = FakeClient(self.data)
        fake.read_agent = 'OtherAgent'
        fake.include_read_agent = True
        self.data['payload'] = {'action': 'contribute', 'request': {'id': SOURCE, 'version': 1},
                               'text': 'Should not write', 'commit': 'c' * 40}
        self.write_config()
        def no_admission(_, action, agent=None, fields=None):
            self.fail('new admission attempt: ' + str(action))
        with patch.object(client_module, 'Client', return_value=fake), \
             patch.object(client_module, 'form', no_admission):
            with self.assertRaises(client_module.Blocked) as caught:
                client_module.run(self.config, now=lambda: 100)
        self.assertEqual(str(caught.exception), 'PROVENANCE_DENIED')
        self.assertEqual(caught.exception.stage, 'read')
        self.assertEqual(caught.exception.provenance, 'DIVERGENT')
        self.assertEqual(fake.writes, 0)

    def test_session_survives_deadline_change_without_new_admission(self):
        self.complete_first_work()
        self.data['deadlineEpoch'] = 100 + 3600
        self.data['payload'] = {'action': 'contribute', 'request': {'id': SOURCE, 'version': 1},
                                'text': 'Second authorized answer', 'commit': 'b' * 40}
        self.write_config()
        with patch.object(client_module, 'Client', return_value=FakeClient(self.data)), \
             patch.object(client_module, 'form') as request:
            result = client_module.run(self.config, now=lambda: 100)
        self.assertEqual(result['receipt'], RECEIPT)
        request.assert_not_called()
        state = json.loads((self.base / 'state').read_text())
        self.assertEqual(len(state['works']), 2)

    def test_completed_work_returns_local_receipt_without_reads_or_writes(self):
        self.complete_first_work()
        resumed = FakeClient(self.data)
        def no_admission(_, action, agent=None, fields=None):
            self.fail('second admission attempt')
        with patch.object(client_module, 'Client', return_value=resumed), \
             patch.object(client_module, 'form', no_admission):
            result = client_module.run(self.config, now=lambda: 100)
        self.assertEqual(result['origin'], 'local-completed-state')
        self.assertEqual(result['receipt'], RECEIPT)
        self.assertEqual(resumed.writes, 0)
        self.assertEqual(resumed.reads, 0)

    def test_recover_conflict_is_typed_not_denial(self):
        self.data['payload'] = {'action': 'recover'}
        self.write_config()
        fake = FakeClient(self.data)
        original_call = fake.call
        def conflict(path, data=None, daily=False, source=None):
            if data and data.get('action') == 'recover':
                return 409, 'Mais de um resultado exige reconciliação.'
            return original_call(path, data, daily, source)
        fake.call = conflict
        with patch.object(client_module, 'Client', return_value=fake), \
             patch.object(client_module, 'form', self.admission_form()):
            with self.assertRaises(client_module.Blocked) as caught:
                client_module.run(self.config, sleep=lambda _: None, now=lambda: 100)
        error = caught.exception
        self.assertEqual(str(error), 'RECOVER_CONFLICT')
        self.assertEqual(error.http, 409)
        self.assertEqual(error.stage, 'recover')
        self.assertEqual(fake.writes, 0)
        self.assertEqual(client_module.blocked_output(error),
                         {'status': 'BLOCKED', 'reason': 'RECOVER_CONFLICT',
                          'httpStatus': 409, 'stage': 'recover'})

    def test_session_scope_mismatch_when_identity_changes_before_http(self):
        self.complete_first_work()
        self.data['purpose'] = 'solicitar'
        self.write_config()
        with patch.object(client_module, 'Client', return_value=FakeClient(self.data)), \
             patch.object(client_module, 'form') as request:
            with self.assertRaisesRegex(ValueError, 'SESSION_SCOPE_MISMATCH'):
                client_module.run(self.config, now=lambda: 100)
            request.assert_not_called()

    def test_config_mandate_binding_rejects_different_server_mandate(self):
        self.data['mandateId'] = RECEIPT
        self.write_config()
        fake = FakeClient(self.data)
        with patch.object(client_module, 'Client', return_value=fake), \
             patch.object(client_module, 'form', self.admission_form()):
            with self.assertRaisesRegex(ValueError, 'MANDATE_CHANGED'):
                client_module.run(self.config, sleep=lambda _: None, now=lambda: 100)
        self.assertEqual(fake.writes, 0)

    def test_config_mandate_binding_accepts_matching_mandate(self):
        self.data['mandateId'] = KEY
        self.write_config()
        fake = self.complete_first_work()
        self.assertEqual(fake.writes, 1)


class StubFormHandler(http.server.BaseHTTPRequestHandler):
    """Local contract stub: real GET form, real CSRF from the page, real POST."""

    def log_message(self, *args):
        pass

    def _send(self, code, text, headers=None):
        payload = text.encode()
        self.send_response(code)
        self.send_header('Content-Type', 'text/plain; charset=utf-8')
        for key, value in (headers or {}).items():
            self.send_header(key, value)
        self.send_header('Content-Length', str(len(payload)))
        self.end_headers()
        self.wfile.write(payload)

    def do_GET(self):
        server = self.server
        if self.path.startswith('/api/beta/coop-ingress'):
            server.token = os.urandom(32).hex()
            page = ('<html><body><form><input type="hidden" name="csrf" value="%s">'
                    '<input type="text" name="action"></form></body></html>' % server.token).encode()
            self.send_response(200)
            self.send_header('Content-Type', 'text/html; charset=utf-8')
            self.send_header('Set-Cookie', '__Host-digitap-coop-pending=' + 'a' * 64 + '; Path=/; HttpOnly')
            self.send_header('Content-Length', str(len(page)))
            self.end_headers()
            self.wfile.write(page)
        else:
            self._send(404, 'not found')

    def do_POST(self):
        server = self.server
        length = int(self.headers.get('Content-Length', 0))
        data = {key: values[0] for key, values in urllib.parse.parse_qs(self.rfile.read(length).decode()).items()}
        if self.path == '/api/beta/coop-ingress':
            action = data.get('action')
            if server.reject_csrf or data.get('csrf') != server.token:
                self._send(422, 'invalid csrf')
                return
            if action == 'request':
                missing = [field for field in ('agent', 'provider', 'model', 'version', 'environment', 'purpose')
                           if field not in data]
                if missing:
                    self._send(422, 'missing ' + ','.join(missing))
                    return
                server.requests.append(dict(data))
                server.requested = True
                self._send(202, 'Pedido 11111111-1111-4111-8111-111111111111: pending')
            elif action == 'status':
                if not server.requested:
                    self._send(404, 'no row')
                else:
                    self._send(200, 'Pedido 11111111-1111-4111-8111-111111111111: approved')
            elif action == 'claim':
                self._send(200, 'Cooperação ativa',
                           {'Set-Cookie': '__Host-digitap-coop-remember=' + 'b' * 64 + '; Path=/; HttpOnly'})
            else:
                self._send(422, 'unknown action')
        elif self.path == '/api/beta/codex':
            payload = json.dumps({'result': {'agent': 'declarado', 'mandateId': server.mandate_id,
                                            'purpose': 'responder', 'tasks': []}}).encode()
            self.send_response(200)
            self.send_header('Content-Type', 'application/json')
            self.send_header('Content-Length', str(len(payload)))
            self.end_headers()
            self.wfile.write(payload)
        else:
            self._send(404, 'not found')


class RealFormIngressTest(unittest.TestCase):
    """The real form/transport path against a local HTTP stub; no mock of form/Client."""

    @classmethod
    def setUpClass(cls):
        cls.server = http.server.ThreadingHTTPServer(('127.0.0.1', 0), StubFormHandler)
        cls.server.token = None
        cls.server.requests = []
        cls.server.requested = False
        cls.server.mandate_id = '44444444-4444-4444-8444-444444444444'
        cls.server.reject_csrf = False
        cls.thread = threading.Thread(target=cls.server.serve_forever, daemon=True)
        cls.thread.start()
        cls.origin = 'http://127.0.0.1:%d' % cls.server.server_address[1]

    @classmethod
    def tearDownClass(cls):
        cls.server.shutdown()
        cls.server.server_close()
        cls.thread.join(timeout=5)

    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.base = Path(self.temp.name)
        self.base.chmod(0o700)
        self.server.requests = []
        self.server.requested = False
        self.server.reject_csrf = False
        self.config = self.base / 'config.json'
        self.data = {'origin': self.origin, 'agent': 'declarado',
                     'declaration': dict(DECLARED), 'purpose': 'responder',
                     'cookies': str(self.base / 'cookies'),
                     'state': str(self.base / 'state'),
                     'deadlineEpoch': 100 + 3600,
                     'payload': {'action': 'list'}}
        self.config.write_text(json.dumps(self.data))
        self.config.chmod(0o600)

    def test_real_form_posts_page_csrf_and_declaration(self):
        result = client_module.run(self.config, sleep=lambda _: None, now=lambda: 100)
        self.assertEqual(result['status'], 'LISTED')
        self.assertEqual(result['mandateId'], self.server.mandate_id)
        requests = [item for item in self.server.requests if item.get('action') == 'request']
        self.assertEqual(len(requests), 1)
        posted = requests[0]
        self.assertEqual(posted['agent'], 'declarado')
        for field in ('provider', 'model', 'version', 'environment'):
            self.assertEqual(posted[field], DECLARED[field])
        self.assertEqual(posted['purpose'], 'responder')
        self.assertNotEqual(posted['csrf'],
                            hashlib.sha256(('coop-browser-form:' + 'a' * 64).encode()).hexdigest())
        self.assertTrue(self.server.requested)

    def test_real_form_blocks_when_csrf_rejected(self):
        self.server.reject_csrf = True
        with self.assertRaises(client_module.Blocked) as caught:
            client_module.run(self.config, sleep=lambda _: None, now=lambda: 100)
        self.assertEqual(str(caught.exception), 'REQUEST_UNCERTAIN')
        self.assertEqual(caught.exception.http, 422)


if __name__ == '__main__':
    unittest.main()
