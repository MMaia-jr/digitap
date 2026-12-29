import { afterEach, expect, it, vi } from 'vitest';
import type { Sql } from '../../src/lib/database.server';
import { createIdeasService } from '../../src/lib/ideas/service.server';

const { queryPersonState } = vi.hoisted(() => ({ queryPersonState: vi.fn() }));
vi.mock('server-only', () => ({}));
vi.mock('../../src/lib/auth/person-access.server', () => ({ queryPersonState }));

const owner = '11111111-1111-4111-8111-111111111111';
const id = '22222222-2222-4222-8222-222222222222';
const snapshot = { id, title: 'Questão', text: 'Versão revista', version: 2 };

function closedBeta(kind: 'ready' | 'blocked') {
  vi.stubEnv('DIGITAP_BETA_PERIMETER', 'closed');
  queryPersonState.mockResolvedValue({ kind });
  const query = vi.fn().mockResolvedValue({ rows: [snapshot] });
  const db = { query } as Sql;
  return { service: createIdeasService(operation => operation(db)), db, query };
}

afterEach(() => { vi.unstubAllEnvs(); vi.clearAllMocks(); });

it('usa a autoridade de leitura privada da Beta antes de consultar a questão e a versão', async () => {
  const { service, db, query } = closedBeta('ready');
  expect(await service.connectContext(owner, id, 2)).toEqual(snapshot);
  expect(queryPersonState).toHaveBeenCalledWith(db, owner, 'ler_privado');
  expect(query).toHaveBeenCalledExactlyOnceWith(
    expect.stringMatching(/select id, version, title, coalesce\(revised_text, original_text\) as text .*where owner_id=\$1 and id=\$2 and version::bigint=\$3/),
    [owner, id, 2],
  );
});

it('para antes da consulta quando a presença perdeu a leitura privada', async () => {
  const { service, query } = closedBeta('blocked');
  await expect(service.connectContext(owner, id, 2)).rejects.toMatchObject({ status: 403 });
  expect(query).not.toHaveBeenCalled();
});
