import {afterEach, beforeEach, expect, it, vi} from 'vitest';
vi.mock('server-only', () => ({}));
import {createInterpretationOperations} from '../../src/lib/proposals/operations.server';
import {FlowError} from '../../src/lib/auth/flow.server';
import type {Transaction} from '../../src/lib/database.server';

// Deliberately test run(), not SQL/locks: real admission/disclosure are covered
// by the explicit scratch DB gate. No database or external transport is used here.
const actor = '11111111-1111-4111-8111-111111111111';
const id = '22222222-2222-4222-8222-222222222222';
const hash = 'a'.repeat(64);
const payload = {text: 'Intenção privada exclusivamente sintética.'};
const result = {
  estado: 'revisao_humana_pendente' as const,
  verificacao: 'nao_verificada' as const,
  dados: {sujeitos: [], projetos: [], atividades: [], capacidades: [], relacoes: [], fontes: [], informacoes_nao_verificadas: []},
};
function fixture() {
  const events: string[] = [];
  const query = vi.fn(async (sql: string) => {
    if (!sql.startsWith('update public.interpretation_operations set status=') || !["status='completed'", "status='uncertain'"].some(part => sql.includes(part))) throw Error('Unexpected SQL in orchestration test');
    events.push(sql.includes("status='completed'") ? 'completed' : 'uncertain');
    return {rows: [], rowCount: 1};
  });
  const transaction: Transaction = fn => fn({query} as never);
  const interpret = vi.fn(async () => { events.push('transport'); return result; });
  const service = createInterpretationOperations({transaction, interpret, policy: () => true});
  const admit = vi.spyOn(service, 'admit').mockImplementation(async () => {events.push('admit'); return payload;});
  const disclose = vi.spyOn(service, 'disclose').mockImplementation(async () => {events.push('disclose');});
  return {events, query, interpret, service, admit, disclose};
}
beforeEach(() => {vi.useFakeTimers();});
afterEach(() => {vi.clearAllTimers(); vi.useRealTimers(); vi.restoreAllMocks();});

it('cancelamento anterior não admite nem entrega corpo ao transporte', async () => {
  const f = fixture(), controller = new AbortController(); controller.abort();
  await expect(f.service.run(actor, id, hash, controller.signal)).rejects.toMatchObject({status: 499});
  expect(f.admit).not.toHaveBeenCalled(); expect(f.interpret).not.toHaveBeenCalled();
  expect(f.disclose).not.toHaveBeenCalled(); expect(f.query).not.toHaveBeenCalled();
});
it.each([403, 409, 503])('admissão negada (%i) não transmite nem divulga', async status => {
  const f = fixture(); f.admit.mockRejectedValue(new FlowError(status, 'Negação sintética'));
  await expect(f.service.run(actor, id, hash)).rejects.toMatchObject({status});
  expect(f.admit).toHaveBeenCalledExactlyOnceWith(actor, id, hash);
  expect(f.interpret).not.toHaveBeenCalled(); expect(f.disclose).not.toHaveBeenCalled();
  expect(f.query).not.toHaveBeenCalled();
});
it('resposta só é entregue depois de nova autorização de divulgação', async () => {
  const f = fixture();
  expect(await f.service.run(actor, id, hash)).toBe(result);
  expect(f.events).toEqual(['admit', 'transport', 'completed', 'disclose']);
  expect(f.interpret).toHaveBeenCalledExactlyOnceWith(payload.text, undefined, expect.any(AbortSignal), expect.any(Function));
  expect(f.disclose).toHaveBeenCalledExactlyOnceWith(actor, id);
  expect(vi.getTimerCount()).toBe(0);
});
it('revogação enquanto o transporte processa permite terminar processamento, mas nega entrega', async () => {
  const f = fixture(); let release!: (value: typeof result) => void;
  f.interpret.mockImplementation(() => new Promise(resolve => {release = resolve;}));
  const pending = f.service.run(actor, id, hash);
  // Wait for the observable handoff, without real sleeps or assuming ordering.
  await vi.waitFor(() => expect(f.interpret).toHaveBeenCalledOnce());
  f.disclose.mockRejectedValue(new FlowError(403, 'Revogada antes da divulgação'));
  const rejection = expect(pending).rejects.toMatchObject({status: 403});
  release(result); await rejection;
  expect(f.disclose).toHaveBeenCalledExactlyOnceWith(actor, id);
  expect(f.query.mock.calls.filter(([sql]) => sql.includes("status='completed'"))).toHaveLength(1);
  expect(f.interpret).toHaveBeenCalledOnce(); expect(vi.getTimerCount()).toBe(0);
});
it.each([{error: Error('Transporte incerto'), status: 503}, {error: {code: 'BUDGET'}, status: 402}])(
  'falha do transporte não reenvia nem divulga (%#)', async ({error, status}) => {
    const f = fixture(); f.interpret.mockRejectedValue(error);
    await expect(f.service.run(actor, id, hash)).rejects.toMatchObject({status});
    expect(f.interpret).toHaveBeenCalledOnce(); expect(f.admit).toHaveBeenCalledOnce();
    expect(f.disclose).not.toHaveBeenCalled();
    expect(f.query).toHaveBeenCalledExactlyOnceWith(expect.stringContaining("status='uncertain'"), [id, actor, null]);
    expect(vi.getTimerCount()).toBe(0);
  },
);
it('cancelamento cooperativo durante processamento não entrega resposta tardia', async () => {
  const f = fixture(), controller = new AbortController();
  f.interpret.mockImplementation(async () => {controller.abort(); return result;});
  await expect(f.service.run(actor, id, hash, controller.signal)).rejects.toMatchObject({status: 499});
  expect(f.interpret).toHaveBeenCalledOnce(); expect(f.disclose).not.toHaveBeenCalled();
  expect(f.query).toHaveBeenCalledExactlyOnceWith(expect.stringContaining("status='uncertain'"), [id, actor, null]);
  expect(vi.getTimerCount()).toBe(0);
});
it('falha ao registrar conclusão impede divulgação e não repete transporte', async () => {
  const f = fixture(); f.query.mockRejectedValueOnce(Error('Persistência indisponível'));
  await expect(f.service.run(actor, id, hash)).rejects.toMatchObject({status: 503});
  expect(f.interpret).toHaveBeenCalledOnce(); expect(f.disclose).not.toHaveBeenCalled();
  expect(f.query.mock.calls.at(-1)?.[0]).toContain("status='uncertain'");
  expect(vi.getTimerCount()).toBe(0);
});

it('aguarda a conclusão da autorização de divulgação antes de resolver a resposta', async () => {
  const f = fixture(); let release!: () => void, delivered = false;
  f.disclose.mockImplementation(() => new Promise<void>(resolve => {release = resolve;}));
  const pending = f.service.run(actor, id, hash).then(value => {delivered = true; return value;});
  await vi.waitFor(() => expect(f.disclose).toHaveBeenCalledOnce());
  expect(delivered).toBe(false);
  release(); expect(await pending).toBe(result); expect(delivered).toBe(true);
  expect(vi.getTimerCount()).toBe(0);
});

// ENG-06 characterization: keep exact error identity, precedence and public copy.
it('preserva FlowError original e seus campos mesmo com código BUDGET', async () => {
  const f = fixture();
  const error = Object.assign(new FlowError(409, 'Mensagem autorizada', {text: 'Confira'}), {code: 'BUDGET'});
  f.interpret.mockRejectedValue(error);
  f.query.mockRejectedValueOnce(Error('Falha ao registrar estado incerto'));
  await expect(f.service.run(actor, id, hash)).rejects.toBe(error);
  expect(f.events).toEqual(['admit']);
  expect(f.query).toHaveBeenCalledExactlyOnceWith(expect.stringContaining("status='uncertain'"), [id, actor, null]);
  expect(f.interpret).toHaveBeenCalledOnce(); expect(f.disclose).not.toHaveBeenCalled();
  expect(vi.getTimerCount()).toBe(0);
});
it.each([
  {error: {code: 'BUDGET'}, status: 402, message: 'Orçamento indisponível. Continue manualmente.'},
  ...[null, undefined, 'BUDGET', 0, {code: 'budget'}, new Error('Detalhe privado')].map(error => ({
    error, status: 503,
    message: 'Interpretação indisponível; a autorização não será reutilizada. Continue manualmente.',
  })),
])('mantém tradução exata de falha desconhecida/orçamento (%#)', async ({error, status, message}) => {
  const f = fixture(); f.interpret.mockRejectedValue(error);
  await expect(f.service.run(actor, id, hash)).rejects.toMatchObject({status, message});
  expect(f.query).toHaveBeenCalledExactlyOnceWith(expect.stringContaining("status='uncertain'"), [id, actor, null]);
  expect(f.interpret).toHaveBeenCalledOnce(); expect(f.disclose).not.toHaveBeenCalled();
  expect(vi.getTimerCount()).toBe(0);
});
