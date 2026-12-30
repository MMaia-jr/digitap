"""One focal offline proof for the existing Codex request; no hosted call or credential."""
import hashlib
import http.cookiejar
import http.server
import importlib.util
import json
import shutil
import tempfile
import threading
import time
import unittest
import urllib.parse
import uuid
from pathlib import Path

MODULE = Path(__file__).resolve().parents[2] / 'operations/private-community/coop-daily-http-client.py'
spec = importlib.util.spec_from_file_location('codex_daily_client', MODULE)
client = importlib.util.module_from_spec(spec)
spec.loader.exec_module(client)
REQUEST = '11111111-1111-4111-8111-111111111111'
OTHER = '22222222-2222-4222-8222-222222222222'
MANDATE = '33333333-3333-4333-8333-333333333333'
PENDING = 'b' * 64
CSRF = 'c' * 64


class Admission(http.server.BaseHTTPRequestHandler):
    def log_message(self, *_):
        pass

    def reply(self, status, body, cookie=None, content_type='text/html'):
        raw = body.encode()
        self.send_response(status)
        self.send_header('Content-Type', content_type)
        if cookie:
            self.send_header('Set-Cookie', cookie)
        self.send_header('Content-Length', str(len(raw)))
        self.end_headers()
        self.wfile.write(raw)

    def original_cookie(self):
        return self.headers.get('Cookie', '').count('__Host-digitap-coop-pending=' + PENDING) == 1

    def do_GET(self):
        self.server.actions.append('get')
        if not self.original_cookie():
            self.reply(200, '<form><input name="csrf" value="' + CSRF + '"></form>',
                       '__Host-digitap-coop-pending=' + 'd' * 64 + '; Path=/')
            return
        self.reply(200, 'Pedido ' + self.server.reported_id + ': approved.'
                   '<form><input name="csrf" value="' + CSRF + '"></form>')

    def do_POST(self):
        length = int(self.headers.get('Content-Length', '0'))
        if self.path == '/api/beta/codex':
            data = json.loads(self.rfile.read(length))
            self.server.actions.append(data.get('action'))
            if data.get('action') != 'list' or 'digitap-coop-remember=' + 'e' * 64 not in self.headers.get('Cookie', ''):
                self.reply(401, '{}', content_type='application/json')
                return
            self.reply(200, json.dumps({'result': {'agent': 'Codex', 'mandateId': MANDATE,
                'purpose': 'responder', 'tasks': []}}), content_type='application/json')
            return
        data = dict(urllib.parse.parse_qsl(self.rfile.read(length).decode()))
        action = data.get('action')
        self.server.actions.append(action)
        if not self.original_cookie() or data.get('csrf') != CSRF:
            self.reply(401, 'Sessão indisponível.')
        elif action == 'status':
            if self.server.status_unavailable:
                self.reply(503, 'Estado temporariamente indisponível.')
            else:
                self.reply(200, 'Pedido ' + self.server.reported_id + ': approved.')
        elif action == 'claim':
            self.reply(200, 'Cooperação ativa', '__Host-digitap-coop-remember=' + 'e' * 64 + '; Path=/')
        else:
            self.reply(409, 'Nenhum novo pedido.')


def pending_cookie(value):
    return http.cookiejar.Cookie(
        version=0, name='__Host-digitap-coop-pending', value=value,
        port=None, port_specified=False, domain='127.0.0.1',
        domain_specified=False, domain_initial_dot=False, path='/',
        path_specified=True, secure=False, expires=None, discard=False,
        comment=None, comment_url=None, rest={}, rfc2109=False)


def reconcile_original(config):
    """Read-only authenticated proof on a jar copy; change only the local marker."""
    with client.session_custody(config):
        state_path = Path(config['state'])
        state = json.loads(client.private(state_path).read_text())
        identity = {'origin': config['origin'], 'agent': config['agent'], 'purpose': config['purpose']}
        fingerprint = hashlib.sha256(json.dumps(identity, sort_keys=True,
            ensure_ascii=False).encode()).hexdigest()
        if state.get('fingerprint') != fingerprint:
            raise ValueError('ORIGINAL_IDENTITY_MISMATCH')
        if state.get('stage') != 'pending' or not client.UUID.fullmatch(state.get('request_id', '')):
            raise ValueError('ORIGINAL_REQUEST_REQUIRED')
        probe = state_path.with_name('probe-cookies-' + uuid.uuid4().hex + '.txt')
        shutil.copyfile(client.private(config['cookies']), probe)
        probe.chmod(0o600)
        try:
            observed = client.Client(dict(config, cookies=str(probe)))
            before = client.cookie_digest(observed, '__Host-digitap-coop-pending')
            code, page = observed.call('/api/beta/coop-ingress')
            match = client.REQUEST_ID.search(page)
            parser = client.FormParser()
            parser.feed(page)
            if code != 200 or not match or match[1] != state['request_id'] or not parser.csrf:
                raise ValueError('ORIGINAL_REQUEST_UNCONFIRMED')
            code, status_page = observed.call('/api/beta/coop-ingress',
                                              {'action': 'status', 'csrf': parser.csrf})
            candidate = dict(state)
            if code != 200 or client.request_state(candidate, code, status_page) != 'approved':
                raise ValueError('ORIGINAL_STATUS_UNCONFIRMED')
            if client.cookie_digest(observed, '__Host-digitap-coop-pending') != before:
                raise ValueError('ORIGINATING_SESSION_CHANGED')
            state['pending_cookie_sha256'] = before
            client.save(state_path, state)
        finally:
            probe.unlink(missing_ok=True)


class OriginalRequestRecoveryTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.server = http.server.ThreadingHTTPServer(('127.0.0.1', 0), Admission)
        cls.thread = threading.Thread(target=cls.server.serve_forever, daemon=True)
        cls.thread.start()

    @classmethod
    def tearDownClass(cls):
        cls.server.shutdown()
        cls.server.server_close()
        cls.thread.join(timeout=5)

    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        root = Path(self.temp.name)
        root.chmod(0o700)
        self.server.actions = []
        self.server.reported_id = REQUEST
        self.server.status_unavailable = False
        self.config = {
            'origin': 'http://127.0.0.1:%d' % self.server.server_address[1],
            'agent': 'Codex', 'purpose': 'responder', 'expectedPurpose': 'responder',
            'cookies': str(root / 'cookies.txt'), 'state': str(root / 'state.json'),
            'deadlineEpoch': time.time() + 120, 'payload': {'action': 'list'},
        }
        config_path = root / 'config.json'
        config_path.write_text(json.dumps(self.config))
        config_path.chmod(0o600)
        self.config_path = config_path
        identity = {'origin': self.config['origin'], 'agent': 'Codex', 'purpose': 'responder'}
        fingerprint = hashlib.sha256(json.dumps(identity, sort_keys=True,
            ensure_ascii=False).encode()).hexdigest()
        state = {'version': 2, 'stage': 'pending', 'fingerprint': fingerprint,
                 'works': {}, 'request_id': REQUEST,
                 'pending_cookie_sha256': hashlib.sha256(('a' * 64).encode()).hexdigest()}
        Path(self.config['state']).write_text(json.dumps(state))
        Path(self.config['state']).chmod(0o600)
        jar = http.cookiejar.MozillaCookieJar(self.config['cookies'])
        jar.set_cookie(pending_cookie(PENDING))
        jar.save(ignore_discard=True, ignore_expires=True)
        Path(self.config['cookies']).chmod(0o600)

    def test_original_approved_request_recovers_without_new_admission(self):
        with self.assertRaisesRegex(ValueError, 'ORIGINATING_SESSION_CHANGED'):
            client.run(self.config_path)
        self.assertEqual(self.server.actions, [])
        original_cookie_bytes = Path(self.config['cookies']).read_bytes()
        reconcile_original(self.config)
        self.assertEqual(Path(self.config['cookies']).read_bytes(), original_cookie_bytes)
        self.assertEqual(self.server.actions, ['get', 'status'])
        result = client.run(self.config_path, sleep=lambda _: None)
        self.assertEqual(result['status'], 'LISTED')
        self.assertEqual(result['mandateId'], MANDATE)
        self.assertEqual(self.server.actions, ['get', 'status', 'get', 'status', 'get', 'claim', 'list'])
        self.assertNotIn('request', self.server.actions)

    def test_other_request_never_changes_original_state_or_cookie(self):
        self.server.reported_id = OTHER
        original_state = Path(self.config['state']).read_bytes()
        original_cookie = Path(self.config['cookies']).read_bytes()
        with self.assertRaisesRegex(ValueError, 'ORIGINAL_REQUEST_UNCONFIRMED'):
            reconcile_original(self.config)
        self.assertEqual(Path(self.config['state']).read_bytes(), original_state)
        self.assertEqual(Path(self.config['cookies']).read_bytes(), original_cookie)
        self.assertEqual(self.server.actions, ['get'])
        self.assertNotIn('request', self.server.actions)

    def test_different_cookie_or_uncertain_status_does_not_rebind(self):
        state_path = Path(self.config['state'])
        cookie_path = Path(self.config['cookies'])
        original_state = state_path.read_bytes()
        self.server.status_unavailable = True
        with self.assertRaisesRegex(ValueError, 'ORIGINAL_STATUS_UNCONFIRMED'):
            reconcile_original(self.config)
        self.assertEqual(state_path.read_bytes(), original_state)
        self.assertEqual(self.server.actions, ['get', 'status'])
        self.server.actions = []
        self.server.status_unavailable = False
        jar = http.cookiejar.MozillaCookieJar(self.config['cookies'])
        jar.load(ignore_discard=True, ignore_expires=True)
        jar.clear('127.0.0.1', '/', '__Host-digitap-coop-pending')
        jar.set_cookie(pending_cookie('f' * 64))
        jar.save(ignore_discard=True, ignore_expires=True)
        original_cookie = cookie_path.read_bytes()
        with self.assertRaisesRegex(ValueError, 'ORIGINAL_REQUEST_UNCONFIRMED'):
            reconcile_original(self.config)
        self.assertEqual(state_path.read_bytes(), original_state)
        self.assertEqual(cookie_path.read_bytes(), original_cookie)
        self.assertEqual(self.server.actions, ['get'])

    def test_identity_mismatch_refuses_before_any_http_or_state_change(self):
        state_path = Path(self.config['state'])
        state = json.loads(state_path.read_text())
        state['fingerprint'] = 'f' * 64
        state_path.write_text(json.dumps(state))
        before = state_path.read_bytes()
        with self.assertRaisesRegex(ValueError, 'ORIGINAL_IDENTITY_MISMATCH'):
            reconcile_original(self.config)
        self.assertEqual(state_path.read_bytes(), before)
        self.assertEqual(self.server.actions, [])


if __name__ == '__main__':
    unittest.main()
