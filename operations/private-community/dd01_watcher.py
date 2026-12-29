#!/usr/bin/env python3
"""DD-01 deterministic watcher: PR #46 + Issue #16, 10-minute cadence, 24h limit.

No inference: this job is a script (no_agent). It distinguishes material novelty
from notifications/checkpoints/operational responses and from its own receipts by
verifiable event IDs/registry, not by the shared GitHub account. It posts one
receipt only for material novelty, records the rest, and never resets the 24h
window. It never posts credentials/private content and never changes
Beta/prod/deploy/merge. If free/paid inference eligibility is not proven, complex
work stays with a human or a proven-free executor.
"""
import fcntl
import hashlib
import json
import os
import re
import secrets
import subprocess
import sys
import time
from pathlib import Path

BASE = Path(os.environ.get('DD01_BASE', '/Users/alexandrechagasleaocryptoboy/.hermes/cache/scratch/dd01-cron'))
REPO = Path('/Users/alexandrechagasleaocryptoboy/.hermes/cache/scratch/dd01-work/repo')
STATE = BASE / 'state.json'
LOCK = BASE / 'watcher.lock'
LOG = BASE / 'watcher.log'
LIMIT_SECONDS = 24 * 60 * 60

MATERIAL_RE = re.compile(
    r'\b[0-9a-f]{40}\b|contrarrevis|\bPASS\b|\bFAIL\b|INCONCLUSIVE|residual|'
    r'evid|proveni|diverg|autoriz|aprova|request|task|commit|diff|decision|'
    r'blocked|denied|accepted|fail-closed|valid|invalid',
    re.I,
)
ACK_RE = re.compile(
    r'^\s*(ok|recebi|recebido|obrigado|agradece|em analise|em análise|'
    r'concluido|concluído|feito|progresso|notificacao|notificação)\s*[.!]?\s*$',
    re.I | re.S,
)
CHECKPOINT_RE = re.compile(r'(?i)\b(checkpoint|handoff|status[ _-]?report)\b|DD01-Checkpoint')
EVENT_RE = re.compile(r'DD01-Event:\s*([0-9a-f]{32})')


def log(msg):
    line = f"{time.strftime('%Y-%m-%dT%H:%M:%SZ', time.gmtime())} {msg}"
    print(line, file=sys.stderr)
    try:
        with LOG.open('a') as f:
            f.write(line + '\n')
    except OSError:
        pass


def load_state():
    if STATE.exists():
        try:
            state = json.loads(STATE.read_text())
        except Exception:
            state = {}
    else:
        state = {}
    now = time.time()
    state.setdefault('created_at', now)
    state.setdefault('expires_at', now + LIMIT_SECONDS)
    state.setdefault('processed', {'pr46_issue': 0, 'pr46_review': 0, 'issue16': 0,
                                  'branch': '', 'manifest': ''})
    state.setdefault('ignore_ids', [])
    state.setdefault('receipts', {})
    state.setdefault('seen_ids', [])
    state.setdefault('events', [])
    state.setdefault('receipt_ids', [])
    state.setdefault('receipt_nonce', secrets.token_hex(16))
    state.setdefault('failures', 0)
    state.setdefault('retry_after', 0)
    state.setdefault('last_action', None)
    state.setdefault('closed', False)
    state.setdefault('initialized', False)
    # Event-based own-publication registry: old receipts and recorded reply IDs.
    own = set(state.get('ignore_ids', []))
    own |= {int(a['comment_id']) for a in ([state['last_action']] if state.get('last_action') else [])
            if a.get('comment_id')}
    own |= set(state.get('ignored_self_reactions', []))
    own |= {int(r.get('comment_id')) for r in state.get('receipts', {}).values()
            if r.get('comment_id')}
    state['receipt_ids'] = sorted(own)
    return state


def save_state(state):
    BASE.mkdir(parents=True, exist_ok=True)
    tmp = STATE.with_suffix('.tmp')
    tmp.write_text(json.dumps(state, indent=2, sort_keys=True))
    os.replace(tmp, STATE)


def gh(*args):
    return subprocess.run(['gh', *args], capture_output=True, text=True)


def latest_id(endpoint):
    p = gh('api', endpoint, '--paginate', '--jq', '.[].id')
    if p.returncode != 0:
        raise RuntimeError(p.stderr.strip() or 'gh api failed')
    ids = [int(x) for x in p.stdout.split() if x.strip().isdigit()]
    return max(ids) if ids else 0


def fetch_comments(endpoint):
    p = gh('api', endpoint, '--paginate', '--jq', '.[] | @json')
    if p.returncode != 0:
        raise RuntimeError(p.stderr.strip() or 'gh api failed')
    return [json.loads(line) for line in p.stdout.splitlines() if line.strip()]


def snapshot():
    return {
        'pr46_issue': latest_id('repos/MMaia-jr/digitap/issues/46/comments'),
        'pr46_issue_comments': fetch_comments('repos/MMaia-jr/digitap/issues/46/comments'),
        'pr46_review': latest_id('repos/MMaia-jr/digitap/pulls/46/comments'),
        'pr46_review_comments': fetch_comments('repos/MMaia-jr/digitap/pulls/46/comments'),
        'issue16': latest_id('repos/MMaia-jr/digitap/issues/16/comments'),
        'issue16_comments': fetch_comments('repos/MMaia-jr/digitap/issues/16/comments'),
        'branch': gh('api', 'repos/MMaia-jr/digitap/branches/hermes/continuidade-dd01',
                    '--jq', '.commit.sha // ""').stdout.strip(),
        'manifest': hashlib.sha256(
            (REPO / 'review-artifacts/coop-daily-http-client-v1/manifest.json').read_bytes()
        ).hexdigest(),
    }


def is_own_receipt(comment, state):
    body = comment.get('body', '') or ''
    match = EVENT_RE.search(body)
    if match and match.group(1) in state.get('receipts', {}):
        return True
    ids = set(state.get('receipt_ids', [])) | set(state.get('ignore_ids', []))
    ids |= {int(r.get('comment_id')) for r in state.get('receipts', {}).values()
            if r.get('comment_id')}
    return int(comment.get('id', 0)) in ids


def classify_comment(comment, state):
    if is_own_receipt(comment, state):
        return 'own_receipt'
    body = comment.get('body', '') or ''
    if CHECKPOINT_RE.search(body):
        return 'checkpoint'
    if ACK_RE.match(body.strip()):
        return 'operational_response' if re.search(r'(?i)recibo|receipt|respond', body) else 'notification'
    if MATERIAL_RE.search(body):
        return 'material'
    return 'notification'


def new_events(cur, state):
    events = []
    maxids = {}
    for key in ('pr46_issue', 'pr46_review', 'issue16'):
        comments = cur.get(f'{key}_comments', []) or []
        processed = int(state['processed'].get(key, 0) or 0)
        new = [c for c in comments if int(c.get('id', 0)) > processed]
        maxids[key] = max([processed] + [int(c.get('id', 0)) for c in new])
        for comment in new:
            classification = classify_comment(comment, state)
            events.append({
                'channel': key,
                'id': int(comment['id']),
                'author': (comment.get('user') or {}).get('login'),
                'created_at': comment.get('created_at'),
                'body': comment.get('body', '') or '',
                'classification': classification,
                'action': classification == 'material',
            })
    for key in ('branch', 'manifest'):
        value = cur.get(key, '')
        if value and value != state['processed'].get(key, ''):
            events.append({
                'channel': key, 'id': 0, 'author': 'system', 'created_at': None,
                'body': f'{key}={str(value)[:12]}', 'classification': 'material',
                'action': True,
            })
    maxids['branch'] = cur.get('branch', '')
    maxids['manifest'] = cur.get('manifest', '')
    return events, maxids


def prepare_receipt(cur, events, state):
    material = [e for e in events if e['action']]
    recorded = [e for e in events if not e['action']]
    event_id = secrets.token_hex(16)
    material_bits = [f"{e['channel']}:{e['id']}" for e in material]
    recorded_bits = [f"{e['channel']}:{e['id']}:{e['classification']}" for e in recorded]
    body = (
        "DD-01 deterministic watcher: material novelty detected.\n\n"
        f"DD01-Event: {event_id}\n"
        f"Material: " + ("; ".join(material_bits) or "branch/manifest") + "\n"
        f"Recorded non-material: " + ("; ".join(recorded_bits) or "none") + "\n\n"
        "This is a status receipt, not an inference or a code change. The scheduler "
        "is active and the event is recorded. Under the current restriction (no "
        "unproven free/paid inference, no Beta/prod/deploy/merge/new "
        "browser/credentials/infra), the next legitimate action requires a human or "
        "an executor with proven free access. "
        f"Historical engineering observation: hermes/continuidade-dd01 @ {cur.get('branch','')[:12]}. "
        "This branch observation is not an operational checkpoint or resume authority. "
        "A tick requires an explicitly pinned checkpointCommit matching its local repository.\n"
    )
    return event_id, body, material, recorded


def post_status(cur, events, state, event_id, body):
    material = [e for e in events if e['action']]
    if any(e['channel'] in ('pr46_issue', 'pr46_review') for e in material):
        p = gh('api', 'repos/MMaia-jr/digitap/issues/46/comments', '-f', f'body={body}')
    else:
        p = gh('api', 'repos/MMaia-jr/digitap/issues/16/comments', '-f', f'body={body}')
    if p.returncode != 0:
        raise RuntimeError(p.stderr.strip() or 'comment failed')
    try:
        return int(json.loads(p.stdout).get('id', 0))
    except Exception:
        return 0


def run_once(state, source=None, action=None):
    if state.get('closed'):
        print('FINAL CHECKPOINT: closed; no new execution.')
        return 0
    now = time.time()
    if now >= state.get('expires_at', 0):
        state['closed'] = True
        save_state(state)
        print('FINAL CHECKPOINT: 24h limit reached; closed and not restarted.')
        return 0
    if now < int(state.get('retry_after', 0)):
        return 0  # backoff: silent
    cur = source() if source else snapshot()
    if not state.get('initialized'):
        events, maxids = new_events(cur, state)
        state['processed'] = {**state['processed'], **maxids}
        state['seen_ids'] = sorted(set(state.get('seen_ids', [])) |
                                  {e['id'] for e in events if e['id']})
        state['events'] = [{'at': now, 'baseline': True,
                            'events': [{'channel': e['channel'], 'id': e['id'],
                                        'classification': e['classification']}
                                       for e in events]}]
        state['initialized'] = True
        save_state(state)
        log('baseline initialized; no action')
        return 0
    events, maxids = new_events(cur, state)
    material = [e for e in events if e['action']]
    if not material:
        state['processed'] = {**state['processed'], **maxids}
        state['seen_ids'] = sorted(set(state.get('seen_ids', [])) |
                                  {e['id'] for e in events if e['id']})
        state['events'] = (state.get('events', []) + [{
            'at': now, 'material': False,
            'events': [{'channel': e['channel'], 'id': e['id'],
                        'classification': e['classification']} for e in events],
        }])[-200:]
        save_state(state)
        log('no material; classified=' + ','.join(
            f"{e['channel']}:{e['id']}:{e['classification']}" for e in events) or 'none')
        return 0
    event_id, body, material, recorded = prepare_receipt(cur, events, state)
    do_action = action or (lambda c, e, s, eb, bd: post_status(c, e, s, eb, bd))
    try:
        comment_id = do_action(cur, events, state, event_id, body)
    except Exception as exc:
        state['failures'] = int(state.get('failures', 0)) + 1
        delay = min(2 ** min(state['failures'], 6), 6) * 60
        state['retry_after'] = now + delay
        save_state(state)
        log(f'transient failure #{state["failures"]}; backoff {delay}s: {exc}')
        return 0
    state['processed'] = {**state['processed'], **maxids}
    channel = material[0]['channel'] if material and material[0]['channel'] in (
        'pr46_issue', 'pr46_review', 'issue16') else 'pr46_issue'
    state['processed'][channel] = max(int(state['processed'].get(channel, 0)), int(comment_id))
    state['seen_ids'] = sorted(set(state.get('seen_ids', [])) |
                              {e['id'] for e in events if e['id']} | {int(comment_id)})
    state['receipts'][event_id] = {
        'comment_id': int(comment_id),
        'material': [{'channel': e['channel'], 'id': e['id']} for e in material],
        'recorded': [{'channel': e['channel'], 'id': e['id'],
                      'classification': e['classification']} for e in recorded],
        'at': now,
    }
    state['receipt_ids'] = sorted(set(state.get('receipt_ids', [])) | {int(comment_id)})
    state['failures'] = 0
    state['retry_after'] = 0
    state['last_action'] = {
        'at': now, 'event_id': event_id, 'comment_id': int(comment_id),
        'material': [{'channel': e['channel'], 'id': e['id']} for e in material],
        'recorded': [{'channel': e['channel'], 'id': e['id'],
                      'classification': e['classification']} for e in recorded],
    }
    state['events'] = (state.get('events', []) + [{
        'at': now, 'event_id': event_id,
        'material': [{'channel': e['channel'], 'id': e['id']} for e in material],
        'recorded': [{'channel': e['channel'], 'id': e['id'],
                      'classification': e['classification']} for e in recorded],
    }])[-200:]
    save_state(state)
    log(f"actioned material={[(e['channel'], e['id']) for e in material]} "
        f"recorded={[(e['channel'], e['id'], e['classification']) for e in recorded]} "
        f"comment_id={comment_id} event_id={event_id}")
    return 0


def run_tick(config_path, state):
    tick_script = Path(os.environ.get(
        'DD01_TICK_SCRIPT',
        str(Path(__file__).with_name('coop-dd01-tick.mjs')),
    ))
    if not tick_script.exists():
        log(f'tick script not found: {tick_script}')
        return 2
    # Engineering notifications never select the execution revision.
    try:
        config = json.loads(Path(config_path).read_text())
        if not isinstance(config, dict):
            raise ValueError('CHECKPOINT_REQUIRED')
        expected = config.get('checkpointCommit')
        if not isinstance(expected, str) or not re.fullmatch(r'[0-9a-f]{40}', expected):
            raise ValueError('CHECKPOINT_REQUIRED')
        repo = tick_script.resolve().parents[2]
        head = subprocess.run(['git', '-C', str(repo), 'rev-parse', 'HEAD'], capture_output=True, text=True)
        dirty = subprocess.run(['git', '-C', str(repo), 'status', '--porcelain'], capture_output=True, text=True)
        if head.returncode or dirty.returncode or head.stdout.strip() != expected or dirty.stdout.strip():
            raise ValueError('CHECKPOINT_MISMATCH')
    except (OSError, ValueError, TypeError) as error:
        log(f'checkpoint refused: {error}')
        return 2
    p = subprocess.run(['node', str(tick_script), '--config', config_path],
                       capture_output=True, text=True)
    if p.stdout.strip():
        print(p.stdout.strip())
    if p.returncode != 0:
        log(f'tick failed exit={p.returncode}: {p.stderr.strip()[:500]}')
        return p.returncode
    log(f"tick completed: {config_path} cycle={os.environ.get('DD01_CYCLE_ID') or '-'} exit={p.returncode}")
    return 0


def main():
    args = sys.argv[1:]
    if args and args[0] == '--selftest':
        return selftest()
    BASE.mkdir(parents=True, exist_ok=True)
    state = load_state()
    lock_f = open(LOCK, 'w')
    try:
        fcntl.flock(lock_f, fcntl.LOCK_EX | fcntl.LOCK_NB)
    except BlockingIOError:
        log('another run holds the lock; skipping')
        return 0
    tick_only = '--tick-only' in args
    try:
        tick_arg = None
        if '--tick' in args:
            tick_arg = args[args.index('--tick') + 1] if args.index('--tick') + 1 < len(args) else None
        elif (BASE / 'daily-dispatch.json').exists():
            tick_arg = str(BASE / 'daily-dispatch.json')
        if tick_arg:
            if state.get('closed') or time.time() >= int(state.get('expires_at', 0)):
                print('FINAL CHECKPOINT: closed; tick not started.')
                return 0
            rc = run_tick(tick_arg, state)
            if rc != 0:
                return rc
            if tick_only:
                return 0
            # The operational tick is local. Continue only with engineering
            # coordination (no automatic receipt for the tick itself).
            return run_once(state)
        if tick_only:
            return 0
        return run_once(state)
    finally:
        fcntl.flock(lock_f, fcntl.LOCK_UN)
        lock_f.close()


def selftest():
    """Isolated counterproofs: own receipt ignored, material acted, notification/
    checkpoint silent, no recursive receipt, 24h not reset, safe close."""
    import tempfile
    with tempfile.TemporaryDirectory() as td:
        global BASE, STATE, LOCK, LOG
        old = (BASE, STATE, LOCK, LOG)
        BASE = Path(td)
        STATE = BASE / 'state.json'
        LOCK = BASE / 'watcher.lock'
        LOG = BASE / 'watcher.log'
        try:
            state = load_state()
            state['initialized'] = True
            state['processed'] = {'pr46_issue': 0, 'pr46_review': 0, 'issue16': 0,
                                  'branch': 'b' * 40, 'manifest': 'm' * 64}
            state['seen_ids'] = []
            state['receipts'] = {}
            state['receipt_ids'] = []
            state['events'] = []
            state['expires_at'] = time.time() + 3600
            original_expiry = state['expires_at']
            receipts = []

            def source(extra):
                comments = [
                    {'id': 100, 'body': 'contrarrevisão PASS residual SHA 0123456789abcdef0123456789abcdef01234567',
                     'user': {'login': 'GPT'}},
                    {'id': 101, 'body': 'ok, recebi', 'user': {'login': 'Marcos'}},
                    {'id': 102, 'body': 'Checkpoint: HANDOFF atualizado', 'user': {'login': 'Astra'}},
                ] + extra
                return {
                    'pr46_issue_comments': comments,
                    'pr46_review_comments': [],
                    'issue16_comments': [],
                    'pr46_issue': max([c['id'] for c in comments] or [0]),
                    'pr46_review': 0,
                    'issue16': 0,
                    'branch': 'b' * 40,
                    'manifest': 'm' * 64,
                }

            def fake_action(cur, events, state, event_id, body):
                receipts.append({
                    'event_id': event_id,
                    'body': body,
                    'material': [e['id'] for e in events if e['action']],
                    'recorded': [e['id'] for e in events if not e['action']],
                })
                return 555 + len(receipts)

            assert run_once(state, lambda: source([]), fake_action) == 0
            assert len(receipts) == 1, receipts
            assert receipts[0]['material'] == [100], receipts
            assert 101 in receipts[0]['recorded'] and 102 in receipts[0]['recorded']
            event_id = receipts[0]['event_id']

            # Own receipt (event ID) + operational notification: no second receipt.
            extra = [
                {'id': 600, 'body': f'DD01-Event: {event_id}', 'user': {'login': 'MMaia-jr'}},
                {'id': 601, 'body': 'ok', 'user': {'login': 'Marcos'}},
            ]
            assert run_once(state, lambda: source(extra), fake_action) == 0
            assert len(receipts) == 1, 'recursive own receipt/notification produced a receipt'

            # A genuinely new material event produces exactly one receipt; old
            # own receipt/notification stay below the processed cursor.
            extra3 = [{'id': 700, 'body': 'contrarrevisão nova PASS',
                       'user': {'login': 'GPT'}}]
            assert run_once(state, lambda: source(extra3), fake_action) == 0
            assert len(receipts) == 2, receipts
            assert receipts[1]['material'] == [700], receipts

            # No new material: silence, no receipt.
            assert run_once(state, lambda: source(extra3), fake_action) == 0
            assert len(receipts) == 2, 're-ran after no new material'

            # The 24h window is not reset by events.
            assert state['expires_at'] == original_expiry, '24h window reset'

            # Safe close at the original deadline.
            state['expires_at'] = time.time() - 1
            save_state(state)
            assert run_once(state, lambda: source(extra3), fake_action) == 0
            assert state['closed'] is True
            assert len(receipts) == 2, 'acted after close'
            print('SELFTEST PASS: own receipt ignored, material acted, '
                  'notification/checkpoint silent, no loop, 24h preserved, safe close')
            return 0
        finally:
            BASE, STATE, LOCK, LOG = old


if __name__ == '__main__':
    sys.exit(main())