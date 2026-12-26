import { afterEach, expect, it, vi } from 'vitest';
import type { Sql } from '../../src/lib/database.server';
import { admitCooperation, bindCodexAfterMuse, cooperationWindow, isAuthorizedMuseFirst } from '../../src/lib/discussions/coop-admission.server';
import { createCodexGroupOperation } from '../../src/lib/discussions/codex.server';

vi.mock('server-only', () => ({}));
vi.mock('../../src/lib/database.server', () => ({ withTransaction: vi.fn() }));
afterEach(() => vi.unstubAllEnvs());

const ids = Array.from({ length: 13 }, (_, n) => `${String(n + 1).padStart(8, '0')}-1111-4111-8111-111111111111`);
const [owner, project, group, codexBinding, museBinding, operation, codexMandate, codexEntry,
  museMandate, museEntry, otherOperation, otherCodex, otherMuse] = ids;
const source = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const expiry = () => new Date(Date.now() + 30 * 60_000).toISOString();
function reserved() {
  return {
    ownerId: owner, projectId: project, groupId: group, codexBindingId: codexBinding,
    museBindingId: museBinding, startsAt: new Date(Date.now() - 1000).toISOString(), expiresAt: expiry(),
    museFirst: true,
    slots: [
      { requestOperationId: operation, codexMandateId: codexMandate, codexDigest: 'a'.repeat(64),
        codexContributionId: codexEntry, museMandateId: museMandate, museDigest: 'b'.repeat(64),
        museContributionId: museEntry },
      { requestOperationId: otherOperation, codexMandateId: otherCodex, codexDigest: 'c'.repeat(64),
        codexContributionId: 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee', museMandateId: otherMuse,
        museDigest: 'd'.repeat(64), museContributionId: 'ffffffff-ffff-4fff-8fff-ffffffffffff' },
    ],
  };
}
function window() {
  vi.stubEnv('NODE_ENV', 'development');
  for (const flag of ['DIGITAP_AGENT_COOP_PILOT','DIGITAP_CODEX_GROUP_PILOT',
    'DIGITAP_PRIVATE_COMMUNITY','DIGITAP_BETA_PROJECT_DISCUSSION']) vi.stubEnv(flag, 'enabled');
  vi.stubEnv('DIGITAP_BETA_PERIMETER', 'closed');
  vi.stubEnv('DIGITAP_ACCESS_MODE', 'invite-only');
  vi.stubEnv('DIGITAP_COOP_ADMISSION_WINDOW', JSON.stringify(reserved()));
  const value = cooperationWindow();
  if (!value) throw Error('WINDOW_UNAVAILABLE');
  return value;
}

it('admite Muse primeiro somente na fonte confirmada pelo titular', async () => {
  const win = window();
  const query = vi.fn().mockResolvedValueOnce({ rows: [] }).mockResolvedValueOnce({ rows: [] })
    .mockResolvedValueOnce({ rows: [{revogado_em:null}] }).mockResolvedValueOnce({ rowCount: 1 });
  await admitCooperation({ query } as unknown as Sql, win, source, operation, []);
  expect(query.mock.calls[3][0]).toContain("'Muse/TxAI','solicitar'");
  expect(query.mock.calls[3][0]).toContain('g.titular_id=c.autor_sujeito_id');
  expect(query.mock.calls[3][0]).toContain('c.pedido_id=$10');
  const rejected = vi.fn().mockResolvedValueOnce({ rows: [] }).mockResolvedValueOnce({ rows: [] });
  await expect(admitCooperation({ query: rejected } as unknown as Sql, win, source, source, []))
    .rejects.toMatchObject({ status: 422 });
  expect(rejected).toHaveBeenCalledTimes(2);
});

it('rejeita janela de admissão cujo titular diverge do titular pinado da Beta', () => {
  window();
  vi.stubEnv('DIGITAP_BETA_OWNER_ID', otherOperation);
  expect(() => cooperationWindow()).toThrow('ADMISSION_OWNER_MISMATCH');
});

it('seleciona o slot pela operação fonte e conserva o outro slot em pedidos sucessivos', async () => {
  const win=window();
  const query=vi.fn().mockResolvedValueOnce({rows:[]})
    .mockResolvedValueOnce({rows:[{id:museMandate,solicitacao_id:source,pedido_id:operation}]})
    .mockResolvedValueOnce({rows:[{revogado_em:null}]})
    .mockResolvedValueOnce({rowCount:1});
  await admitCooperation({query} as unknown as Sql,win,'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',otherOperation,[]);
  expect(query.mock.calls[3][1][0]).toBe(otherMuse);
  expect(query.mock.calls[3][1][9]).toBe(otherOperation);
});

it('exige autorização exata e vigente para readmitir vínculo Muse revogado', async () => {
  const win=window();
  const revoked=()=>new Date(Date.now()-60_000);
  const denied=vi.fn().mockResolvedValueOnce({rows:[]}).mockResolvedValueOnce({rows:[]})
    .mockResolvedValueOnce({rows:[{revogado_em:revoked()}]});
  await expect(admitCooperation({query:denied} as unknown as Sql,win,source,operation,[]))
    .rejects.toMatchObject({status:422});
  expect(denied).toHaveBeenCalledTimes(3);
  const review={codexMandateId:codexMandate,codexContributionId:codexEntry,groupId:group,requestOperationId:operation,
    museBindingId:museBinding,museMandateId:museMandate,credentialDigest:'b'.repeat(64),
    expiresAt:new Date(Date.now()+15_000).toISOString(),museRegrant:true as const};
  const admitted=vi.fn().mockResolvedValueOnce({rows:[]}).mockResolvedValueOnce({rows:[]})
    .mockResolvedValueOnce({rows:[{revogado_em:revoked()}]}).mockResolvedValueOnce({rowCount:1});
  await admitCooperation({query:admitted} as unknown as Sql,win,source,operation,[review]);
  expect(admitted.mock.calls[3][0]).toContain('v.revogado_em is null or $11::boolean');
  expect(admitted.mock.calls[3][1][10]).toBe(true);
  expect(Date.parse(String(admitted.mock.calls[3][1][2]))).toBeLessThanOrEqual(Date.parse(review.expiresAt));
});

it('autoriza a rota Muse-first somente para o mandato e a chave de operação correspondentes',()=>{
  const win=window();
  expect(isAuthorizedMuseFirst(win,museMandate,operation)).toBe(true);
  expect(isAuthorizedMuseFirst(win,museMandate,otherOperation)).toBe(false);
  expect(isAuthorizedMuseFirst(win,museMandate,null)).toBe(false);
});

it('reconfere a vigência no próprio INSERT, após a leitura e antes de persistir',async()=>{
  vi.stubEnv('NODE_ENV','development');
  const mandate={id:museMandate,group_id:group,project_id:project,request_id:source,request_operation_id:operation,
    read:true,expires:new Date(Date.now()+60_000),agent_name:'Muse/TxAI' as const};
  const query=vi.fn().mockResolvedValueOnce({rows:[mandate]}).mockResolvedValueOnce({rows:[]})
    .mockResolvedValueOnce({rows:[]});
  const run=createCodexGroupOperation(work=>work({query} as unknown as Sql),
    {cooperation:true,requireClientBinding:true});
  await expect(run('Bearer '+'a'.repeat(64),{action:'contribute',request:{id:source,version:1},
    text:'contribuição focal',commit:'c'.repeat(40)})).rejects.toMatchObject({status:404});
  expect(query.mock.calls[2][0]).toContain('current.expira_em>clock_timestamp()');
  expect(query.mock.calls[2][0]).toContain('current.revogado_em is null');
});

it('admite Codex somente após a contribuição Muse reservada', async () => {
  const win = window();
  const query = vi.fn().mockResolvedValue({ rowCount: 1 });
  await bindCodexAfterMuse({ query } as unknown as Sql, win, win.slots[0], museEntry);
  expect(query.mock.calls[0][0]).toContain("c.autor_nome='Muse/TxAI'");
  expect(query.mock.calls[0][0]).toContain("m.finalidade='solicitar'");
  expect(query.mock.calls[0][0]).toContain('m.revogado_em is null');
  await expect(bindCodexAfterMuse({ query } as unknown as Sql, win, win.slots[0], source))
    .rejects.toMatchObject({ status: 422 });
  expect(query).toHaveBeenCalledTimes(1);
});

it('vincula a contribuição Muse e a emissão Codex na mesma transação', async () => {
  window();
  const mandate = { id: museMandate, group_id: group, project_id: project, request_id: source,
    request_operation_id: operation, read: true, expires: new Date(Date.now() + 60_000), agent_name: 'Muse/TxAI' };
  const query = vi.fn().mockResolvedValueOnce({ rows: [mandate] }).mockResolvedValueOnce({ rows: [] })
    .mockResolvedValueOnce({ rows: [{ id: museEntry }] }).mockResolvedValueOnce({ rowCount: 1 });
  const run = createCodexGroupOperation(work => work({ query } as unknown as Sql),
    { cooperation: true, requireClientBinding: true });
  expect(await run('Bearer ' + 'a'.repeat(64), { action: 'contribute', request: { id: source, version: 1 },
    text: 'Solicito ao Codex uma alteração verificável.', commit: 'c'.repeat(40) }))
    .toEqual({ entryId: museEntry, repeated: false });
  expect(query.mock.calls[2][1]).toContain(museEntry);
  expect(query.mock.calls[3][0]).toContain("'Codex','responder'");
});

it('recupera apenas o par Muse/Codex da fonte confirmada', async () => {
  window();
  const mandate = { id: museMandate, group_id: group, project_id: project, request_id: source,
    request_operation_id: operation, read: true, expires: new Date(Date.now() + 60_000), agent_name: 'Muse/TxAI' };
  const entries = [{ id: museEntry, author: 'Muse/TxAI' }, { id: codexEntry, author: 'Codex' }];
  const query = vi.fn().mockResolvedValueOnce({ rows: [mandate] }).mockResolvedValueOnce({ rows: entries });
  const run = createCodexGroupOperation(work => work({ query } as unknown as Sql),
    { cooperation: true, requireClientBinding: true });
  expect(await run('Bearer ' + 'a'.repeat(64), { action: 'recover' })).toEqual({ agent: 'Muse/TxAI', entries });
  expect(query.mock.calls[1][1]).toEqual([group, museMandate, codexMandate, museEntry,
    operation, owner, codexEntry]);
  expect(query.mock.calls[1][0]).toContain('source.autor_sujeito_id=$6');
});
