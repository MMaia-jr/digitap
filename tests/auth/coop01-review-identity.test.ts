import { expect, it, vi } from 'vitest';
import type { Sql } from '../../src/lib/database.server';
import { createCodexGroupOperation } from '../../src/lib/discussions/codex.server';

vi.mock('server-only', () => ({}));
vi.mock('../../src/lib/database.server', () => ({ withTransaction: vi.fn() }));

const id = '11111111-1111-4111-8111-111111111111';
const token = 'Bearer ' + 'a'.repeat(64);
const row = { id, group_id: id, project_id: id, request_id: id, read: true, expires: new Date(Date.now() + 60_000), agent_name: 'GPT' };
const payload = { action: 'contribute', request: { id, version: 1 }, text: 'Revisão independente.', commit: 'c'.repeat(40) };
function fixture(...results: object[][]) {
  const query = vi.fn();
  for (const rows of results) query.mockResolvedValueOnce({ rows });
  return { query, operation: createCodexGroupOperation(run => run({ query } as Sql), { cooperation: true }) };
}
it('carrega apenas a fonte selecionada sob a identidade canônica verificada pelo banco', async () => {
  const { operation, query } = fixture([row], [{ id, text: 'Resposta a revisar', version: 1 }], []);
  expect(await operation(token, { action: 'read' })).toMatchObject({ agent: 'GPT', request: { id, version: 1 } });
  expect(query.mock.calls[0][0]).toContain("s.mandato_codex_id is not null");
  expect(query.mock.calls[0][0]).toContain("s.autor_nome<>m.agente");
});
it('escreve a autoria vinculada e ignora a equivalência com conta de fornecedor', async () => {
  const { operation, query } = fixture([row], [], [{ id }]);
  expect(await operation(token, payload)).toEqual({ entryId: id, repeated: false });
  expect(query.mock.calls[2][1]).toEqual([id, id, payload.text, payload.commit, 'GPT']);
});
it('nega autor vindo do corpo da operação', async () => {
  const { operation, query } = fixture();
  await expect(operation(token, { ...payload, agent: 'Muse' })).rejects.toMatchObject({ status: 422 });
  expect(query).not.toHaveBeenCalled();
});
