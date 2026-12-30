/** launchd invokes this bounded gate; the existing tick owns discovery and execution. */
import { existsSync, lstatSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { dirname, isAbsolute, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { StateStore } from '../connect-01/ale-001/formation-state.mjs';
import { assertPreparationBudget } from './coop-dd01-tick.mjs';

const need = (ok, code) => { if (!ok) throw Error(code); };
const uuid = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;
function privateJson(path) {
  need(isAbsolute(path), 'SUPERVISOR_PATH');
  const stat = lstatSync(path);
  need(stat.isFile() && !stat.isSymbolicLink() && stat.uid === process.getuid() &&
    !(stat.mode & 0o077) && stat.size <= 16384, 'SUPERVISOR_PRIVATE_FILE');
  return JSON.parse(readFileSync(path, 'utf8'));
}

export function supervisorDecision({ now, daily, budget, state, claimed }) {
  const expiry = Date.parse(daily?.expiresAt);
  if (!Number.isSafeInteger(expiry) || now >= expiry) return 'MANDATE_EXPIRED';
  if (state.paused || state.dailyDispatch?.terminalStatus || state.dailyDispatch?.authorityDenied)
    return 'DORMANT_TERMINAL';
  const source = daily.expectedSourceId;
  if (state.dailyDispatch?.completed?.[source]) return 'DORMANT_COMPLETED';
  if (claimed || state.dailyDispatch?.active) return 'DORMANT_RESERVED';
  if (!budget || budget.exhausted !== false || budget.remaining <= 0)
    return 'DORMANT_NO_BUDGET';
  return 'READY';
}

function record(path, status) {
  const prior = existsSync(path) ? privateJson(path) : null;
  if (prior?.status === status) return;
  const temp = path + '.' + randomUUID() + '.tmp';
  writeFileSync(temp, JSON.stringify({ status, at: new Date().toISOString() }),
    { flag: 'wx', mode: 0o600 });
  renameSync(temp, path);
}

export function supervise(configPath, now = Date.now()) {
  const config = privateJson(configPath);
  need(config.version === 1 && isAbsolute(config.dailyDispatchPath) &&
    isAbsolute(config.tickConfigPath) && isAbsolute(config.budgetFile) &&
    isAbsolute(config.statusFile) && typeof config.label === 'string' &&
    /^br\.digitap\.astra-dd01-[a-z0-9-]+$/.test(config.label), 'SUPERVISOR_SCOPE');
  const daily = privateJson(config.dailyDispatchPath);
  need((uuid.test(daily.expectedSourceId) ||
    (daily.expectedSourceId === undefined &&
      Number.isSafeInteger(Date.parse(daily.consentDecidedAt)))) &&
    dirname(config.dailyDispatchPath) === dirname(config.statusFile), 'SUPERVISOR_SOURCE');
  const dir = dirname(config.dailyDispatchPath);
  const store = new StateStore(join(dir, 'journal'));
  let status;
  const unlock = store.lock('supervisor.lock');
  try {
    const budget = existsSync(config.budgetFile) ? privateJson(config.budgetFile) : null;
    status = supervisorDecision({ now, daily, budget, state: store.read(),
      claimed: daily.expectedSourceId !== undefined &&
        existsSync(join(dir, 'slots', daily.expectedSourceId, 'claimed.json')) });
    if (status === 'READY') {
      try { assertPreparationBudget(privateJson(config.tickConfigPath), daily, now); }
      catch { status = 'DORMANT_NO_BUDGET'; }
    }
    if (status === 'READY') {
      const tick = spawnSync('/usr/local/bin/node', [
        new URL('./coop-dd01-tick.mjs', import.meta.url).pathname,
        '--config', config.tickConfigPath], { timeout: 180000, encoding: 'utf8', maxBuffer: 65536 });
      status = tick.status === 0 ? 'TICK_FINISHED' : 'TICK_UNCERTAIN';
    }
    record(config.statusFile, status);
  } finally { unlock(); }
  if (status === 'MANDATE_EXPIRED') {
    spawnSync('/bin/launchctl', ['bootout', `gui/${process.getuid()}/${config.label}`],
      { timeout: 3000 });
  }
  return status;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try { supervise(process.argv[2]); }
  catch (error) {
    console.error(/^[A-Z0-9_]+$/.test(error.message) ? error.message : 'SUPERVISOR_BLOCKED');
    process.exitCode = 1;
  }
}
