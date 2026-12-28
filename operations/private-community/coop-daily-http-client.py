#!/usr/bin/env python3
"""One bounded admission and prepared action. Cookies never enter stdout or argv.

Usage: python3 coop-daily-http-client.py PRIVATE_CONFIG.json
Config and its parent must be private (0700/0600). No model or browser waits here.
"""
import hashlib
import http.cookiejar
import json
import os
from pathlib import Path
import re
import sys
import time
import urllib.error
import urllib.parse
import urllib.request

UUID = re.compile(r"^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$")
STATE = re.compile(r"Pedido [a-f0-9-]+: (pending|approved|denied|revoked)")


def private(path, existing=True):
    path = Path(path)
    parent = path.parent.lstat()
    if not path.parent.is_dir() or parent.st_uid != os.getuid() or parent.st_mode & 0o077:
        raise ValueError('PRIVATE_DIRECTORY_REQUIRED')
    if existing:
        info = path.lstat()
        if not path.is_file() or info.st_uid != os.getuid() or info.st_mode & 0o077 or info.st_size > 65536:
            raise ValueError('PRIVATE_FILE_REQUIRED')
    return path


def save(path, data):
    path = private(path, False)
    temporary = path.with_suffix(path.suffix + '.tmp')
    fd = os.open(temporary, os.O_CREAT | os.O_EXCL | os.O_WRONLY, 0o600)
    with os.fdopen(fd, 'w') as output:
        json.dump(data, output, sort_keys=True)
        output.flush()
        os.fsync(output.fileno())
    os.replace(temporary, path)


class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, request, fp, code, msg, headers, newurl):
        raise ValueError('REDIRECT_DENIED')


class Client:
    def __init__(self, config):
        origin = config['origin']
        if origin != 'https://beta-homolog.digitap.com.br' and not re.fullmatch(r'http://127\.0\.0\.1:\d+', origin):
            raise ValueError('ORIGIN_DENIED')
        self.origin = origin
        self.cookies_path = private(config['cookies'], Path(config['cookies']).exists())
        self.jar = http.cookiejar.MozillaCookieJar(str(self.cookies_path))
        if self.cookies_path.exists():
            self.jar.load(ignore_discard=True, ignore_expires=True)
        self.opener = urllib.request.build_opener(urllib.request.HTTPCookieProcessor(self.jar), NoRedirect())

    def call(self, path, data=None, daily=False, source=None):
        headers = {'Origin': self.origin}
        if daily:
            headers.update({'Content-Type': 'application/json', 'x-digitap-coop-daily': '1'})
            if source:
                headers['x-digitap-coop-source'] = source
            payload = json.dumps(data, ensure_ascii=False).encode()
        elif data is not None:
            headers['Content-Type'] = 'application/x-www-form-urlencoded'
            payload = urllib.parse.urlencode(data).encode()
        else:
            payload = None
        request = urllib.request.Request(self.origin + path, data=payload, headers=headers,
                                         method='POST' if payload is not None else 'GET')
        try:
            with self.opener.open(request, timeout=12) as response:
                body = response.read(20000)
                self.jar.save(ignore_discard=True, ignore_expires=True)
                os.chmod(self.cookies_path, 0o600)
                return response.status, json.loads(body) if daily else body.decode()
        except urllib.error.HTTPError as error:
            return error.code, error.read(20000).decode()


def form(client, action, agent=None):
    if action == 'request':
        status, _ = client.call('/api/beta/coop-ingress')
        if status != 200:
            raise ValueError('INGRESS_UNAVAILABLE')
    pending = [cookie.value for cookie in client.jar if cookie.name == '__Host-digitap-coop-pending'
               and cookie.domain == urllib.parse.urlparse(client.origin).hostname]
    if len(pending) != 1 or not re.fullmatch(r'[a-f0-9]{64}', pending[0]):
        raise ValueError('SESSION_UNAVAILABLE')
    fields = {'action': action,
              'csrf': hashlib.sha256(('coop-browser-form:' + pending[0]).encode()).hexdigest()}
    if agent:
        fields['agent'] = agent
    return client.call('/api/beta/coop-ingress', fields)


def reconcile(client, payload, source):
    if payload['action'] == 'contribute':
        check = dict(payload, action='confirm')
        code, result = client.call('/api/beta/codex', check, True, source)
        if code != 200:
            raise ValueError('CONFIRM_UNAVAILABLE')
        state = result.get('result', {}).get('status')
        if state == 'CONFIRMADA':
            return result['result']['entryId']
        if state != 'AUSENTE':
            raise ValueError('CONFIRM_' + str(state))
    # A request key is immutable and unique per mandate. Repeating that key is
    # idempotent on the server, including after a lost HTTP response.
    code, result = client.call('/api/beta/codex', payload, True, source)
    if code != 200 or not result.get('result', {}).get('entryId'):
        raise ValueError('ACTION_NOT_CONFIRMED')
    return result['result']['entryId']


def run(config_path, sleep=time.sleep, now=time.time):
    os.umask(0o077)
    config = json.loads(private(config_path).read_text())
    if config.get('agent') not in ('GPT', 'Codex', 'Muse/TxAI'):
        raise ValueError('AGENT_DENIED')
    payload, source = config['payload'], config.get('source')
    if payload.get('action') not in ('request', 'contribute') or (payload['action'] == 'contribute') != bool(source):
        raise ValueError('ACTION_DENIED')
    if source and not UUID.fullmatch(source):
        raise ValueError('SOURCE_DENIED')
    if payload['action'] == 'request' and not UUID.fullmatch(payload.get('id', '')):
        raise ValueError('IDEMPOTENCY_KEY_REQUIRED')
    deadline = config['deadlineEpoch']
    if not isinstance(deadline, (int, float)) or deadline <= now() or deadline - now() > 7200:
        raise ValueError('DEADLINE_DENIED')
    state_path = Path(config['state'])
    if len({str(Path(config_path).resolve()), str(state_path.resolve()),
            str(Path(config['cookies']).resolve())}) != 3:
        raise ValueError('CUSTODY_PATH_CONFLICT')
    fingerprint = hashlib.sha256(json.dumps({'origin': config['origin'], 'agent': config['agent'],
        'source': source, 'payload': payload, 'deadline': deadline},
        sort_keys=True, ensure_ascii=False).encode()).hexdigest()
    state = json.loads(private(state_path).read_text()) if state_path.exists() else {'stage': 'new', 'fingerprint': fingerprint}
    if state.get('fingerprint') != fingerprint:
        raise ValueError('STATE_SCOPE_MISMATCH')
    previously_done = state['stage'] == 'done'
    client = Client(config)
    if state['stage'] == 'new':
        code, page = form(client, 'request', config['agent'])
        if code != 202 or 'pendente' not in page:
            raise ValueError('REQUEST_NOT_PENDING')
        state['stage'] = 'pending'; save(state_path, state)
    delay = 2
    while state['stage'] == 'pending' and now() < deadline:
        code, page = form(client, 'status')
        match = STATE.search(page)
        if code == 404:
            raise ValueError('ADMISSION_EXPIRED')
        if code != 200 or not match:
            raise ValueError('STATUS_UNAVAILABLE')
        if match[1] in ('denied', 'revoked'):
            raise ValueError('ADMISSION_' + match[1].upper())
        if match[1] == 'approved':
            state['stage'] = 'approved'; save(state_path, state); break
        sleep(min(delay, max(0, deadline - now())))
        delay = min(delay * 2, 30)
    if state['stage'] == 'pending':
        raise ValueError('ADMISSION_TIMEOUT')
    if state['stage'] != 'done' and now() >= deadline:
        raise ValueError('WINDOW_TIMEOUT')
    if state['stage'] == 'approved':
        # A lost claim response is safe to retry in the same cookie session.
        for _ in range(2):
            try:
                code, _ = form(client, 'claim')
                if code == 200:
                    state['stage'] = 'claimed'; save(state_path, state); break
            except (OSError, TimeoutError):
                pass
        if state['stage'] != 'claimed':
            raise ValueError('CLAIM_UNCONFIRMED')
    if state['stage'] == 'claimed' and payload['action'] == 'contribute':
        if now() >= deadline:
            raise ValueError('WINDOW_TIMEOUT')
        code, _ = client.call('/api/beta/codex', {'action': 'read'}, True, source)
        if code != 200:
            raise ValueError('READ_DENIED')
    if state['stage'] in ('claimed', 'sending'):
        if now() >= deadline:
            raise ValueError('WINDOW_TIMEOUT')
        state['stage'] = 'sending'; save(state_path, state)
        receipt = reconcile(client, payload, source)
        state.update(stage='done', receipt=receipt); save(state_path, state)
    if state['stage'] != 'done' or not UUID.fullmatch(state['receipt']):
        raise ValueError('STATE_INVALID')
    if previously_done and reconcile(client, payload, source) != state['receipt']:
        raise ValueError('RECEIPT_DIVERGENT')
    return {'status': 'CONFIRMADA', 'receipt': state['receipt']}


if __name__ == '__main__':
    try:
        print(json.dumps(run(sys.argv[1])))
    except (IndexError, KeyError, ValueError, OSError, urllib.error.URLError) as error:
        print(json.dumps({'status': 'BLOCKED', 'reason': str(error)}))
        sys.exit(1)
