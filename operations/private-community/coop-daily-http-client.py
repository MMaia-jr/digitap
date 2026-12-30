#!/usr/bin/env python3
"""Bounded admission plus authorized actions, reused across works of a session.

Usage: python3 coop-daily-http-client.py PRIVATE_CONFIG.json
Config and its parent must be private (0700/0600). No model or browser waits here.

Session continuity (identity, custody, mandate) is separated from work
continuity (source, intent, operation, receipt), so many authorized works
share one admission. Enumerated agents keep the legacy single-work state;
'declarado' requires the four technical labels and a purpose, validated
locally and never normalized.
"""
from html.parser import HTMLParser
import fcntl
from contextlib import contextmanager
import stat
import hashlib
import http.cookiejar
import json
import os
import uuid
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
LABEL = re.compile(r"^[a-zA-Z0-9][a-zA-Z0-9._/-]{0,63}$")
ENUMERATED = ('GPT', 'Codex', 'Muse/TxAI')
PURPOSES = ('solicitar', 'responder', 'cooperar')


class Blocked(ValueError):
    """Deterministic block: reason plus optional HTTP/stage and provenance context."""
    def __init__(self, reason, http=None, stage=None, **context):
        super().__init__(reason)
        self.reason = reason
        self.http = http
        self.stage = stage
        for key, value in context.items():
            setattr(self, key, value)


def fail(reason, http=None, stage=None, **context):
    raise Blocked(reason, http, stage, **context)


def validate_declaration(declaration):
    # Format only. Values are never normalized, so a declaration can never
    # misrepresent the provider or model actually used.
    if not isinstance(declaration, dict):
        fail('DECLARATION_INVALID', stage='validate')
    for field in ('provider', 'model', 'version', 'environment'):
        value = declaration.get(field)
        if not isinstance(value, str) or not LABEL.fullmatch(value):
            fail('DECLARATION_INVALID:' + field, stage='validate')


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
    temporary = path.with_name(f"{path.name}.{os.getpid()}.{uuid.uuid4().hex}.tmp")
    try:
        fd = os.open(temporary, os.O_CREAT | os.O_EXCL | os.O_WRONLY, 0o600)
        with os.fdopen(fd, 'w') as output:
            json.dump(data, output, sort_keys=True)
            output.flush()
            os.fsync(output.fileno())
        os.replace(temporary, path)
    finally:
        if os.path.exists(temporary):
            os.unlink(temporary)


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
        self.mandate_id = config.get('mandateId')
        self.budget = lambda: 12

    def call(self, path, data=None, daily=False, source=None):
        remaining = self.budget()
        if remaining <= 0:
            raise ValueError('WINDOW_TIMEOUT')
        headers = {'Origin': self.origin}
        if self.mandate_id:
            headers['x-digitap-coop-mandate'] = self.mandate_id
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


class FormParser(HTMLParser):
    def __init__(self):
        super().__init__()
        self.csrf = None

    def handle_starttag(self, tag, attrs):
        if tag.lower() == 'input':
            values = {key.lower(): value for key, value in attrs}
            if values.get('name') == 'csrf' and values.get('value'):
                self.csrf = values['value']


def prepare_form(client, state=None):
    # GET returns the CSRF and the pending cookie actually used by the POST.
    # For new/requesting without a persisted marker this must not require one.
    code, page = client.call('/api/beta/coop-ingress')
    if code != 200:
        fail('INGRESS_UNAVAILABLE', http=code, stage='ingress')
    parser = FormParser()
    parser.feed(page)
    if not parser.csrf or not re.fullmatch(r'[a-f0-9]{64}', parser.csrf):
        fail('CSRF_UNAVAILABLE', stage='ingress')
    marker = cookie_digest(client, '__Host-digitap-coop-pending')
    if state is not None:
        if state['stage'] not in ('new', 'requesting') and not re.fullmatch(r'[a-f0-9]{64}', state.get('pending_cookie_sha256', '')):
            fail('SESSION_MARKER_MISSING', stage='session')
        state['pending_cookie_sha256'] = marker
    return page, parser.csrf, marker


def submit_form(client, action, csrf, agent=None, fields=None):
    data = {'action': action, 'csrf': csrf}
    if agent:
        data['agent'] = agent
    if fields:
        allowed = {'provider', 'model', 'version', 'environment', 'purpose'}
        unknown = set(fields) - allowed
        if unknown:
            fail('DECLARATION_INVALID:' + ','.join(sorted(unknown)), stage='validate')
        data.update(fields)
    return client.call('/api/beta/coop-ingress', data)


def form(client, action, agent=None, fields=None, state=None):
    page, csrf, marker = prepare_form(client, state)
    return submit_form(client, action, csrf, agent, fields)


def persist_intent(state, csrf, marker, agent, declaration, purpose, payload_id):
    state['stage'] = 'requesting'
    state['pending_cookie_sha256'] = marker
    state['request_intent'] = {
        'action': 'request',
        'agent': agent,
        'declaration': declaration,
        'purpose': purpose,
        'csrf': csrf,
        'pending_cookie_sha256': marker,
        'payload_id': payload_id,
    }


def submit_intent(client, state, action):
    intent = state.get('request_intent') or {}
    marker = cookie_digest(client, '__Host-digitap-coop-pending')
    if intent.get('pending_cookie_sha256') != marker:
        fail('ORIGINATING_SESSION_CHANGED', stage='session')
    if action == 'status':
        return submit_form(client, 'status', intent.get('csrf', ''))
    fields = {}
    if intent.get('agent') == 'declarado' and intent.get('declaration'):
        fields.update(intent['declaration'])
    if intent.get('purpose') is not None:
        fields['purpose'] = intent['purpose']
    return submit_form(client, 'request', intent.get('csrf', ''), intent.get('agent'), fields)


def correlate_intent(client, state, state_path):
    # Lost-response recovery: first ask with the exact saved CSRF/cookie. If the
    # row exists, no new request is made; only a 404 permits the same-key retry.
    if not state.get('request_intent'):
        return False
    code, page = submit_intent(client, state, 'status')
    if code == 404:
        code, page = submit_intent(client, state, 'request')
    if code == 409:
        code, page = submit_intent(client, state, 'status')
    if code not in (200, 202):
        fail('REQUEST_UNCERTAIN', http=code, stage='requesting')
    state['stage'] = request_state(state, code, page)
    save(state_path, state)
    return True


def correlate_legacy(client, state, state_path, update_stage=True):
    # Existing/legacy states: GET must expose the original request ID. A fresh
    # entry/no row is uncertain and never becomes a new request.
    page, csrf, marker = prepare_form(client, state)
    if state.get('request_id') and state['request_id'] not in page:
        fail('REQUEST_UNCERTAIN', stage='session')
    code, page = submit_form(client, 'status', csrf)
    if code == 404:
        fail('ADMISSION_EXPIRED', http=code, stage='session')
    if code not in (200, 202):
        fail('STATUS_UNAVAILABLE', http=code, stage='session')
    if update_stage:
        state['stage'] = request_state(state, code, page)
        save(state_path, state)
    else:
        save(state_path, state)
    return state['stage']


def guard_new_action(action):
    # A new admission cannot perform an authority-only operation; it must not
    # read a nonexistent payload id or pretend an ingress request is a mandate.
    if action in ('list', 'read', 'recover'):
        fail('MANDATE_MARKER_MISSING', stage='authority')


def request_fields(agent, declaration, purpose):
    fields = {}
    if agent == 'declarado' and declaration:
        fields.update(declaration)
    if purpose is not None:
        fields['purpose'] = purpose
    return fields


def daily_authority(client, state, state_path, config, agent, expected_purpose):
    # A claimed/active session is not an ingress request. Prove current
    # authority through the daily contract, preserving mandate/identity/purpose.
    code, listing = client.call('/api/beta/codex', {'action': 'list'}, True)
    if code != 200 or not isinstance(listing, dict):
        fail('DAILY_AUTHORITY_UNAVAILABLE', http=code, stage='authority')
    result = listing.get('result') or {}
    grant = result.get('result') if isinstance(result.get('result'), dict) else result
    # The daily route returns the grant directly in this client's usage.
    if not isinstance(grant, dict):
        grant = result
    if grant.get('agent') != agent or not UUID.fullmatch(grant.get('mandateId', '')) or \
            not isinstance(grant.get('tasks'), list):
        fail('DAILY_AUTHORITY_UNCONFIRMED', http=code, stage='authority')
    expected = config.get('mandateId')
    if expected is not None and expected != grant.get('mandateId'):
        fail('MANDATE_CHANGED', stage='authority')
    if state.get('mandate_id') and state['mandate_id'] != grant.get('mandateId'):
        fail('MANDATE_CHANGED', stage='authority')
    if expected_purpose is not None and grant.get('purpose') != expected_purpose:
        fail('PURPOSE_CHANGED', stage='authority')
    state['mandate_id'] = grant['mandateId']
    save(state_path, state)
    return grant


def request_state(state, code, page):
    match = REQUEST_ID.search(page)
    if not match or not UUID.fullmatch(match[1]):
        fail('CORRELATION_UNAVAILABLE', stage='requesting')
    if state.get('request_id') and state['request_id'] != match[1]:
        fail('CORRELATION_MISMATCH', stage='requesting')
    state['request_id'] = match[1]
    status = STATE.search(page)
    if status and status[1] in ('denied', 'revoked'):
        fail('ADMISSION_' + status[1].upper(), stage='requesting')
    if status and status[1] == 'approved':
        return 'approved'
    if (status and status[1] == 'pending') or (code == 202 and 'pendente' in page):
        return 'pending'
    fail('STATE_UNAVAILABLE', stage='requesting')


def reconcile(client, payload, source):
    if payload['action'] in ('contribute', 'confirm'):
        check = dict(payload, action='confirm')
        code, result = client.call('/api/beta/codex', check, True, source)
        if code != 200:
            fail('CONFIRM_UNAVAILABLE', http=code, stage='confirm')
        state = result.get('result', {}).get('status')
        if state == 'CONFIRMADA':
            return result['result']['entryId']
        if payload['action'] == 'confirm' or state != 'AUSENTE':
            fail('CONFIRM_' + str(state), stage='confirm')
    # A request key is immutable and unique per mandate. Repeating that key is
    # idempotent on the server, including after a lost HTTP response.
    code, result = client.call('/api/beta/codex', payload, True, source)
    if code != 200 or not result.get('result', {}).get('entryId'):
        fail('ACTION_NOT_CONFIRMED', http=code, stage='write')
    return result['result']['entryId']



def provenance_state(server_agent, expected):
    """Valid, exact SERVER_AGENT; explicit DIVERGENT; invalid without config fallback."""
    valid = isinstance(server_agent, str) and server_agent.strip() != ''
    exact = valid and server_agent == expected
    if not valid:
        provenance = 'INVALID'
    elif exact:
        provenance = 'SERVER_AGENT'
    else:
        provenance = 'DIVERGENT'
    return valid, exact, provenance, provenance == 'SERVER_AGENT'


def read_result(client, source, agent, mandate_id):
    code, body = client.call('/api/beta/codex', {'action': 'read'}, True, source)
    if code != 200:
        fail('READ_DENIED', http=code, stage='read')
    body = body.get('result') or {}
    server_agent = body.get('agent')
    valid, exact, provenance, accepted = provenance_state(server_agent, agent)
    out = {
        'status': 'READ' if provenance in ('SERVER_AGENT', 'DIVERGENT') else 'READ_DENIED',
        'reason': None if provenance in ('SERVER_AGENT', 'DIVERGENT') else 'PROVENANCE_INVALID',
        'agent': server_agent if valid else None,
        'serverAgent': server_agent,
        'configAgent': agent,
        'agentMatchesConfig': exact,
        'provenance': provenance,
        'accepted': accepted,
        'mandateId': mandate_id,
        'request': body.get('request'),
    }
    for key in ('participant', 'projectId', 'groupId', 'activityId'):
        if key in body:
            out[key] = body[key]
    if provenance == 'DIVERGENT':
        out['reason'] = 'PROVENANCE_DIVERGENT'
    return out


def recover_result(client, source, agent, mandate_id):
    code, body = client.call('/api/beta/codex', {'action': 'recover'}, True, source)
    if code == 409:
        fail('RECOVER_CONFLICT', http=409, stage='recover')
    if code != 200:
        fail('RECOVER_UNAVAILABLE', http=code, stage='recover')
    body = body.get('result') or {}
    server_agent = body.get('agent')
    valid, exact, provenance, accepted = provenance_state(server_agent, agent)
    base = {
        'serverAgent': server_agent,
        'configAgent': agent,
        'agentMatchesConfig': exact,
        'provenance': provenance,
        'accepted': accepted,
        'mandateId': mandate_id,
        'entries': None if provenance == 'INVALID' else body.get('entries'),
        'responseCount': None if provenance == 'INVALID' else body.get('responseCount'),
    }
    if provenance == 'SERVER_AGENT':
        return {'status': 'RECOVERED', 'agent': server_agent, **base}
    if provenance == 'DIVERGENT':
        return {'status': 'RECOVERED', 'agent': server_agent,
                'reason': 'PROVENANCE_DIVERGENT', **base}
    return {'status': 'RECOVER_DENIED', 'reason': 'PROVENANCE_INVALID',
            'agent': None, **base}


def ensure_read_provenance(client, source, agent, mandate_id):
    pre = read_result(client, source, agent, mandate_id)
    if pre['provenance'] != 'SERVER_AGENT' or not pre['accepted']:
        fail('PROVENANCE_DENIED', stage='read',
             provenance=pre['provenance'], serverAgent=pre.get('serverAgent'),
             configAgent=pre['configAgent'], accepted=pre['accepted'])
    return pre


@contextmanager
def session_custody(config):
    # Same stdlib advisory lock as the watcher, held by the actual writer.
    # Never unlink lock files: process death releases the kernel lock safely.
    handles = []
    try:
        for value in sorted({str(Path(config[key]).absolute()) for key in ('state', 'cookies')}):
            path = private(value + '.session.lock', False)
            fd = os.open(path, os.O_CREAT | os.O_RDWR | os.O_NOFOLLOW, 0o600)
            handles.append(fd)
            info = os.fstat(fd)
            if not stat.S_ISREG(info.st_mode) or info.st_uid != os.getuid() or info.st_mode & 0o077:
                fail('SESSION_LOCK_INVALID', stage='session')
            try:
                fcntl.flock(fd, fcntl.LOCK_EX | fcntl.LOCK_NB)
            except BlockingIOError:
                fail('SESSION_BUSY', stage='session')
        yield
    finally:
        for fd in reversed(handles):
            os.close(fd)


def run(config_path, sleep=time.sleep, now=time.time, monotonic=time.monotonic):
    os.umask(0o077)
    config = json.loads(private(config_path).read_text())
    with session_custody(config):
        return run_locked(config, config_path, sleep, now, monotonic)


def run_locked(config, config_path, sleep=time.sleep, now=time.time, monotonic=time.monotonic):
    agent = config.get('agent')
    declaration = config.get('declaration')
    purpose = config.get('purpose')
    if agent == 'declarado':
        validate_declaration(declaration)
        if purpose not in PURPOSES:
            fail('PURPOSE_INVALID', stage='validate')
    elif agent not in ENUMERATED:
        fail('AGENT_DENIED', stage='validate')
    else:
        declaration = None
        if purpose is not None and purpose not in PURPOSES:
            fail('PURPOSE_INVALID', stage='validate')
    payload, source = config['payload'], config.get('source')
    action = payload.get('action')
    if action not in ('request', 'contribute', 'confirm', 'read', 'list', 'recover'):
        fail('ACTION_DENIED', stage='validate')
    if action in ('contribute', 'confirm', 'read', 'recover') and not source:
        fail('ACTION_DENIED', stage='validate')
    if action in ('request', 'list') and source:
        fail('ACTION_DENIED', stage='validate')
    if source and not UUID.fullmatch(source):
        fail('SOURCE_DENIED', stage='validate')
    if action == 'request' and not UUID.fullmatch(payload.get('id', '')):
        fail('IDEMPOTENCY_KEY_REQUIRED', stage='validate')
    deadline = config['deadlineEpoch']
    if not isinstance(deadline, (int, float)) or deadline <= now() or deadline - now() > 7200:
        fail('DEADLINE_DENIED', stage='validate')
    state_path = Path(config['state'])
    if len({str(Path(config_path).resolve()), str(state_path.resolve()),
            str(Path(config['cookies']).resolve())}) != 3:
        fail('CUSTODY_PATH_CONFLICT', stage='validate')
    # Session continuity: identity, custody and mandate. Work continuity:
    # source, intent, operation and receipt. The session fingerprint never
    # binds a payload, so many authorized works reuse one admission.
    session_identity = {'origin': config['origin'], 'agent': agent}
    if agent == 'declarado':
        session_identity['declaration'] = declaration
        session_identity['purpose'] = purpose
    elif purpose is not None:
        session_identity['purpose'] = purpose
    # The deadline is operational budget, not session identity: restarting or
    # resuming with a fresh deadline must not reset the admission.
    legacy_identity = dict(session_identity, deadline=deadline)
    session_fp = hashlib.sha256(json.dumps(session_identity,
        sort_keys=True, ensure_ascii=False).encode()).hexdigest()
    legacy_fp = hashlib.sha256(json.dumps(dict(legacy_identity,
        source=source, payload=payload),
        sort_keys=True, ensure_ascii=False).encode()).hexdigest()
    work_key = hashlib.sha256(json.dumps({'source': source, 'payload': payload},
        sort_keys=True, ensure_ascii=False).encode()).hexdigest()
    if state_path.exists():
        state = json.loads(private(state_path).read_text())
    else:
        state = {'version': 2, 'stage': 'new', 'fingerprint': session_fp, 'works': {}}
    works = state.get('works')
    if state.get('version') == 2 and isinstance(works, dict):
        if state.get('fingerprint') != session_fp:
            fail('SESSION_SCOPE_MISMATCH', stage='validate')
    else:
        # Legacy state: a single work bound to source, intent and payload.
        if state.get('fingerprint') != legacy_fp:
            fail('STATE_SCOPE_MISMATCH', stage='validate')
        works = None
    previously_done = state['stage'] == 'done' and works is None
    client = Client(config)
    monotonic_deadline = monotonic() + max(0, deadline - now())
    remaining = lambda: min(deadline - now(), monotonic_deadline - monotonic())
    client.budget = remaining
    was_new = state['stage'] == 'new'
    if was_new:
        guard_new_action(action)
    if was_new:
        if remaining() <= 0:
            fail('WINDOW_TIMEOUT', stage='ingress')
        # Persist intent/custody before the first mutation. The POST may be
        # lost; resume uses the same CSRF/cookie and status-first correlation.
        page, csrf, marker = prepare_form(client, state)
        declaration_map = dict(declaration) if agent == 'declarado' else None
        persist_intent(state, csrf, marker, agent, declaration_map, purpose, config['payload']['id'])
        save(state_path, state)
        fields = request_fields(agent, declaration_map, purpose)
        code, page = submit_form(client, 'request', csrf, agent, fields)
        if code == 409:
            # Row already exists in this session (e.g. lost response observed).
            correlate_intent(client, state, state_path)
        elif code == 404:
            fail('REQUEST_UNCERTAIN', http=code, stage='requesting')
        elif code not in (200, 202):
            fail('REQUEST_UNCERTAIN', http=code, stage='requesting')
        else:
            state['stage'] = request_state(state, code, page); save(state_path, state)
    elif state['stage'] == 'requesting' and state.get('request_intent'):
        correlate_intent(client, state, state_path)
    elif state['stage'] in ('requesting', 'pending', 'approved'):
        correlate_legacy(client, state, state_path, update_stage=True)
    elif state['stage'] in ('claimed', 'sending', 'done'):
        # Active daily session: the pending ingress cookie/form is not the
        # authority. Prove mandate/identity/purpose through the daily contract.
        pass
    else:
        fail('STATE_INVALID', stage='state')
    delay = 2
    while state['stage'] == 'pending' and remaining() > 0:
        code, page = form(client, 'status', state=state)
        if code == 404:
            fail('ADMISSION_EXPIRED', http=code, stage='pending')
        if code != 200:
            fail('STATUS_UNAVAILABLE', http=code, stage='pending')
        state['stage'] = request_state(state, code, page); save(state_path, state)
        if state['stage'] == 'approved':
            break
        sleep(min(delay, max(0, remaining())))
        delay = min(delay * 2, 30)
    if state['stage'] == 'pending':
        fail('ADMISSION_TIMEOUT', stage='pending')
    if state['stage'] != 'done' and remaining() <= 0:
        fail('WINDOW_TIMEOUT', stage='session')
    if state['stage'] == 'approved':
        # A lost claim response is safe to retry in the same cookie session.
        for _ in range(2):
            if remaining() <= 0:
                fail('WINDOW_TIMEOUT', stage='claim')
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
            fail('CLAIM_UNCONFIRMED', stage='claim')
    mandate_id = state.get('mandate_id')
    grant = {}
    if state['stage'] == 'sending' and works is None and not UUID.fullmatch(state.get('mandate_id', '')):
        fail('MANDATE_MARKER_MISSING', stage='authority')
    if state['stage'] in ('claimed', 'sending', 'done'):
        grant = daily_authority(client, state, state_path, config, agent, config.get('expectedPurpose'))
        mandate_id = grant['mandateId']
    else:
        grant = {}
    if action == 'list':
        out = {'status': 'LISTED', 'agent': grant.get('agent'), 'purpose': grant.get('purpose'),
               'mandateId': mandate_id, 'tasks': grant.get('tasks')}
        for key in ('participant', 'projectId', 'groupId', 'activityId', 'expiresAt'):
            if key in grant:
                out[key] = grant[key]
        return out
    if action == 'read':
        return read_result(client, source, agent, mandate_id)
    if action == 'recover':
        return recover_result(client, source, agent, mandate_id)
    if works is None:
        # Legacy: one work bound to the exact payload; on-disk format kept.
        if state['stage'] == 'claimed' and action == 'contribute':
            if remaining() <= 0:
                fail('WINDOW_TIMEOUT', stage='read')
            ensure_read_provenance(client, source, agent, mandate_id)
        if state['stage'] in ('claimed', 'sending'):
            if remaining() <= 0:
                fail('WINDOW_TIMEOUT', stage='write')
            state['stage'] = 'sending'; save(state_path, state)
            receipt = reconcile(client, payload, source)
            state.update(stage='done', receipt=receipt); save(state_path, state)
        if state['stage'] != 'done' or not UUID.fullmatch(state['receipt']):
            fail('STATE_INVALID', stage='write')
        if previously_done:
            if not UUID.fullmatch(state.get('mandate_id', '')):
                fail('MANDATE_MARKER_MISSING', stage='authority')
            return {'status': 'CONFIRMADA', 'receipt': state['receipt'],
                    'origin': 'local-completed-state', 'mandateId': state['mandate_id']}
        return {'status': 'CONFIRMADA', 'receipt': state['receipt'], 'origin': 'server-response',
                'mandateId': state['mandate_id']}
    # Session reuse: each new payload is a new work in the same admission.
    work = state['works'].get(work_key)
    if work and work.get('stage') == 'done' and UUID.fullmatch(work.get('receipt', '')):
        return {'status': 'CONFIRMADA', 'receipt': work['receipt'],
                'origin': 'local-completed-state', 'mandateId': mandate_id}
    if action == 'contribute':
        if remaining() <= 0:
            fail('WINDOW_TIMEOUT', stage='read')
        ensure_read_provenance(client, source, agent, mandate_id)
    if remaining() <= 0:
        fail('WINDOW_TIMEOUT', stage='write')
    state['works'][work_key] = {'stage': 'sending'}
    save(state_path, state)
    receipt = reconcile(client, payload, source)
    state['works'][work_key] = {'stage': 'done', 'receipt': receipt}
    save(state_path, state)
    return {'status': 'CONFIRMADA', 'receipt': receipt, 'origin': 'server-response',
            'mandateId': mandate_id}


def blocked_output(error):
    """Structured determination: reason, optional HTTP status, optional stage.

    The process exit code stays separate: 0 on success, 1 on any block.
    """
    out = {'status': 'BLOCKED', 'reason': str(error)}
    http = getattr(error, 'http', None)
    stage = getattr(error, 'stage', None)
    if http is not None:
        out['httpStatus'] = http
    if stage is not None:
        out['stage'] = stage
    for key in ('provenance', 'serverAgent', 'configAgent', 'accepted'):
        if hasattr(error, key):
            out[key] = getattr(error, key)
    return out


if __name__ == '__main__':
    try:
        print(json.dumps(run(sys.argv[1]), ensure_ascii=False, sort_keys=True))
    except (IndexError, KeyError, ValueError, OSError, urllib.error.URLError) as error:
        print(json.dumps(blocked_output(error), ensure_ascii=False, sort_keys=True))
        sys.exit(1)
