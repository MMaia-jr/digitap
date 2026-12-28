#!/usr/bin/env python3
"""Bounded closure of one founder-authorized Beta window; no agent authority is issued here."""
import json
import os
import pathlib
import re
import subprocess
import sys
import time
import urllib.error
import urllib.request

BETA_REF = 'looaneeqzxikneophzlv'
ALIAS = 'beta-homolog.digitap.com.br'
OPEN = 'dpl_5s25eVTiD9wDxy45TPZakLabcGAH'
CLOSED = 'dpl_9fuR4y2yA9MyT6Dazm1C2gb117RR'
WORKDIR = '/private/tmp/digitap-beta-deploy-5bbb1a0'
UUID = re.compile(r'^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$')


def private_json(path):
    path = pathlib.Path(path)
    stat = path.lstat()
    if not path.is_file() or stat.st_uid != os.getuid() or stat.st_mode & 0o077 or stat.st_size > 16384:
        raise RuntimeError('PRIVATE_FILE')
    return json.loads(path.read_text())


def load(directory):
    directory = pathlib.Path(directory)
    stat = directory.lstat()
    if not directory.is_absolute() or not directory.is_dir() or stat.st_uid != os.getuid() or stat.st_mode & 0o077:
        raise RuntimeError('PRIVATE_DIR')
    config = private_json(directory / 'connect.json')
    if (config.get('scope') != 'private-connect-beta' or
        config.get('endpoint') != 'https://' + ALIAS + '/api/beta/codex' or
        config.get('approvedOrigin') != 'https://' + ALIAS or
        config.get('gateOnDeployment') != OPEN or config.get('gateOffDeployment') != CLOSED or
        not re.fullmatch(r'br\.digitap\.astra-[a-z0-9-]{1,48}', config.get('jobLabel', '')) or
        any(not UUID.fullmatch(config.get(key, '')) for key in
            ('mandateId', 'requestId', 'activityId', 'groupId', 'projectId')) or
        not re.fullmatch(r'[0-9a-f]{64}', config.get('token', ''))):
        raise RuntimeError('CLOSURE_SCOPE')
    # datetime avoids locale-dependent interpretation of the ISO window.
    from datetime import datetime
    end = datetime.fromisoformat(config['expiresAt'].replace('Z', '+00:00')).timestamp()
    start = datetime.fromisoformat(config['startsAt'].replace('Z', '+00:00')).timestamp()
    if end <= start or end - start > 86400:
        raise RuntimeError('CLOSURE_WINDOW')
    return directory, config, end


def command(args, *, cwd=None, timeout=30):
    return subprocess.run(args, cwd=cwd, capture_output=True, text=True, timeout=timeout)


def alias_deployment():
    result = command(['/usr/local/bin/vercel', 'alias', 'list', '--json', '--scope', 'digitap',
                      '--non-interactive'], cwd=WORKDIR)
    if result.returncode:
        raise RuntimeError('ALIAS_READ')
    matches = [item for item in json.loads(result.stdout).get('aliases', []) if item.get('alias') == ALIAS]
    if len(matches) != 1:
        raise RuntimeError('ALIAS_AMBIGUOUS')
    return matches[0].get('deploymentId')


def bootout(label):
    target = 'gui/' + str(os.getuid()) + '/' + label
    present = command(['/bin/launchctl', 'print', target])
    if present.returncode:
        return True
    result = command(['/bin/launchctl', 'bootout', target])
    if result.returncode and not command(['/bin/launchctl', 'print', target]).returncode:
        raise RuntimeError('VIGIA_BOOTOUT')
    return True


def management_query(sql):
    secret = subprocess.run(['/usr/bin/security', 'find-generic-password', '-s', 'Supabase CLI',
                             '-a', 'supabase', '-w'], capture_output=True, timeout=20)
    if secret.returncode or not secret.stdout:
        raise RuntimeError('CLOSURE_CUSTODY')
    token = bytearray(secret.stdout.strip())
    try:
        request = urllib.request.Request(
            'https://api.supabase.com/v1/projects/' + BETA_REF + '/database/query',
            data=json.dumps({'query': sql}).encode(), method='POST',
            headers={'Authorization': 'Bearer ' + token.decode(), 'Content-Type': 'application/json'})
        with urllib.request.urlopen(request, timeout=15) as response:
            if response.status != 201:
                raise RuntimeError('CLOSURE_SQL_HTTP')
            return json.load(response)
    except urllib.error.HTTPError:
        raise RuntimeError('CLOSURE_SQL_HTTP') from None
    finally:
        token[:] = b'\x00' * len(token)


def revoke(config):
    mandate, source, group, activity, project = (config[key] for key in
        ('mandateId', 'requestId', 'groupId', 'activityId', 'projectId'))
    # IDs passed here were validated as UUIDs. Only revocation is mutable; provenance stays intact.
    sql = f"""update public.mandatos_codex_grupo m set revogado_em=clock_timestamp()
      from public.comentarios_grupo_privado s, public.grupos_privados g
      where m.id='{mandate}' and m.grupo_id='{group}' and m.solicitacao_id='{source}'
        and m.agente='Codex' and g.id=m.grupo_id and g.projeto_id='{project}'
        and s.id=m.solicitacao_id and s.grupo_id=m.grupo_id
        and s.atividade_id='{activity}' and m.revogado_em is null returning m.id"""
    management_query(sql)
    check = management_query(f"""select m.id from public.mandatos_codex_grupo m
      join public.comentarios_grupo_privado s on s.id=m.solicitacao_id and s.grupo_id=m.grupo_id
      join public.grupos_privados g on g.id=m.grupo_id
      where m.id='{mandate}' and m.grupo_id='{group}' and m.solicitacao_id='{source}'
        and m.agente='Codex' and g.projeto_id='{project}' and
        s.atividade_id='{activity}' and m.revogado_em is not null""")
    if len(check) != 1 or check[0].get('id') != mandate:
        raise RuntimeError('MANDATE_NOT_REVOKED')
    return True


def negative(config):
    headers = {'Authorization': 'Bearer ' + config['token'], 'Origin': 'https://' + ALIAS,
               'Content-Type': 'application/json', 'Accept': 'application/json, text/event-stream'}
    request = urllib.request.Request('https://' + ALIAS + '/api/beta/codex',
        data=json.dumps({'jsonrpc': '2.0', 'id': 1, 'method': 'tools/call',
                         'params': {'name': 'read_team_task', 'arguments': {}}}).encode(),
        headers=headers, method='POST')
    try:
        with urllib.request.urlopen(request, timeout=12):
            raise RuntimeError('REVOKED_BEARER_ACCEPTED')
    except urllib.error.HTTPError as error:
        if error.code not in (401, 404):
            raise RuntimeError('NEGATIVE_NOT_PROVEN') from None
    return True


def gate_off():
    current = alias_deployment()
    if current == CLOSED:
        return True
    if current != OPEN:
        raise RuntimeError('ALIAS_MOVED_INDEPENDENTLY')
    result = command(['/usr/local/bin/vercel', 'alias', 'set', CLOSED, ALIAS,
                      '--scope', 'digitap', '--non-interactive'], cwd=WORKDIR, timeout=60)
    if result.returncode or alias_deployment() != CLOSED:
        raise RuntimeError('GATE_OFF_UNCONFIRMED')
    return True


def close_once(config):
    outcome = {'vigiaRemoved': False, 'mandateRevoked': False, 'negative': False,
               'gateOff': False, 'errors': []}
    try:
        outcome['vigiaRemoved'] = bootout(config['jobLabel'])
    except Exception:
        outcome['errors'].append('VIGIA_BOOTOUT')
    try:
        outcome['mandateRevoked'] = revoke(config)
        if alias_deployment() == OPEN:
            outcome['negative'] = negative(config)
        else:
            outcome['errors'].append('NEGATIVE_NOT_TESTED_GATE_OFF')
    except Exception:
        outcome['errors'].append('MANDATE_OR_NEGATIVE')
    finally:
        try:
            outcome['gateOff'] = gate_off()
        except Exception:
            outcome['errors'].append('GATE_OFF')
    return outcome


def main():
    if len(sys.argv) != 3 or sys.argv[1] not in ('--preflight', '--watch'):
        raise RuntimeError('CLOSURE_ARGS')
    directory, config, end = load(sys.argv[2])
    if sys.argv[1] == '--preflight':
        if alias_deployment() not in (OPEN, CLOSED):
            raise RuntimeError('ALIAS_SCOPE')
        print('CLOSURE_READY')
        return
    # Start before gate-on. A close-now marker permits early exit after the receipt and curation.
    while time.time() < end and not (directory / 'close-now').exists():
        time.sleep(1)
    result = close_once(config)
    path = directory / 'close-receipt.json'
    fd = os.open(path, os.O_WRONLY | os.O_CREAT | os.O_EXCL, 0o600)
    with os.fdopen(fd, 'w') as output:
        json.dump(result, output, sort_keys=True)
    print('CLOSURE_COMPLETE' if not result['errors'] else 'CLOSURE_INCOMPLETE')
    if result['errors']:
        raise RuntimeError('CLOSURE_INCOMPLETE')


if __name__ == '__main__':
    try:
        main()
    except Exception as error:
        print(error.args[0] if str(error).isupper() else 'CLOSURE_BLOCKED', file=sys.stderr)
        sys.exit(1)
