import hashlib
import http.cookiejar
import json
import os
import tempfile
import time
import unittest
from pathlib import Path

import importlib.util

SPEC = importlib.util.spec_from_file_location(
    'coop_daily_http_client',
    Path(__file__).with_name('coop-daily-http-client.py'),
)
client = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(client)

CSRF = 'a' * 64
PENDING = 'b' * 64
PENDING_HASH = hashlib.sha256(PENDING.encode()).hexdigest()
REQUEST_ID = '11111111-2222-3333-4444-555555555555'
OTHER_ID = '99999999-8888-7777-6666-555555555555'


def cookie(value):
    return http.cookiejar.Cookie(
        0, '__Host-digitap-coop-pending', value, False, '/',
        'beta-homolog.digitap.com.br', False, '/', True, False, False,
        None, True, None, None, {},
    )


class FakeClient:
    def __init__(self, responses, get_page=None):
        self.origin = 'https://beta-homolog.digitap.com.br'
        self.jar = http.cookiejar.CookieJar()
        self.jar.set_cookie(cookie(PENDING))
        self.responses = list(responses)
        self.calls = []
        self.get_page = get_page or f'<form><input name="csrf" value="{CSRF}"></form>Pedido {REQUEST_ID}: pending'

    def call(self, path, data=None, **kwargs):
        action = data.get('action') if data else None
        self.calls.append(('GET' if data is None else 'POST', action))
        if data is None:
            return 200, self.get_page
        if not self.responses:
            raise AssertionError('unexpected request: ' + action)
        return self.responses.pop(0)


def write_state(path, state):
    Path(path).write_text(json.dumps(state))


class SessionMarkerTests(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.mkdtemp(dir='/private/tmp')
        self.path = os.path.join(self.tmp, 'state.json')

    def tearDown(self):
        import shutil
        shutil.rmtree(self.tmp, ignore_errors=True)

    def test_new_does_not_require_marker_and_persists_before_post(self):
        state = {'version': 2, 'stage': 'new', 'pending_cookie_sha256': '',
                 'request_id': '', 'works': {}}
        write_state(self.path, state)
        fake = FakeClient([(202, f'<p>Pedido {REQUEST_ID} pendente.</p>')])
        page, csrf, marker = client.prepare_form(fake, state)
        self.assertEqual(state['pending_cookie_sha256'], marker)
        declaration = {'provider': 'Hermes', 'model': 'qwen3-4b',
                       'version': '1.1.2', 'environment': 'local-macos'}
        client.persist_intent(state, csrf, marker, 'declarado', declaration,
                              'responder', 'payload-1')
        client.save(self.path, state)
        saved = json.loads(Path(self.path).read_text())
        self.assertEqual(saved['stage'], 'requesting')
        self.assertEqual(saved['request_intent']['csrf'], csrf)
        code, page = client.submit_form(
            fake, 'request', csrf, 'declarado',
            {**declaration, 'purpose': 'responder'},
        )
        self.assertEqual(code, 202)

    def test_lost_response_uses_same_key_only_after_404(self):
        state = {
            'version': 2, 'stage': 'requesting',
            'pending_cookie_sha256': PENDING_HASH, 'request_id': '',
            'works': {},
            'request_intent': {
                'csrf': CSRF, 'pending_cookie_sha256': PENDING_HASH,
                'agent': 'declarado',
                'declaration': {'provider': 'Hermes', 'model': 'qwen3-4b',
                               'version': '1.1.2', 'environment': 'local-macos'},
                'purpose': 'responder', 'payload_id': 'payload-1',
            },
        }
        write_state(self.path, state)
        fake = FakeClient([(404, 'no row'),
                          (202, f'<p>Pedido {REQUEST_ID} pendente.</p>')])
        self.assertTrue(client.correlate_intent(fake, state, self.path))
        self.assertEqual(sum(1 for c in fake.calls if c[1] == 'request'), 1)

    def test_all_states_preserve_and_reject_substitution(self):
        for stage in ('approved', 'claimed', 'sending', 'done'):
            state = {'version': 2, 'stage': stage,
                     'pending_cookie_sha256': PENDING_HASH,
                     'request_id': REQUEST_ID, 'works': {}, 'request_intent': None}
            write_state(self.path, state)
            fake = FakeClient([(200, f'<form><input name="csrf" value="{CSRF}"></form>Pedido {REQUEST_ID}: approved')])
            client.correlate_legacy(fake, state, self.path,
                                   update_stage=stage in ('approved', 'pending'))
            self.assertEqual(state['stage'], stage)

        state = {'version': 2, 'stage': 'approved',
                 'pending_cookie_sha256': PENDING_HASH,
                 'request_id': REQUEST_ID, 'works': {}, 'request_intent': None}
        write_state(self.path, state)
        fake = FakeClient([(200, f'<form><input name="csrf" value="{CSRF}"></form>Pedido {OTHER_ID}: approved')], get_page=f'<form><input name="csrf" value="{CSRF}"></form>Pedido {OTHER_ID}: approved')
        with self.assertRaises(client.Blocked) as ctx:
            client.correlate_legacy(fake, state, self.path, update_stage=True)
        self.assertEqual(str(ctx.exception), 'REQUEST_UNCERTAIN')
        self.assertEqual(fake.calls[0][0], 'GET')
        self.assertFalse(any(c[1] == 'request' for c in fake.calls))


class RunLockedPathTests(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.mkdtemp(dir='/private/tmp')
        self.cookies = os.path.join(self.tmp, 'cookies.txt')
        self.state = os.path.join(self.tmp, 'state.json')
        self.cfg = os.path.join(self.tmp, 'config.json')
        Path(self.cookies).write_text('# Netscape HTTP Cookie File\n')
        os.chmod(self.cookies, 0o600)

    def tearDown(self):
        import shutil
        shutil.rmtree(self.tmp, ignore_errors=True)

    def test_new_list_is_blocked_before_payload_id(self):
        with self.assertRaises(client.Blocked) as ctx:
            client.guard_new_action('list')
        self.assertEqual(str(ctx.exception), 'MANDATE_MARKER_MISSING')
        with self.assertRaises(client.Blocked):
            client.guard_new_action('read')
        with self.assertRaises(client.Blocked):
            client.guard_new_action('recover')

    def test_declarado_fields_include_purpose(self):
        fields = client.request_fields(
            'declarado',
            {'provider': 'Hermes', 'model': 'qwen3-4b',
             'version': '1.1.2', 'environment': 'local-macos'},
            'responder',
        )
        self.assertEqual(fields['purpose'], 'responder')
        self.assertEqual(fields['model'], 'qwen3-4b')

    def test_daily_authority_proves_active_session_without_ingress(self):
        mandate = '12345678-1234-1234-1234-123456789012'
        state = {'version': 2, 'stage': 'claimed', 'mandate_id': '',
                 'pending_cookie_sha256': '', 'request_id': '',
                 'works': {}, 'request_intent': None}
        Path(self.state).write_text(json.dumps(state))
        config = {
            'origin': 'https://beta-homolog.digitap.com.br',
            'agent': 'declarado',
            'mandateId': None,
            'expectedPurpose': 'responder',
        }

        class FakeAuth:
            def call(self, path, data=None, daily=False, source=None):
                self.calls = getattr(self, 'calls', []) + [(path, data)]
                return 200, {'result': {
                    'agent': 'declarado', 'mandateId': mandate,
                    'purpose': 'responder', 'tasks': [],
                }}

        fake = FakeAuth()
        grant = client.daily_authority(fake, state, self.state, config,
                                      'declarado', 'responder')
        self.assertEqual(grant['mandateId'], mandate)
        self.assertEqual(json.loads(Path(self.state).read_text())['mandate_id'], mandate)
        self.assertEqual(fake.calls[0], ('/api/beta/codex', {'action': 'list'}))


if __name__ == '__main__':
    unittest.main()
