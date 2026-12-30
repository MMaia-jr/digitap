import { describe, expect, it, vi } from 'vitest';

vi.mock('server-only', () => ({}));
vi.mock('../../src/lib/database.server', () => ({ withTransaction: async (fn: (db: unknown) => unknown) => fn({}) }));
const person = vi.hoisted(() => ({ query: vi.fn() }));
vi.mock('../../src/lib/auth/person-access.server', () => ({ queryPersonState: person.query }));
import { caringDecisionService } from '../../src/lib/cuidar-de-nos/decision.server';

const owner = '11111111-1111-4111-8111-111111111111';
const other = '22222222-2222-4222-8222-222222222222';

function fixture() {
  const ideas = new Map<string, { owner: string; version: number; revision?: { estado: string; descricao: string; confirmada_em: string } }>();
  let writes = 0;
  const db = { async query(sql: string, args: unknown[] = []) {
    const id = args[0] as string;
    if (sql.startsWith('insert into public.ideias_privadas')) {
      if (!ideas.has(id)) { ideas.set(id, { owner: args[1] as string, version: 1 }); writes++; }
      return { rows: [] };
    }
    const idea = ideas.get(id);
    if (sql.startsWith('select version')) return { rows: idea && idea.owner === args[1] ? [{ version: idea.version }] : [] };
    if (sql.startsWith('select estado')) return { rows: idea?.revision ? [idea.revision] : [] };
    if (sql.startsWith('update public.ideias_privadas')) {
      if (!idea || idea.owner !== args[1]) return { rows: [] };
      idea.version++; writes++;
      return { rows: [{ version: idea.version }] };
    }
    if (sql.startsWith('insert into public.ideia_decisoes_revisoes')) {
      if (!idea) throw Error('missing idea');
      idea.revision = { estado: args[3] as string, descricao: args[4] as string, confirmada_em: '2026-12-29T12:00:00Z' };
      writes++;
      return { rows: [idea.revision] };
    }
    throw Error('unexpected SQL');
  } };
  const service = caringDecisionService(async operation => operation(db as never));
  return { service, ideas, get writes() { return writes; } };
}

describe('decisão privada de Cuidar de Nós', () => {
  it('preserva após nova leitura, isola identidades e não duplica uma resposta incerta', async () => {
    const state = fixture();
    expect(await state.service.read(owner)).toMatchObject({ version: 0, choice: null });
    const first = await state.service.confirm(owner, 'revisar', 'Preciso de um caminho mais claro.', 0);
    expect(first).toMatchObject({ choice: 'revisar', version: 2 });
    expect(await state.service.read(owner)).toEqual(first);
    expect(await state.service.read(other)).toMatchObject({ choice: null });
    const writes = state.writes;
    expect(await state.service.confirm(owner, 'revisar', 'Preciso de um caminho mais claro.', 0)).toEqual(first);
    expect(state.writes).toBe(writes);
    expect(state.ideas.size).toBe(1);
  });

  it('recusa alteração com versão antiga e preserva a decisão anterior', async () => {
    const state = fixture();
    await state.service.confirm(owner, 'aceitar', '', 0);
    await expect(state.service.confirm(owner, 'encerrar', '', 0)).rejects.toThrow('VERSION_CONFLICT');
    expect(await state.service.read(owner)).toMatchObject({ choice: 'aceitar' });
    expect(state.ideas.size).toBe(1);
  });

  it('não lê nem escreve fora do perímetro da Beta fechada', async () => {
    const previous = process.env.DIGITAP_BETA_PERIMETER;
    process.env.DIGITAP_BETA_PERIMETER = 'closed';
    person.query.mockResolvedValue({ kind: 'blocked' });
    try {
      const state = fixture();
      await expect(state.service.read(owner)).rejects.toThrow('SCOPE_DENIED');
      await expect(state.service.confirm(owner, 'aceitar', '', 0)).rejects.toThrow('SCOPE_DENIED');
      expect(state.writes).toBe(0);
      expect(person.query.mock.calls.map(call => call[2])).toEqual(['ler_privado', 'editar']);
    } finally {
      if (previous === undefined) delete process.env.DIGITAP_BETA_PERIMETER;
      else process.env.DIGITAP_BETA_PERIMETER = previous;
      person.query.mockReset();
    }
  });
});
