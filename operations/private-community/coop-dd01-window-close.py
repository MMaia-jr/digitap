#!/usr/bin/env python3
"""Close the authorized DD-01 Beta alias after 24 hours, independent of Codex."""
import json
import os
from pathlib import Path
import re
import subprocess
import sys
import time
import urllib.error
import urllib.request

PROJECT = 'ce757e3a-2237-4915-90ce-b852fc395160'
GROUP = 'da83eb2d-1a0c-4c8f-9a98-1d0f666dbabb'
ACTIVITY = 'ed8d9475-d908-439f-8c6f-e36050a6c2b5'
BETA_REF = 'looaneeqzxikneophzlv'

ALIAS = 'beta-homolog.digitap.com.br'
CLOSED = 'dpl_DzAWjeqvnk8bq5yKPAZSMCowMVoT'
VERCEL = '/usr/local/bin/vercel'


def private_json(path):
    path = Path(path)
    info = path.lstat()
    if not path.is_file() or info.st_uid != os.getuid() or info.st_mode & 0o077 or info.st_size > 4096:
        raise RuntimeError('PRIVATE_FILE')
    return json.loads(path.read_text())


def config(directory):
    directory = Path(directory)
    info = directory.lstat()
    if not directory.is_absolute() or not directory.is_dir() or info.st_uid != os.getuid() or info.st_mode & 0o077:
        raise RuntimeError('PRIVATE_DIR')
    data = private_json(directory / 'window.json')
    focal = data.get('windowSeconds') == 3600
    if (data.get('alias') != ALIAS or data.get('closedDeployment') != CLOSED or
        data.get('projectId') != PROJECT or data.get('groupId') != GROUP or
        data.get('activityId') != ACTIVITY or
        not re.fullmatch(r'dpl_[A-Za-z0-9]{12,40}', data.get('openDeployment', '')) or
        not isinstance(data.get('armedAt'), int) or
        not isinstance(data.get('openBy'), int) or
        not 0 < data['openBy'] - data['armedAt'] <= 600 or
        (focal and (not isinstance(data.get('requestIds'), list) or
            len(data['requestIds']) != 2 or
            len(set(data['requestIds'])) != 2 or
            any(not isinstance(value, str) or not re.fullmatch(
                r'[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}',
                value) for value in data['requestIds'])))):
        raise RuntimeError('WINDOW_SCOPE')
    if 'windowSeconds' in data and not focal:
        raise RuntimeError('WINDOW_SCOPE')
    if focal and not re.fullmatch(r'br\.digitap\.astra-[a-z0-9-]{1,48}', data.get('watcherLabel', '')):
        raise RuntimeError('WINDOW_SCOPE')
    return directory, data


def alias_deployment():
    result = subprocess.run([VERCEL, 'alias', 'ls', '--json', '--scope', 'digitap',
                             '--non-interactive'], capture_output=True, text=True, timeout=30)
    if result.returncode:
        raise RuntimeError('ALIAS_READ')
    matches = [item for item in json.loads(result.stdout).get('aliases', [])
               if item.get('alias') == ALIAS]
    if len(matches) != 1:
        raise RuntimeError('ALIAS_AMBIGUOUS')
    return matches[0].get('deploymentId')


def restore_alias(open_deployment):
    current = alias_deployment()
    if current == CLOSED:
        return
    if current != open_deployment:
        raise RuntimeError('ALIAS_MOVED_INDEPENDENTLY')
    result = subprocess.run([VERCEL, 'alias', 'set', CLOSED, ALIAS,
                             '--scope', 'digitap', '--non-interactive'],
                            capture_output=True, text=True, timeout=60)
    if result.returncode or alias_deployment() != CLOSED:
        raise RuntimeError('GATE_OFF_UNCONFIRMED')


def verify_closed():
    if alias_deployment() != CLOSED:
        raise RuntimeError('GATE_OFF_UNCONFIRMED')
    for path in ('/api/beta/coop-ingress', '/api/beta/codex'):
        try:
            urllib.request.urlopen('https://' + ALIAS + path, timeout=12)
        except urllib.error.HTTPError as error:
            if error.code == 401:
                continue
            raise RuntimeError('GATE_NEGATIVE_UNCONFIRMED') from None
        raise RuntimeError('GATE_NEGATIVE_UNCONFIRMED')


def stop_watcher(data):
    if data.get('windowSeconds') != 3600:
        return
    label = 'gui/' + str(os.getuid()) + '/' + data['watcherLabel']
    present = subprocess.run(['/bin/launchctl', 'print', label], capture_output=True, timeout=15)
    if present.returncode:
        return
    removed = subprocess.run(['/bin/launchctl', 'bootout', label], capture_output=True, timeout=15)
    if removed.returncode and subprocess.run(['/bin/launchctl', 'print', label],
                                             capture_output=True, timeout=15).returncode == 0:
        raise RuntimeError('WATCHER_STILL_ARMED')


def management_query(sql):
    secret = subprocess.run(['/usr/bin/security', 'find-generic-password', '-s',
                             'Supabase CLI', '-a', 'supabase', '-w'],
                            capture_output=True, timeout=20)
    if secret.returncode or not secret.stdout:
        raise RuntimeError('REVOCATION_CUSTODY')
    token = bytearray(secret.stdout.strip())
    try:
        request = urllib.request.Request(
            'https://api.supabase.com/v1/projects/' + BETA_REF + '/database/query',
            data=json.dumps({'query': sql}).encode(), method='POST',
            headers={'Authorization': 'Bearer ' + token.decode(),
                     'Content-Type': 'application/json'})
        with urllib.request.urlopen(request, timeout=15) as response:
            if response.status != 201:
                raise RuntimeError('REVOCATION_HTTP')
            return json.load(response)
    except urllib.error.HTTPError:
        raise RuntimeError('REVOCATION_HTTP') from None
    finally:
        token[:] = b'\x00' * len(token)


def revoke_window(data, end):
    # This window is bound to one project, group and activity. No other authority
    # is selected by agent label, source text or a model's declaration. The
    # nominal deadline is not a revocation cutoff: approval may finish late.
    selected = (" and (r.id in (" + ','.join("'" + value + "'" for value in data['requestIds']) +
                f") or r.decided_at >= to_timestamp({data['armedAt']}))") if data.get('windowSeconds') == 3600 else ''
    scope = f"""r.group_id='{GROUP}' and r.activity_id='{ACTIVITY}'
      and g.id=r.group_id and g.projeto_id='{PROJECT}'
      {selected if selected else f"and r.decided_at >= to_timestamp({data['armedAt']})"}
      and r.decided_at <= cutoff
      and r.status in ('approved','revoked')"""
    management_query(f"""do $$
    declare cutoff timestamptz; remaining integer;
    begin
    -- Wait for in-flight admissions, then use one database-clock cutoff for
    -- updates and readback while admissions remain locked out.
    lock table digitap_beta.coop_browser_requests in share row exclusive mode;
    cutoff := clock_timestamp();
    update public.mandatos_codex_grupo m set revogado_em=clock_timestamp()
      from digitap_beta.coop_browser_requests r, public.grupos_privados g
      where {scope} and r.mandate_id=m.id and m.grupo_id=r.group_id
        and m.vinculo_cliente=r.binding_id and m.revogado_em is null;
    update public.vinculos_clientes_coop v set revogado_em=clock_timestamp()
      from digitap_beta.coop_browser_requests r, public.grupos_privados g
      where {scope} and r.binding_id=v.id and v.revogado_em is null
        and exists(select 1 from public.mandatos_codex_grupo m
          where m.id=r.mandate_id and m.vinculo_cliente=v.id and m.revogado_em is not null)
        and not exists(select 1 from public.mandatos_codex_grupo other_m
          where other_m.vinculo_cliente=v.id and other_m.revogado_em is null
            and other_m.expira_em > clock_timestamp());
    update digitap_beta.coop_browser_requests r set status='revoked'
      from public.grupos_privados g
      where {scope} and r.status='approved'
        and exists(select 1 from public.mandatos_codex_grupo m
          where m.id=r.mandate_id and m.revogado_em is not null);
    select count(*) into remaining from digitap_beta.coop_browser_requests r
      join public.grupos_privados g on g.id=r.group_id
      left join public.mandatos_codex_grupo m on m.id=r.mandate_id
      left join public.vinculos_clientes_coop v on v.id=r.binding_id
      where {scope} and (r.status<>'revoked' or m.revogado_em is null
        or (v.revogado_em is null and not exists(select 1 from public.mandatos_codex_grupo other_m
          where other_m.vinculo_cliente=v.id and other_m.revogado_em is null
            and other_m.expira_em > clock_timestamp())));
    if remaining <> 0 then raise exception 'REVOCATION_INCOMPLETE'; end if;
    end $$;""")


def deadline(directory, data, now):
    marker = directory / 'opened.json'
    if not marker.exists():
        return None
    opened = private_json(marker).get('openedAt')
    if (not isinstance(opened, int) or opened < data['armedAt'] or
        opened > data['openBy'] or opened > now + 5):
        raise RuntimeError('OPEN_MARKER_INVALID')
    return opened + data.get('windowSeconds', 86400)


def watch(directory, data):
    while True:
        now = int(time.time())
        try:
            end = deadline(directory, data, now)
        except Exception as marker_error:
            restore_alias(data['openDeployment'])
            verify_closed()
            revoke_window(data, data['openBy'] + data.get('windowSeconds', 86400))
            raise RuntimeError('OPEN_MARKER_INVALID') from marker_error
        if end is None:
            if now >= data['openBy'] or (directory / 'close-now').exists():
                restore_alias(data['openDeployment'])
                verify_closed()
                revoke_window(data, data['openBy'] + data.get('windowSeconds', 86400))
                return 'GATE_CLOSED_VERIFIED' if (directory / 'close-now').exists() else 'OPEN_NOT_MARKED_CLOSED'
            time.sleep(min(5, data['openBy'] - now))
            continue
        if now >= end or (directory / 'close-now').exists():
            restore_alias(data['openDeployment'])
            verify_closed()
            revoke_window(data, end)
            return 'GATE_CLOSED_VERIFIED'
        time.sleep(min(30, end - now))


def main():
    if len(sys.argv) != 3 or sys.argv[1] not in ('--preflight', '--watch'):
        raise RuntimeError('ARGS')
    directory, data = config(sys.argv[2])
    if sys.argv[1] == '--preflight':
        expected_alias = data['openDeployment'] if data.get('windowSeconds') == 3600 else CLOSED
        if (alias_deployment() != expected_alias or int(time.time()) > data['openBy'] or
            (directory / 'opened.json').exists() or
            (directory / 'close-receipt.json').exists()):
            raise RuntimeError('PREFLIGHT_GATE')
        print('WATCHDOG_READY')
        return
    receipt = directory / 'close-receipt.json'
    if receipt.exists():
        prior = private_json(receipt)
        if prior.get('closedDeployment') != CLOSED:
            raise RuntimeError('CLOSE_RECEIPT_CONFLICT')
        verify_closed()
        return
    try:
        outcome = watch(directory, data)
    finally:
        stop_watcher(data)
    with receipt.open('x') as output:
        os.chmod(receipt, 0o600)
        json.dump({'outcome': outcome, 'closedAt': int(time.time()),
                   'closedDeployment': CLOSED}, output, sort_keys=True)
    print(outcome)


if __name__ == '__main__':
    try:
        main()
    except Exception as error:
        print('WATCHDOG_INCOMPLETE', str(error), file=sys.stderr)
        raise SystemExit(1)
