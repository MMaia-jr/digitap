#!/usr/bin/env python3
"""Read-only GPT continuity client, derived from the local digitap retomar."""
import argparse
import datetime as dt
import hashlib
import http.cookiejar as cj
import json
import os
from pathlib import Path
import re
import stat
import urllib.error as e
import urllib.request as u
import uuid

ORIGIN = 'https://beta-homolog.digitap.com.br'
SCOPE = ('agent', 'purpose', 'activityId', 'groupId', 'projectId', 'mandateId', 'expiresAt')

class Stop(Exception):
    pass

class NoRedirect(u.HTTPRedirectHandler):
    def redirect_request(self, *args):
        return None

def require(ok, reason):
    if not ok:
        raise Stop(reason)

def private(path, kind):
    try:
        s = path.lstat()
    except FileNotFoundError:
        raise Stop('CUSTODY_NOT_AVAILABLE') from None
    require(kind(s.st_mode) and s.st_uid == os.getuid() and not s.st_mode & 0o077,
            'CUSTODY_PERMISSIONS_INVALID')
    require(path.is_absolute() and path.resolve(strict=True) == path, 'CUSTODY_PATH_INVALID')
    return path

def metadata(root, name):
    return json.loads(private(root / name, stat.S_ISREG).read_text())

def load_session(store):
    private(store, stat.S_ISDIR)
    loc = metadata(store, 'cuidar.json')
    root = private(Path(loc['root']), stat.S_ISDIR)
    grant, state = metadata(root, 'list.json'), metadata(root, 'state.json')
    require(str(uuid.UUID(loc['mandate'])) == loc['mandate'] == grant['mandateId'] == state['mandate_id'],
            'MANDATE_CHANGED')
    require(state['stage'] == 'claimed' and grant['agent'] == 'GPT' and grant['purpose'] == 'solicitar',
            'SCOPE_DENIED')
    # The locator pins the previously selected mandate and activity.
    # Never discover or select another mandate.
    for field in ('activityId', 'groupId', 'projectId'):
        require(str(uuid.UUID(grant[field])) == grant[field], 'SCOPE_INVALID')
    require(loc.get('activityId') == grant['activityId'], 'SCOPE_DENIED')
    expires = dt.datetime.fromisoformat(grant['expiresAt'].replace('Z', '+00:00'))
    require(expires > dt.datetime.now(dt.timezone.utc), 'MANDATE_EXPIRED')
    jar = cj.MozillaCookieJar(str(private(root / 'cookies.txt', stat.S_ISREG)))
    jar.load(ignore_discard=True)
    valid = [c for c in jar if c.name == '__Host-digitap-coop-remember' and c.secure
             and c.path == '/' and c.domain == 'beta-homolog.digitap.com.br'
             and not c.domain_specified and c.expires and not c.is_expired()]
    require(len(valid) == 1 and hashlib.sha256(valid[0].value.encode()).hexdigest()
            == state['remembered_cookie_sha256'], 'ORIGINATING_SESSION_CHANGED')
    # No pending or other cookies leave the custody. Never save a response cookie.
    for c in list(jar):
        if c is not valid[0]:
            jar.clear(c.domain, c.path, c.name)
    return grant, jar

def request(opener, req):
    try:
        with opener.open(req, timeout=15) as res:
            status = res.status
            body = res.read(2097153)
            rid = res.headers.get('x-vercel-id', '')
    except e.HTTPError as err:
        status, body, rid = err.code, b'', err.headers.get('x-vercel-id', '')
    require(len(body) <= 2097152, 'RESPONSE_TOO_LARGE')
    return status, body, rid if re.fullmatch(r'[a-zA-Z0-9:-]{1,120}', rid) else None

def run(store, diagnostic=False, opener_factory=u.build_opener):
    receipt = {'utc': dt.datetime.now(dt.timezone.utc).isoformat(),
               'proxy_https_configured': bool(u.getproxies().get('https')),
               'proxy_bypass': bool(u.proxy_bypass('beta-homolog.digitap.com.br')),
               'custody': 'NOT_CONFIRMED', 'authority': 'NOT_CONFIRMED',
               'list_http': None, 'ingress_http': None, 'new_ingress': False}
    try:
        grant, jar = load_session(store)
    except (Stop, OSError, ValueError, KeyError, TypeError, AttributeError) as err:
        receipt['status'] = str(err) if isinstance(err, Stop) else 'CUSTODY_INVALID'
        if diagnostic:
            # Independent public probe. No cookies, no redirects, no ingress POST.
            try:
                status, _, rid = request(opener_factory(NoRedirect()), ORIGIN + '/api/beta/coop-ingress')
                receipt.update(ingress_http=status, request_id=rid)
            except (e.URLError, OSError, Stop) as exc:
                receipt['transport'] = type(exc).__name__
        return receipt
    receipt['custody'] = 'VALIDATED_LOCALLY'
    try:
        req = u.Request(ORIGIN + '/api/beta/codex', b'{"action":"list"}',
                        {'Origin': ORIGIN, 'Content-Type': 'application/json',
                         'x-digitap-coop-daily': '1', 'x-digitap-coop-mandate': grant['mandateId']})
        status, body, rid = request(opener_factory(NoRedirect(), u.HTTPCookieProcessor(jar)), req)
        receipt.update(list_http=status, request_id=rid)
        require(status == 200, 'LIST_HTTP_ERROR')
        data = json.loads(body)['result']
        require(all(data[k] == grant[k] for k in SCOPE)
                and data['participant']['id'] == grant['participant']['id']
                and isinstance(data['tasks'], list), 'AUTHORITY_MISMATCH')
        receipt.update(authority='CONFIRMED', count=len(data['tasks']), status='LISTED')
        if not diagnostic:
            receipt['tasks'] = data['tasks']
    except (e.URLError, OSError) as exc:
        receipt.update(status='TRANSPORT_UNAVAILABLE', transport=type(exc).__name__)
    except (Stop, ValueError, KeyError, TypeError, AttributeError) as exc:
        receipt['status'] = str(exc) if isinstance(exc, Stop) else 'RESPONSE_INVALID'
    return receipt

def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('action', choices=['retomar'])
    parser.add_argument('--cuidar-de-nos', required=True, action='store_true')
    parser.add_argument('--diagnostico', action='store_true')
    args = parser.parse_args()
    result = run(Path.home() / '.local/share/digitap-gpt', args.diagnostico)
    print(json.dumps(result, ensure_ascii=False))
    return 0 if result['authority'] == 'CONFIRMED' else 1

if __name__ == '__main__':
    raise SystemExit(main())
