/** Entry point for the authenticated workflow; the existing dispatcher owns effects. */
import { mkdtempSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { randomUUID } from 'node:crypto';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { createHermesClient } from './coop-daily-port-adapter.mjs';
import { dispatchDailyPng } from './coop46-dispatch-beta.mjs';

const env = process.env;
const source = env.DIGITAP_LOGO_SOURCE;
const origin = env.DIGITAP_PNG_HOSTED_ORIGIN;
if (env.GITHUB_ACTIONS !== 'true' || env.GITHUB_EVENT_NAME !== 'workflow_dispatch' ||
    env.DIGITAP_HOSTED_RUNNER !== '1' || env.GITHUB_REPOSITORY !== 'MMaia-jr/digitap' ||
    env.GITHUB_SHA !== env.DIGITAP_LOGO_APPROVED_SHA ||
    !/^[1-9][0-9]*$/.test(env.GITHUB_RUN_ATTEMPT ?? '') ||
    !/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(source ?? '') ||
    !/^https:\/\/[a-z0-9-]+\.vercel\.app$/.test(origin ?? ''))
  throw Error('PNG_HOSTED_SCOPE');

const root = mkdtempSync(join(realpathSync(tmpdir()), 'digitap-hosted-png-'));
try {
  let custody;
  try { custody = JSON.parse(env.DIGITAP_LOGO_CUSTODY ?? ''); }
  finally { delete env.DIGITAP_LOGO_CUSTODY; }
  const { daily, declaration, cookies, state } = custody;
  if (daily.origin !== origin || daily.commit !== env.GITHUB_SHA || cookies?.length > 16384 ||
      typeof cookies !== 'string' || state?.stage !== 'claimed' || state.mandate_id !== daily.mandateId)
    throw Error('PNG_HOSTED_CUSTODY');
  const put = (path, data) => writeFileSync(join(root, path), data, { mode: 0o600, flag: 'wx' });
  put('cookies.txt', cookies);
  put('state.json', JSON.stringify(state));
  put('daily-dispatch.json', JSON.stringify(daily));
  const client = createHermesClient({ clientOrigin: origin, agent: daily.agent, declaration,
    purpose: daily.purpose, workdir: root });
  const config = { executorKind: 'PNGDaily', hostedPng: true, allowedSourceId: source,
    clientOrigin: origin, declaration, repoDir: realpathSync(process.cwd()),
    dailyDispatchPath: join(root, 'daily-dispatch.json') };
  const recoveryOnly = env.GITHUB_RUN_ATTEMPT !== '1';
  const outcome = await dispatchDailyPng(root, { config, daily, client, attemptId: randomUUID(), recoveryOnly });
  if (outcome.status !== 'RESULT_RECORDED') throw Error('PNG_RESULT_NOT_CONFIRMED');
  console.log('PNG_RESULT_CONFIRMED');
} catch {
  console.error('PNG_HOSTED_ATTEMPT_NEEDS_RECONCILIATION');
  process.exitCode = 1;
} finally {
  // Preserve only server-side reservation and receipts across disposable runners.
  rmSync(root, { recursive: true, force: true });
}
