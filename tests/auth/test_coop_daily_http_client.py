"""Offline focal tests; no Beta request, model, browser or credential."""
import importlib.util
import hashlib
import json
from pathlib import Path
import tempfile
import unittest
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
        self.writes = 0
        self.committed = False
        self.lose_write = config.get('loseWrite', False)
        self.reads = 0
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
            return 200, {'result': {'agent': 'Codex', 'mandateId': KEY, 'tasks': []}}
        if data['action'] == 'read':
            self.reads += 1
            return 200, {'result': {'request': {'id': source}}}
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

    def write_config(self):
        self.config.write_text(json.dumps(self.data))
        self.config.chmod(0o600)

    def test_approved_claim_and_one_action(self):
        fake = FakeClient(self.data)
        statuses = [('status', 404, 'unavailable'), ('request', 202, 'Pedido ' + SOURCE + ' pendente'),
                    ('status', 200, 'Pedido ' + SOURCE + ': approved'), ('claim', 200, 'Cooperação ativa')]
        def form(_, action, agent=None):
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
        def form(_, action, agent=None):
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

    def test_form_uses_originating_cookie_for_csrf(self):
        secret = 'a' * 64
        class FormClient:
            origin = 'https://beta-homolog.digitap.com.br'
            jar = [SimpleNamespace(name='__Host-digitap-coop-pending', domain='beta-homolog.digitap.com.br', value=secret)]
            def call(self, path, data=None):
                self.data = data
                return 200, 'Pedido ' + SOURCE + ': approved'
        client = FormClient()
        self.assertEqual(client_module.form(client, 'status')[0], 200)
        self.assertEqual(client.data['csrf'], hashlib.sha256(('coop-browser-form:' + secret).encode()).hexdigest())

    def test_lost_ingress_response_recovers_same_session_without_second_request(self):
        fake = FakeClient(self.data)
        requests = []
        def first_form(_, action, agent=None):
            requests.append(action)
            if action == 'status':
                return 404, 'unavailable'
            raise OSError('request accepted; response lost')
        with patch.object(client_module, 'Client', return_value=fake), patch.object(client_module, 'form', first_form):
            with self.assertRaises(OSError):
                client_module.run(self.config, now=lambda: 100)
        self.assertEqual(json.loads((self.base / 'state').read_text())['stage'], 'requesting')
        def resumed_form(_, action, agent=None):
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
        def form(_, action, agent=None):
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


if __name__ == '__main__':
    unittest.main()
