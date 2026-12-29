import { afterEach, expect, it, vi } from 'vitest';
import { codexPilotEnabled, cooperationMcpEnabled } from '../../src/lib/discussions/codex-config';

vi.mock('server-only', () => ({}));
afterEach(() => vi.unstubAllEnvs());

const owner = '123e4567-e89b-42d3-a456-426614174000';

function closedBetaProduction() {
  vi.stubEnv('NODE_ENV', 'production');
  vi.stubEnv('VERCEL', '1');
  vi.stubEnv('VERCEL_ENV', 'production');
  vi.stubEnv('VERCEL_PROJECT_ID', 'prj_4VYoWBzr1DrF52gD67qTxzL1Lcma');
  vi.stubEnv('APP_ORIGIN', 'https://beta-homolog.digitap.com.br');
  vi.stubEnv('DIGITAP_BETA_PERIMETER', 'closed');
  vi.stubEnv('DIGITAP_ACCESS_MODE', 'invite-only');
  vi.stubEnv('DIGITAP_BETA_ADMISSIONS', 'database');
  vi.stubEnv('DIGITAP_BETA_OWNER_ID', owner);
  vi.stubEnv('DIGITAP_PRIVATE_COMMUNITY', 'enabled');
  vi.stubEnv('DIGITAP_BETA_PROJECT_DISCUSSION', 'enabled');
  vi.stubEnv('DIGITAP_CODEX_GROUP_PILOT', 'enabled');
  vi.stubEnv('DIGITAP_AGENT_COOP_PILOT', 'enabled');
}

it('opens the cooperation route only for the exact closed Beta Production deployment', () => {
  closedBetaProduction();
  expect(codexPilotEnabled()).toBe(false);
  expect(cooperationMcpEnabled()).toBe(true);
});

it.each([
  ['shared Preview access', 'VERCEL_ENV', 'preview'],
  ['another Vercel project', 'VERCEL_PROJECT_ID', 'prj_other'],
  ['another host', 'APP_ORIGIN', 'https://digitap.com.br'],
  ['public perimeter', 'DIGITAP_BETA_PERIMETER', 'open'],
  ['missing owner identity', 'DIGITAP_BETA_OWNER_ID', ''],
  ['missing existing group pilot', 'DIGITAP_CODEX_GROUP_PILOT', 'disabled'],
  ['disabled agent pilot', 'DIGITAP_AGENT_COOP_PILOT', 'disabled'],
] as const)('fails closed for %s', (_case, key, value) => {
  closedBetaProduction();
  vi.stubEnv(key, value);
  expect(cooperationMcpEnabled()).toBe(false);
});
