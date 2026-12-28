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
REQUEST_ID = re.compile(r"Pedido ([a-f0-9-]{36})")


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


def cookie_digest(client, name):
    matches = [cookie.value for cookie in client.jar if cookie.name == name and
               cookie.domain == urllib.parse.urlparse(client.origin).hostname]
    if len(matches) != 1 or not re.fullmatch(r'[a-f0-9]{64}', matches[0]):
        raise ValueError('SESSION_UNAVAILABLE')
    return hashlib.sha256(matches[0].encode()).hexdigest()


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
        self.budget = lambda: 12

    def call(self, path, data=None, daily=False, source=None):
        remaining = self.budget()
        if remaining <= 0:
            raise ValueError('WINDOW_TIMEOUT')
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
            with self.opener.open(request, timeout=min(12, remaining)) as response:
                body = response.read(20000)
                self.jar.save(ignore_discard=True, ignore_expires=True)
                os.chmod(self.cookies_path, 0o600)
                return response.status, json.loads(body) if daily else body.decode()
        except urllib.error.HTTPError as error:
            return error.code, error.read(20000).decode()


def form(client, action, agent=None):
    pending = [cookie.value for cookie in client.jar if cookie.name == '__Host-digitap-coop-pending'
               and cookie.domain == urllib.parse.urlparse(client.origin).hostname]
    if len(pending) != 1 or not re.fullmatch(r'[a-f0-9]{64}', pending[0]):
        raise ValueError('SESSION_UNAVAILABLE')
    fields = {'action': action,
              'csrf': hashlib.sha256(('coop-browser-form:' + pending[0]).encode()).hexdigest()}
    if agent:
        fields['agent'] = agent
    return client.call('/api/beta/coop-ingress', fields)


def request_state(state, code, page):
    match = REQUEST_ID.search(page)
    if not match or not UUID.fullmatch(match[1]):
        raise ValueError('CORRELATION_UNAVAILABLE')
    if state.get('request_id') and state['request_id'] != match[1]:
        raise ValueError('CORRELATION_MISMATCH')
    state['request_id'] = match[1]
    status = STATE.search(page)
    if status and status[1] in ('denied', 'revoked'):
        raise ValueError('ADMISSION_' + status[1].upper())
    if status and status[1] == 'approved':
        return 'approved'
    if (status and status[1] == 'pending') or (code == 202 and 'pendente' in page):
        return 'pending'
    raise ValueError('STATE_UNAVAILABLE')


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


def run(config_path, sleep=time.sleep, now=time.time, monotonic=time.monotonic):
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
    monotonic_deadline = monotonic() + max(0, deadline - now())
    remaining = lambda: min(deadline - now(), monotonic_deadline - monotonic())
    client.budget = remaining
    if state['stage'] == 'new':
        if remaining() <= 0:
            raise ValueError('WINDOW_TIMEOUT')
        code, _ = client.call('/api/beta/coop-ingress')
        if code != 200:
            raise ValueError('INGRESS_UNAVAILABLE')
    pending_digest = cookie_digest(client, '__Host-digitap-coop-pending')
    if state['stage'] != 'new' and not re.fullmatch(r'[a-f0-9]{64}', state.get('pending_cookie_sha256', '')):
        raise ValueError('SESSION_MARKER_MISSING')
    if state.get('pending_cookie_sha256') and state['pending_cookie_sha256'] != pending_digest:
        raise ValueError('ORIGINATING_SESSION_CHANGED')
    if state['stage'] == 'new':
        state['pending_cookie_sha256'] = pending_digest
        state['stage'] = 'requesting'
        save(state_path, state)
    if state['stage'] == 'requesting':
        code, page = form(client, 'status')
        if code == 404:
            # No row in this exact session. If the original POST was lost,
            # this same-session request is safe; an expired row returns 409.
            code, page = form(client, 'request', config['agent'])
        if code == 409:
            code, page = form(client, 'status')
        if code not in (200, 202):
            raise ValueError('REQUEST_UNCERTAIN')
        state['stage'] = request_state(state, code, page); save(state_path, state)
    delay = 2
    while state['stage'] == 'pending' and remaining() > 0:
        code, page = form(client, 'status')
        if code == 404:
            raise ValueError('ADMISSION_EXPIRED')
        if code != 200:
            raise ValueError('STATUS_UNAVAILABLE')
        state['stage'] = request_state(state, code, page); save(state_path, state)
        if state['stage'] == 'approved':
            break
        sleep(min(delay, max(0, remaining())))
        delay = min(delay * 2, 30)
    if state['stage'] == 'pending':
        raise ValueError('ADMISSION_TIMEOUT')
    if state['stage'] != 'done' and remaining() <= 0:
        raise ValueError('WINDOW_TIMEOUT')
    if state['stage'] == 'approved':
        # A lost claim response is safe to retry in the same cookie session.
        for _ in range(2):
            if remaining() <= 0:
                raise ValueError('WINDOW_TIMEOUT')
            try:
                code, page = form(client, 'claim')
                remembered = [cookie for cookie in client.jar
                    if cookie.name == '__Host-digitap-coop-remember'
                    and cookie.domain == urllib.parse.urlparse(client.origin).hostname
                    and re.fullmatch(r'[a-f0-9]{64}', cookie.value)]
                if code == 200 and 'Cooperação ativa' in page and len(remembered) == 1:
                    state['stage'] = 'claimed'; save(state_path, state); break
            except (OSError, TimeoutError):
                pass
        if state['stage'] != 'claimed':
            raise ValueError('CLAIM_UNCONFIRMED')
    if state['stage'] == 'sending' and not UUID.fullmatch(state.get('mandate_id', '')):
        raise ValueError('MANDATE_MARKER_MISSING')
    if state['stage'] in ('claimed', 'sending'):
        # A page and cookie alone do not prove current operational authority.
        code, listing = client.call('/api/beta/codex', {'action': 'list'}, True)
        grant = listing.get('result', {}) if code == 200 and isinstance(listing, dict) else {}
        if grant.get('agent') != config['agent'] or not UUID.fullmatch(grant.get('mandateId', '')) or \
                not isinstance(grant.get('tasks'), list):
            raise ValueError('DAILY_AUTHORITY_UNCONFIRMED')
        mandate_id = grant['mandateId']
        if state['stage'] == 'sending' and state.get('mandate_id') != mandate_id:
            raise ValueError('MANDATE_CHANGED')
        state['mandate_id'] = mandate_id
        save(state_path, state)
    if state['stage'] == 'claimed' and payload['action'] == 'contribute':
        if remaining() <= 0:
            raise ValueError('WINDOW_TIMEOUT')
        code, _ = client.call('/api/beta/codex', {'action': 'read'}, True, source)
        if code != 200:
            raise ValueError('READ_DENIED')
    if state['stage'] in ('claimed', 'sending'):
        if remaining() <= 0:
            raise ValueError('WINDOW_TIMEOUT')
        state['stage'] = 'sending'; save(state_path, state)
        receipt = reconcile(client, payload, source)
        state.update(stage='done', receipt=receipt); save(state_path, state)
    if state['stage'] != 'done' or not UUID.fullmatch(state['receipt']):
        raise ValueError('STATE_INVALID')
    if previously_done:
        if not UUID.fullmatch(state.get('mandate_id', '')):
            raise ValueError('MANDATE_MARKER_MISSING')
        return {'status': 'CONFIRMADA', 'receipt': state['receipt'],
                'origin': 'local-completed-state', 'mandateId': state['mandate_id']}
    return {'status': 'CONFIRMADA', 'receipt': state['receipt'], 'origin': 'server-response',
            'mandateId': state['mandate_id']}


if __name__ == '__main__':
    try:
        print(json.dumps(run(sys.argv[1])))
    except (IndexError, KeyError, ValueError, OSError, urllib.error.URLError) as error:
        print(json.dumps({'status': 'BLOCKED', 'reason': str(error)}))
        sys.exit(1)
