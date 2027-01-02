"""Read-only discovery with Hermes' existing custody. Never requests admission."""
import datetime as dt
import importlib.util
import json
import hashlib
import os
import re
from pathlib import Path
import sys

spec = importlib.util.spec_from_file_location('daily', Path(__file__).with_name('coop-daily-http-client.py'))
daily = importlib.util.module_from_spec(spec)
spec.loader.exec_module(daily)
ORIGIN = 'https://beta-homolog.digitap.com.br'


def require(ok, code):
    if not ok:
        raise ValueError(code)


def private_json(path):
    p = Path(path)
    require(p.is_absolute() and not p.is_symlink(), 'PATH_DENIED')
    return json.loads(daily.private(p).read_text())


def inspect(config, client_factory=daily.Client):
    tick = private_json(config['tickConfigPath'])
    dispatch = private_json(config['dailyDispatchPath'])
    if tick.get('executorKind') == 'PNGDaily':
        require(tick['dailyDispatchPath'] == config['dailyDispatchPath'] and
                dispatch['origin'] == tick['clientOrigin'] and
                dispatch.get('operationAuthority') == 'ale-png-v1' and
                dispatch.get('externalInferenceAuthorized') is False and
                tick.get('declaration', {}).get('provider') == 'digitap-png', 'PNG_PROFILE')
        work = Path(tick['workdir'])
        require(work.is_absolute() and work.resolve() == work, 'CUSTODY_PATH')
        ctx = dict(origin=dispatch['origin'], cookies=str(work / 'cookies.txt'),
                   state=str(work / 'state.json'), mandateId=dispatch['mandateId'])
        with daily.session_custody(ctx):
            saved = private_json(ctx['state'])
            require(saved.get('stage') == 'claimed' and
                    saved.get('mandate_id') == dispatch['mandateId'], 'CLAIM_REQUIRED')
            identity = dict(origin=dispatch['origin'], agent=dispatch['agent'],
                            declaration=tick['declaration'], purpose=dispatch['purpose'])
            fingerprint = hashlib.sha256(json.dumps(identity, sort_keys=True, ensure_ascii=False).encode()).hexdigest()
            require(saved.get('fingerprint') == fingerprint, 'SESSION_SCOPE_MISMATCH')
            client = client_factory(ctx)
            require(daily.cookie_digest(client, '__Host-digitap-coop-remember') ==
                    saved.get('remembered_cookie_sha256'), 'CUSTODY_MISMATCH')
            code, body = client.call('/api/beta/codex', {'action': 'pngList'}, True)
            require(code == 200 and isinstance(body.get('result', {}).get('tasks'), list), 'PNG_LIST_DENIED')
            return dict(status='PNG_LIST_VERIFIED', visible=len(body['result']['tasks']))
    require(tick['dailyDispatchPath'] == config['dailyDispatchPath'] and
            dispatch['origin'] == tick['clientOrigin'] == ORIGIN, 'ORIGIN_OR_SCOPE')
    uds = (tick.get('executorKind') == 'LocalUDS'
           or ((tick.get('executor') == 'Hermes' or tick.get('executorKind') == 'Hermes')
               and dispatch.get('operationAuthority') == 'ale-uds-v1'))
    declares_uds = (dispatch.get('operationAuthority') == 'ale-uds-v1' or
                    dispatch.get('inferenceMode') == 'llama-uds')
    require(uds == declares_uds, 'EXECUTOR_DISPATCH_PROFILE_MISMATCH')
    if uds:
        daily.validate_declaration(tick.get('declaration'))
        require(dispatch.get('operationAuthority') == 'ale-uds-v1' and
                dispatch.get('externalInferenceAuthorized') is True and
                tick.get('budgetFile') == config['budgetFile'], 'UDS_PROFILE')
    else:
        require(tick.get('executorKind') == 'Hermes' and tick.get('prepareStdin') is True
                and tick.get('prepareCommand') and tick.get('budgetFile') == config['budgetFile']
                and Path(config['dailyDispatchPath']).name == 'daily-dispatch.json', 'HERMES_PROFILE')
        auth = private_json(tick['hermesAuthorizationFile'])
        require(auth.get('kind') == 'hermes-executor' and auth['version'] == 1 and
                auth['budgetFile'] == config['budgetFile'] and
                auth['dispatchDir'] == str(Path(config['dailyDispatchPath']).parent) and
                all(auth[k] == dispatch[k] for k in ('agent','purpose','projectId','groupId',
                    'activityId','mandateId','participantId','commit')), 'HERMES_SCOPE')
    require(dispatch['agent'] == 'declarado' and dispatch['purpose'] == 'responder'
            and isinstance(dispatch['externalInferenceAuthorized'], bool), 'EXECUTOR_SCOPE')
    require(not (tick.get('revokeFile') and os.path.lexists(tick['revokeFile'])), 'REVOKED')
    now = dt.datetime.now(dt.timezone.utc)
    start, end = [dt.datetime.fromisoformat(dispatch[k].replace('Z', '+00:00'))
                  for k in ('startsAt', 'expiresAt')]
    require(start <= now < end and end - start <= dt.timedelta(days=1), 'MANDATE_EXPIRED_OR_INVALID')
    require(uds or now < dt.datetime.fromisoformat(auth['expiresAt'].replace('Z', '+00:00')) <= end,
            'HERMES_EXPIRED')
    work = Path(tick['workdir'])
    require(work.is_absolute() and work.resolve() == work, 'CUSTODY_PATH')
    ctx = dict(origin=ORIGIN, cookies=str(work / 'cookies.txt'), state=str(work / 'state.json'),
               mandateId=dispatch['mandateId'])
    with daily.session_custody(ctx):
        state = private_json(ctx['state'])
        require(state.get('stage') == 'claimed' and state.get('mandate_id') == ctx['mandateId'],
                'CLAIM_REQUIRED')
        if uds:
            identity = dict(origin=ORIGIN, agent=dispatch['agent'], declaration=tick['declaration'],
                            purpose=dispatch['purpose'])
            fingerprint = hashlib.sha256(json.dumps(identity, sort_keys=True, ensure_ascii=False).encode()).hexdigest()
            require(state.get('version') == 2 and isinstance(state.get('works'), dict)
                    and state.get('fingerprint') == fingerprint and state.get('pending_cookie_sha256'),
                    'SESSION_SCOPE_MISMATCH')
        require(not Path(ctx['cookies']).is_symlink(), 'COOKIE_PATH')
        daily.private(ctx['cookies'])
        client = client_factory(ctx)
        require(daily.cookie_digest(client, '__Host-digitap-coop-remember') ==
                state.get('remembered_cookie_sha256'), 'CUSTODY_MISMATCH')
        if uds:
            executor = tick.get('responseExecutor', 'llama-uds')
            require(isinstance(executor, str) and
                    re.fullmatch(r'llama-uds|response:[a-z0-9][a-z0-9-]{0,47}', executor),
                    'EXECUTOR_SELECTOR')
            payload = {'action': 'aleList', 'commit': dispatch['commit'], 'executor': executor}
        else:
            payload = {'action': 'list'}
        code, body = client.call('/api/beta/codex', payload, True)
        require(code == 200 and isinstance(body, dict), 'DAILY_LIST_DENIED')
        grant = body['result']
        for key in ('agent', 'purpose', 'activityId', 'groupId', 'projectId', 'mandateId'):
            require(grant[key] == dispatch[key], 'GRANT_MISMATCH')
        require(grant['participant']['id'] == dispatch['participantId'] and
                dt.datetime.fromisoformat(grant['expiresAt'].replace('Z', '+00:00')) == end
                and end > dt.datetime.now(dt.timezone.utc), 'GRANT_MISMATCH')
        tasks = grant['tasks']
        require(isinstance(tasks, list), 'INVALID_LIST')
        sources = [task['id'] for task in tasks]
        require(all(daily.UUID.fullmatch(s) for s in sources) and
                len(set(sources)) == len(sources), 'AMBIGUOUS_SOURCES')
        if uds:
            require(grant.get('executor') == executor and
                    all(daily.UUID.fullmatch(task['grantId']) for task in tasks), 'UDS_GRANT')
            return dict(status='UDS_LIST_VERIFIED', visible=len(sources), observedAt=now.isoformat())
        require(auth['requestId'] in sources and
                tick.get('allowedSourceId', auth['requestId']) == auth['requestId'] and
                dispatch.get('expectedSourceId', auth['requestId']) == auth['requestId'], 'SOURCE_MISMATCH')
        # A collaboration list cannot authorize a file edit or a merge.
        return dict(status='HOLD_EXECUTOR_UNQUALIFIED', visible=len(sources),
                    executionEnabled=False, observedAt=now.isoformat())


if __name__ == '__main__':
    os.umask(0o077)
    try:
        config = private_json(sys.argv[1])
        result = inspect(config)
        print(json.dumps(result))
    except Exception as error:
        reason = str(error)
        print(json.dumps(dict(status='BLOCKED', reason=reason if
                              reason.isupper() and reason.replace('_', '').isalpha()
                              else 'CONFIG_OR_TRANSPORT')))
        sys.exit(1)
