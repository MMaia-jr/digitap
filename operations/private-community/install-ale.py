"""Stage or roll back Hermes discovery and guarded preflight on an existing, idle LaunchAgent."""
import argparse
import os
from pathlib import Path
import plistlib
import re
import subprocess
import sys
import tempfile

HERE = Path(__file__).resolve().parent
DOMAIN = 'gui/' + str(os.getuid())


def check(ok, reason):
    if not ok:
        raise SystemExit('BLOCKED ' + reason)


def launch(*args):
    return subprocess.run(['/bin/launchctl', *args], capture_output=True, timeout=20)


def write(path, data):
    fd, name = tempfile.mkstemp(dir=path.parent)
    try:
        with os.fdopen(fd, 'wb') as f:
            f.write(data)
            f.flush()
            os.fsync(f.fileno())
        os.replace(name, path)
    finally:
        if os.path.exists(name):
            os.unlink(name)


def replace(path, old, new, label, command=launch):
    target = DOMAIN + '/' + label
    current = command('print', target)
    check(current.returncode == 0 and b'state = running' not in current.stdout
          and not re.search(rb'(?m)^\s*pid = [1-9]', current.stdout), 'JOB_BUSY_OR_UNLOADED')
    check(path.read_bytes() == old, 'PLIST_CHANGED')
    check(command('bootout', DOMAIN, str(path)).returncode == 0, 'BOOTOUT_FAILED')
    try:
        write(path, new)
        if command('bootstrap', DOMAIN, str(path)).returncode:
            raise RuntimeError()
    except BaseException:
        write(path, old)
        check(command('bootstrap', DOMAIN, str(path)).returncode == 0, 'RESTORE_LOAD_FAILED')
        raise SystemExit('BLOCKED ORIGINAL_RELOADED')


def main():
    parser = argparse.ArgumentParser(description='ALE + Hermes | descoberta e preflight sem execução. Use check antes de install. Para desfazer, use restore com o mesmo plist. Requer perfil Hermes privado já autorizado e checkout estável no Mac.')
    parser.add_argument('mode', choices=['check', 'install', 'restore'])
    parser.add_argument('plist', type=Path)
    parser.add_argument('--uds-config', type=Path, help='Perfil privado LocalUDS aprovado. Não converte a credencial do Hermes.')
    parser.add_argument('--png-config', type=Path, help='Perfil privado PNGDaily no HTTPS local.')
    args = parser.parse_args()
    check(not (args.uds_config and args.png_config), 'PROFILE_AMBIGUOUS')
    execution = args.uds_config or args.png_config
    mode = 'png' if args.png_config else 'uds' if args.uds_config else 'observe'
    check(sys.platform == 'darwin' and os.getuid() != 0, 'USER_MAC_REQUIRED')
    path = args.plist.absolute()
    check(path.parent == Path.home() / 'Library/LaunchAgents' and not path.is_symlink()
          and path.is_file() and path.owner() == Path.home().owner()
          and not path.stat().st_mode & 0o022, 'PLIST_SCOPE')
    old = path.read_bytes()
    job = plistlib.loads(old)
    label = job['Label']
    check(re.fullmatch(r'br\.digitap\.astra-dd01-[a-z0-9-]+', label), 'JOB_LABEL')
    backup = path.with_suffix('.ale-backup')
    argv = job['ProgramArguments']
    if args.mode == 'restore':
        check(len(argv) == 3 and argv[1] == str(HERE / 'coop-dd01-supervisor.mjs')
              and any(job.get('EnvironmentVariables', {}).get(k) == '1' for k in ('DIGITAP_HERMES_DISCOVERY','DIGITAP_ALE_UDS','DIGITAP_ALE_PNG')), 'NOT_INSTALLED')
        check(not backup.is_symlink() and backup.is_file() and backup.stat().st_uid == os.getuid()
              and not backup.stat().st_mode & 0o077, 'BACKUP_SCOPE')
        original = backup.read_bytes()
        check(plistlib.loads(original)['Label'] == label, 'BACKUP_LABEL')
        replace(path, old, original, label)
        backup.unlink()
        print('ORIGINAL_RELOADED')
        return
    check(len(argv) == 3 and Path(argv[1]).name == 'coop-dd01-supervisor.mjs'
          and not job.get('Program') and job.get('StartInterval') == 300
          and not job.get('KeepAlive') and not job.get('RunAtLoad'), 'UNSUPPORTED_JOB')
    config = execution or Path(argv[2])
    import json
    check(config.is_file(), 'PRIVATE_PROFILE_MISSING')
    check(config.is_absolute() and not config.is_symlink() and config.stat().st_uid == os.getuid()
          and not config.stat().st_mode & 0o077, 'CONFIG_SCOPE')
    if execution:
        previous = Path(argv[2])
        check(previous.is_absolute() and not previous.is_symlink() and previous.stat().st_uid == os.getuid()
              and not previous.stat().st_mode & 0o077 and json.loads(previous.read_text()).get('executorQualified') is False,
              'PRIOR_EXECUTOR_ACTIVE')
    meta = json.loads(config.read_text())
    check(meta['label'] == label and meta.get('executorQualified') is bool(execution) and meta.get('discoveryQualified') is True, 'ACTIVE_OR_FOREIGN_JOB')
    check(argv[0] == '/usr/local/bin/node', 'NODE_PATH')
    validation = r'''
      import { readFileSync } from 'node:fs';
      await import(process.argv[1]);
      const { authorizedSource } = await import(new URL('./hermes-discovery.mjs', process.argv[1]));
      const read = path => JSON.parse(readFileSync(path, 'utf8'));
      const meta = read(process.argv[2]), tick = read(meta.tickConfigPath);
      if (process.argv[3] === 'uds') {
        const {validateProfile} = await import(new URL('./ale-uds.mjs',process.argv[1]));
        const {assertPreparationBudget} = await import(new URL('./coop-dd01-tick.mjs',process.argv[1]));
        const daily = read(meta.dailyDispatchPath);
        if (tick.dailyDispatchPath !== meta.dailyDispatchPath || tick.budgetFile !== meta.budgetFile) process.exit(1);
        validateProfile(tick,daily);
        assertPreparationBudget(tick,daily);
      } else if (process.argv[3] === 'png') {
        const daily = read(meta.dailyDispatchPath);
        if (tick.executorKind !== 'PNGDaily' || daily.operationAuthority !== 'ale-png-v1' ||
            tick.dailyDispatchPath !== meta.dailyDispatchPath || tick.clientOrigin !== daily.origin ||
            !/^https:\/\/127\.0\.0\.1:[0-9]+$/.test(daily.origin) ||
            tick.declaration?.provider !== 'digitap-png' || daily.externalInferenceAuthorized !== false ||
            daily.agent !== 'declarado' || daily.purpose !== 'responder' ||
            daily.model || daily.inferenceMode || daily.expectedSourceId || tick.allowedSourceId ||
            !(Date.parse(daily.expiresAt) > Date.now())) process.exit(1);
      } else {
        if (tick.executorKind !== 'Hermes') process.exit(1);
        authorizedSource(tick, read(meta.dailyDispatchPath), read(tick.hermesAuthorizationFile));
      }
    '''
    probe = subprocess.run([argv[0], '--input-type=module', '-e',
                            validation, (HERE / 'coop-dd01-supervisor.mjs').as_uri(), str(config), mode],
                           cwd=job.get('WorkingDirectory','/'), capture_output=True, timeout=20)
    check(probe.returncode == 0, 'SUPERVISOR_OR_GRANT_INVALID')
    command = [sys.executable, '-I', str(HERE / 'ale-daily.py'), str(config)]
    check(subprocess.run(command, timeout=30).returncode == 0, 'PREFLIGHT')
    if args.mode == 'check':
        return
    check(not any(k in job.get('EnvironmentVariables', {}) for k in
                  ('DIGITAP_ALE_UDS','DIGITAP_HERMES_DISCOVERY','DIGITAP_ALE_PNG')), 'ALREADY_INSTALLED')
    check(not os.path.lexists(backup), 'BACKUP_EXISTS')
    with backup.open('xb') as f:
        os.fchmod(f.fileno(), 0o600)
        f.write(old)
        f.flush()
        os.fsync(f.fileno())
    job['ProgramArguments'] = [argv[0], str(HERE / 'coop-dd01-supervisor.mjs'), str(config)]
    job.setdefault('EnvironmentVariables', {})[{'uds':'DIGITAP_ALE_UDS','png':'DIGITAP_ALE_PNG','observe':'DIGITAP_HERMES_DISCOVERY'}[mode]] = '1'
    try:
        replace(path, old, plistlib.dumps(job), label)
    except SystemExit as error:
        if str(error) in ('BLOCKED JOB_BUSY_OR_UNLOADED', 'BLOCKED ORIGINAL_RELOADED'):
            backup.unlink()
        raise
    print('PNG_LOADED_WAITING_FOR_NATURAL_TICK' if args.png_config else 'UDS_LOADED_WAITING_FOR_NATURAL_TICK' if args.uds_config else 'HERMES_DISCOVERY_ONLY Executor remains unqualified.')


if __name__ == '__main__':
    os.umask(0o077)
    try:
        main()
    except (OSError, ValueError, KeyError, TypeError, subprocess.TimeoutExpired, plistlib.InvalidFileException):
        sys.exit('BLOCKED CHECK_PRIVATE_PROFILE_AND_JOB')
