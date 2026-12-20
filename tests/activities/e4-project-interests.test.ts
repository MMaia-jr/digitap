import {beforeEach, expect, it, vi} from 'vitest';
vi.mock('server-only', () => ({}));
const deps = vi.hoisted(() => ({owned: vi.fn(), query: vi.fn()}));
vi.mock('../../src/lib/queries/profiles.server', () => ({ownedProfile: deps.owned}));
import {createE4Service} from '../../src/lib/capabilities/service.server';
import type {Transaction} from '../../src/lib/database.server';

const project = '10000000-0000-4000-8000-000000000001';
const other = '10000000-0000-4000-8000-000000000002';
const owner = '20000000-0000-4000-8000-000000000001';
const user = {id: '30000000-0000-4000-8000-000000000001', email_confirmed_at: 'synthetic'};
const interests = [
  {id: 'interest-b', sujeito_id: 'person-b', nome_publico: 'Bento sintético', tipo: 'pessoa_fisica', status: 'ativo', versao: 2, necessidade_id: 'need-b', projeto_id: project, necessidade_descricao: 'Apoio na comunicação'},
  {id: 'interest-a', sujeito_id: 'person-a', nome_publico: 'Ana sintética', tipo: 'pessoa_fisica', status: 'ativo', versao: 1, necessidade_id: 'need-a', projeto_id: project, necessidade_descricao: 'Organizar materiais'},
];
const transaction: Transaction = operation => operation({query: deps.query} as never);
const service = () => createE4Service({transaction, verifyUser: async () => user});
beforeEach(() => {
  vi.resetAllMocks();
  deps.owned.mockResolvedValue({id: owner, conta_id: 'owner-account'});
  deps.query.mockImplementation(async (sql: string, values: unknown[]) => {
    if (sql.includes('from public.projetos where id=$1')) return {rows: [{id: values[0], sujeito_id: owner, titulo: 'Projeto sintético'}]};
    if (sql.includes('from public.interesses_necessidade i')) return {rows: interests};
    throw Error('Unexpected query');
  });
});

it('COOP-01 mantém as duas associações pessoa/necessidade/projeto/manifestação na consulta restrita', async () => {
  const rows = await service().projectInterests(project);
  expect(rows).toEqual(interests);
  expect(rows.map(row => [row.id, row.sujeito_id, row.necessidade_id, row.projeto_id, row.necessidade_descricao])).toEqual([
    ['interest-b', 'person-b', 'need-b', project, 'Apoio na comunicação'],
    ['interest-a', 'person-a', 'need-a', project, 'Organizar materiais'],
  ]);
  const [sql, values] = deps.query.mock.calls.find(([sql]) => sql.includes('from public.interesses_necessidade i'))!;
  // The mock does not execute SQL: check the projection and relationship contract explicitly.
  for (const field of ['i.necessidade_id', 'n.projeto_id', 'n.descricao as necessidade_descricao']) expect(sql).toContain(field);
  expect(sql).toContain('n.id=i.necessidade_id');
  expect(sql).toContain('s.id=i.sujeito_id');
  expect(sql).toContain("where n.projeto_id=$1 and i.status='ativo'");
  expect(values).toEqual([project]);
  expect(sql).not.toMatch(/select\s+\*|[ins]\.\*|origem_|email|conta_id/i);
  expect(deps.owned).toHaveBeenCalledWith(expect.anything(), user.id, owner);
});

it('COOP-01 não consulta manifestações sem titularidade de gestão, inclusive de outro projeto', async () => {
  deps.owned.mockResolvedValue(null);
  await expect(service().projectInterests(other)).rejects.toMatchObject({status: 403});
  expect(deps.query.mock.calls.some(([sql]) => sql.includes('interesses_necessidade'))).toBe(false);
});

it('COOP-01 parametriza o projeto solicitado sem misturar consultas', async () => {
  deps.query.mockImplementation(async (sql: string, values: unknown[]) => {
    if (sql.includes('from public.projetos where id=$1')) return {rows: [{id: values[0], sujeito_id: owner}]};
    return {rows: values[0] === project ? interests : []};
  });
  expect(await service().projectInterests(project)).toEqual(interests);
  expect(await service().projectInterests(other)).toEqual([]);
  const calls = deps.query.mock.calls.filter(([sql]) => sql.includes('interesses_necessidade'));
  expect(calls.map(([, values]) => values)).toEqual([[project], [other]]);
  for (const [sql] of calls) expect(sql).toContain("i.status='ativo'");
});

it('COOP-01 não inicia consulta para pessoa sem sessão confirmada', async () => {
  await expect(createE4Service({transaction, verifyUser: async () => null}).projectInterests(project)).rejects.toMatchObject({status: 401});
  expect(deps.query).not.toHaveBeenCalled();
});
