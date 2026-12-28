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
    def __init__(self, config):
        self.writes = 0
        self.committed = False
        self.lose_write = config.get('loseWrite', False)
        self.reads = 0

    def call(self, path, data=None, daily=False, source=None):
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
        statuses = [('request', 202, 'Pedido pendente'), ('status', 200, 'Pedido ' + SOURCE + ': pending'),
                    ('status', 200, 'Pedido ' + SOURCE + ': approved'), ('claim', 200, 'ok')]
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
                side_effect=[(202, 'Pedido pendente'), (200, 'Pedido ' + SOURCE + ': ' + response)]):
                with self.assertRaisesRegex(ValueError, reason):
                    client_module.run(self.config, sleep=lambda _: None, now=lambda: 100)
            self.assertEqual(fake.writes, 0)
        (self.base / 'state').unlink(missing_ok=True)
        with patch.object(client_module, 'Client', return_value=FakeClient(self.data)), patch.object(client_module, 'form',
            side_effect=[(202, 'Pedido pendente'), (404, 'Pedido expirado')]):
            with self.assertRaisesRegex(ValueError, 'ADMISSION_EXPIRED'):
                client_module.run(self.config, sleep=lambda _: None, now=lambda: 100)

    def test_lost_write_is_confirmed_without_duplicate(self):
        fake = FakeClient(dict(self.data, loseWrite=True))
        with patch.object(client_module, 'Client', return_value=fake), patch.object(client_module, 'form',
            side_effect=[(202, 'Pedido pendente'), (200, 'Pedido ' + SOURCE + ': approved'), (200, 'ok')]):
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
            return (202, 'Pedido pendente') if action == 'request' else (200, 'Pedido ' + SOURCE + ': approved')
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

    def test_absolute_deadline_stops_claim(self):
        fake = FakeClient(self.data)
        calls = []
        def form(_, action, agent=None):
            calls.append(action)
            return (202, 'Pedido pendente') if action == 'request' else (200, 'Pedido ' + SOURCE + ': approved')
        clock = iter([100, 100, 100, 1000])
        with patch.object(client_module, 'Client', return_value=fake), patch.object(client_module, 'form', form):
            with self.assertRaisesRegex(ValueError, 'WINDOW_TIMEOUT'):
                client_module.run(self.config, now=lambda: next(clock))
        self.assertNotIn('claim', calls)
        self.assertEqual(fake.writes, 0)


if __name__ == '__main__':
    unittest.main()
