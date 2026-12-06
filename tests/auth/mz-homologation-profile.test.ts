import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';

const spies = vi.hoisted(() => ({
  browser: vi.fn(),
  pool: vi.fn(),
}));
vi.mock('server-only', () => ({}));
vi.mock('@supabase/ssr', () => ({ createBrowserClient: spies.browser }));
vi.mock('pg', () => ({
  Pool: class {
    constructor(options: unknown) { spies.pool(options); }
    on() {}
    async connect() {
      return { query: async () => ({ rows: [] }), release() {} };
    }
  },
}));

import { appOrigin, localConfig } from '../../src/lib/supabase/config.server';
import { browserClient } from '../../src/lib/supabase/browser';

const key = 'sb_publishable_fixture_0123456789';
const db = 'postgresql://postgres:fixture-password@127.0.0.1:59952/postgres';

beforeEach(() => {
  vi.resetModules();
  vi.clearAllMocks();
  vi.stubEnv('NODE_ENV', 'development');
  vi.stubEnv('APP_ORIGIN', 'http://127.0.0.1:3215');
  vi.stubEnv('DIGITAP_LOCAL_PROFILE', 'megazord');
  vi.stubEnv('NEXT_PUBLIC_DIGITAP_LOCAL_PROFILE', 'megazord');
  vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', 'http://127.0.0.1:59951');
  vi.stubEnv('NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY', key);
  vi.stubEnv('SUPABASE_DB_URL', db);
});
afterEach(() => vi.unstubAllEnvs());

describe('MZ-HOMOLOG-01: explicit local profile', () => {
  it('accepts exact API URL, app origin and browser profile', () => {
    expect(appOrigin()).toBe('http://127.0.0.1:3215');
    expect(localConfig()).toEqual({ url: 'http://127.0.0.1:59951', key });
    browserClient();
    expect(spies.browser).toHaveBeenCalledWith(
      'http://127.0.0.1:59951', key, expect.any(Object),
    );
  });

  it.each([
    'http://127.0.0.1:57651',
    'http://127.0.0.1:56151',
    'http://localhost:59951',
    'http://127.0.0.2:59951',
    'http://127.0.0.1:59952',
    'https://127.0.0.1:59951',
  ])('rejects alternate API target %s', url => {
    vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', url);
    expect(() => localConfig()).toThrow();
    expect(() => browserClient()).toThrow();
    expect(spies.browser).not.toHaveBeenCalled();
  });

  it('rejects the Megazord API endpoint without the explicit matching profiles', () => {
    vi.stubEnv('DIGITAP_LOCAL_PROFILE', undefined);
    vi.stubEnv('NEXT_PUBLIC_DIGITAP_LOCAL_PROFILE', undefined);
    expect(() => localConfig()).toThrow();
    expect(() => browserClient()).toThrow();
  });

  it('rejects profile mismatch between server and browser', () => {
    vi.stubEnv('NEXT_PUBLIC_DIGITAP_LOCAL_PROFILE', undefined);
    expect(localConfig().url).toBe('http://127.0.0.1:59951');
    expect(() => browserClient()).toThrow();
  });

  it('keeps the legacy development API available only in its legacy profile', () => {
    vi.stubEnv('DIGITAP_LOCAL_PROFILE', undefined);
    vi.stubEnv('NEXT_PUBLIC_DIGITAP_LOCAL_PROFILE', undefined);
    vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', 'http://127.0.0.1:57651');
    expect(localConfig().url).toBe('http://127.0.0.1:57651');
    browserClient();
    expect(spies.browser).toHaveBeenCalledOnce();
  });

  it('accepts only the Megazord local PostgreSQL endpoint', async () => {
    const { withTransaction } = await import('../../src/lib/database.server');
    expect(await withTransaction(async () => 'ok')).toBe('ok');
    expect(spies.pool).toHaveBeenCalledWith(expect.objectContaining({
      connectionString: db, max: 4,
    }));
  });

  it.each([
    'postgresql://postgres:fixture-password@127.0.0.1:57652/postgres',
    'postgresql://postgres:fixture-password@127.0.0.1:56152/postgres',
    'postgresql://postgres:fixture-password@localhost:59952/postgres',
    'postgresql://other:fixture-password@127.0.0.1:59952/postgres',
    'postgresql://postgres:fixture-password@127.0.0.1:59952/other',
  ])('rejects alternate PostgreSQL target %s before Pool creation', async url => {
    vi.stubEnv('SUPABASE_DB_URL', url);
    const { withTransaction } = await import('../../src/lib/database.server');
    await expect(withTransaction(async () => 'no')).rejects.toThrow();
    expect(spies.pool).not.toHaveBeenCalled();
  });

  it('rejects the Megazord database when its profile is not selected', async () => {
    vi.stubEnv('DIGITAP_LOCAL_PROFILE', undefined);
    const { withTransaction } = await import('../../src/lib/database.server');
    await expect(withTransaction(async () => 'no')).rejects.toThrow();
    expect(spies.pool).not.toHaveBeenCalled();
  });

  it('requires a separate project ID and disabled third-party Google login', () => {
    const config = readFileSync('supabase/config.toml', 'utf8');
    expect(config).toMatch(/^project_id = "mz-homolog-20261205-01"$/m);
    expect(config).toMatch(/^port = 59951$/m);
    expect(config).toMatch(/^port = 59952$/m);
    expect(config).toMatch(/^shadow_port = 59950$/m);
    expect(config).toMatch(/\[auth.external.google\]\nenabled = false(?:\n|$)/);
    expect(config).not.toContain('SUPABASE_AUTH_EXTERNAL_GOOGLE_CLIENT_SECRET');
  });
});
