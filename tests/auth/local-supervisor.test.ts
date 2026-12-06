import { beforeEach, afterEach, expect, it, vi } from 'vitest';
const root = '/Users/alexandrechagasleaocryptoboy/projects/digitap-dev';
const state = vi.hoisted(() => ({ canonical: '/Users/alexandrechagasleaocryptoboy/projects/digitap-dev', moduleRoot: '/Users/alexandrechagasleaocryptoboy/projects/digitap-dev', moduleLocation: '', envFile: false, localJson: null as string | null }));
vi.mock('node:child_process', () => ({ execFileSync: vi.fn(() => { if (state.localJson !== null) return state.localJson; throw new Error('LOCAL_STATUS_REACHED'); }), spawn: vi.fn() }));
vi.mock('node:fs', async importOriginal => ({ ...await importOriginal<typeof import('node:fs')>(),
  realpathSync: vi.fn(() => state.canonical), existsSync: vi.fn(() => state.envFile),
}));
// The harness models cwd, realpath and module provenance consistently. It never
// imports the original worktree or grants the isolated checkout runtime access.
vi.mock('node:url',async importOriginal=>{
  const actual=await importOriginal<typeof import('node:url')>();
  return {...actual,fileURLToPath:vi.fn((...args:Parameters<typeof actual.fileURLToPath>)=>{
    const resolved=actual.fileURLToPath(...args);
    return resolved.replace(/\/$/,'')===state.moduleLocation
      ?state.moduleRoot+(resolved.endsWith('/')?'/':''):resolved;
  })};
});
const originalFetch = globalThis.fetch;
beforeEach(async () => {
  vi.resetModules(); state.canonical = root; state.moduleRoot=root; state.envFile = false; state.localJson = null;
  const actualUrl=await vi.importActual<typeof import('node:url')>('node:url');
  state.moduleLocation=actualUrl.fileURLToPath(new URL('../../',import.meta.url)).replace(/\/$/,'');
  vi.spyOn(process, 'cwd').mockReturnValue(root);
  for (const key of ['DIGITAP_G4_03B_GATEWAY_REAL', 'DIGITAP_G4_03B_GATEWAY_MOCK', 'VERCEL', 'VERCEL_ENV', 'VERCEL_PROJECT_ID', 'SUPABASE_DB_URL']) vi.stubEnv(key, '');
  vi.stubEnv('NODE_ENV', 'development'); vi.stubEnv('DIGITAP_E1_GATEWAY_MOCK', '1');
  vi.stubEnv('A_PRACA_ALLOW_FIXTURE_CLEANUP', '1'); vi.stubEnv('AI_GATEWAY_API_KEY', 'e1-synthetic-only');
  vi.stubEnv('A_PRACA_EVIDENCE_DIR', 'operations/evidence/local-human-approved');
  vi.stubEnv('APP_ORIGIN', 'http://127.0.0.1:3215');
  vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', 'http://127.0.0.1:57651');
  vi.stubEnv('NODE_OPTIONS', '--import='+root+'/tests/e2e/helpers/gateway-preload.mjs');
});
afterEach(() => { vi.unstubAllEnvs(); vi.restoreAllMocks(); globalThis.fetch = originalFetch; });
// The sentinel is thrown by the mocked local CLI, before any socket, child or DB.
const supervisor = async () => (await import('../../scripts/e2e-server.mjs')).runE2EServer();
it('admits only the canonical local worktree up to the existing local-status gate', async () => {
  await expect(supervisor()).rejects.toThrow('LOCAL_STATUS_REACHED');
});
it('admits its existing fail-closed HTTP transport without performing a request', async () => {
  await expect(import('../e2e/helpers/gateway-preload.mjs')).resolves.toBeDefined();
  await expect(fetch('https://example.invalid/')).rejects.toThrow('HTTP externo bloqueado');
});
it('rejects an unrelated directory', async () => { vi.spyOn(process, 'cwd').mockReturnValue('/private/tmp/unapproved'); await expect(supervisor()).rejects.toThrow('Diretório não autorizado'); });
it('rejects a canonical-looking symlink to another checkout', async () => { state.canonical='/private/tmp/unapproved'; await expect(supervisor()).rejects.toThrow(); });
it('rejects production', async () => { vi.stubEnv('NODE_ENV','production'); await expect(supervisor()).rejects.toThrow(); });
it('rejects hosted execution', async () => { vi.stubEnv('VERCEL','1'); await expect(supervisor()).rejects.toThrow(); });
it('rejects remote Auth', async () => { vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL','https://example.invalid'); await expect(supervisor()).rejects.toThrow(); });
it('rejects remote origin', async () => { vi.stubEnv('APP_ORIGIN','https://example.invalid'); await expect(supervisor()).rejects.toThrow(); });
it('rejects inherited Node preloads', async () => { vi.stubEnv('NODE_OPTIONS','--import=/private/tmp/unapproved.mjs'); await expect(supervisor()).rejects.toThrow(); });
it('rejects env files rather than letting Next load an unvalidated destination or credential', async () => { state.envFile=true; await expect(supervisor()).rejects.toThrow(); });

it('preserves the existing legacy local supervisor entry', async () => { vi.spyOn(process, 'cwd').mockReturnValue('/Users/alexandrechagasleaocryptoboy/projects/a-praca-v1-5'); await expect(supervisor()).rejects.toThrow('LOCAL_STATUS_REACHED'); });
for (const [name, values] of [
  ['remote database', { DB_URL: 'postgresql://synthetic:synthetic@example.invalid:57652/postgres' }],
  ['other local database', { DB_URL: 'postgresql://synthetic:synthetic@127.0.0.1:57652/another' }],
  ['remote API status', { API_URL: 'https://example.invalid' }],
] as const) it('rejects '+name+' returned by local status', async () => {
  state.localJson=JSON.stringify({ API_URL:'http://127.0.0.1:57651', SECRET_KEY:'sb_secret_synthetic', PUBLISHABLE_KEY:'sb_publishable_synthetic', DB_URL:'postgresql://synthetic:synthetic@127.0.0.1:57652/postgres', ...values });
  await expect(supervisor()).rejects.toThrow();
});
it('preload rejects production independently', async () => { vi.stubEnv('NODE_ENV','production'); await expect(import('../e2e/helpers/gateway-preload.mjs')).rejects.toThrow(); });
it('preload rejects an unrelated root independently', async () => { vi.spyOn(process, 'cwd').mockReturnValue('/private/tmp/unapproved'); await expect(import('../e2e/helpers/gateway-preload.mjs')).rejects.toThrow(); });

it('rejeita origem de módulo fora da raiz autorizada mesmo com cwd canônico',async()=>{
  state.moduleRoot='/private/tmp/unapproved-module';
  await expect(supervisor()).rejects.toThrow('Worktree local ou ambiente não autorizado');
});
it('preload recusa origem de módulo alheia independentemente do supervisor',async()=>{
  state.moduleRoot='/private/tmp/unapproved-module';
  await expect(import('../e2e/helpers/gateway-preload.mjs')).rejects.toThrow('Mock E1 fora da worktree local autorizada');
});
