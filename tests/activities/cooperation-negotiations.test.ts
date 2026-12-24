import {beforeEach, expect, it, vi} from 'vitest';
vi.mock('server-only', () => ({}));
vi.mock('../../src/lib/database.server', () => ({withTransaction: vi.fn()}));
const deps = vi.hoisted(() => ({owned: vi.fn()}));
vi.mock('../../src/lib/queries/profiles.server', () => ({ownedProfile: deps.owned, profileUser: vi.fn()}));
vi.mock('../../src/lib/queries/public.server', () => ({createPublicQueries: () => ({get: async (id: string) => ({id, titulo: 'Publicação sintética', versao: 1, estado_programacao: 'programada'})})}));
import {createCooperationService} from '../../src/lib/cooperation/service.server';
import {advance, view, type CooperationEvent} from '../../src/lib/cooperation/domain';
import {negotiationEvents, appendNegotiationEvent, type Negotiation} from '../../src/lib/cooperation/negotiations.server';
import type {Sql, Transaction} from '../../src/lib/database.server';

const id = (n: number) => `d1160000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const a = id(1), project = id(2), requester = id(3), provider = id(4), account = id(5), user = id(6);
const now = new Date('2026-12-06T12:00:00Z');
const offer = {kind: 'proposta', expected: 0, text: 'Condições sintéticas.', modality: 'voluntaria', expires: '2099-12-31'} as const;
beforeEach(() => {
 vi.resetAllMocks();
 deps.owned.mockImplementation(async (_sql, _auth, sid) => ({id: sid, conta_id: sid === provider ? account : id(7), tipo: 'pessoa_fisica', organizacao_legada_id: null}));
});
function setup() {
 const negotiations = new Map<string, Negotiation>();
 const events: (CooperationEvent & {requestId: string})[] = [];
 let caller = provider, revoked = false, locator = 100;
 const query = vi.fn(async (sql: string, values: unknown[] = []) => {
  if (sql.includes('pg_advisory') || sql.includes('clock_timestamp')) return {rows: [{now}]};
  if (sql.includes('from public.vinculos_publicadores')) return {rows: revoked ? [] : [{id: caller}]};
  if (sql.includes('from public.necessidades_projeto n')) return {rows: revoked ? [] : [{
   activity_id: a, activity_project: project, activity_subject: requester, activity_state: 'publicada', activity_schedule: 'programada', published_version: 1,
   coordination_state: null, coordination_version: null, need_id: values[1], need_project: project, need_state: 'aberta', need_visibility: 'visivel', need_description: 'Necessidade '+values[1], need_version: 1,
   project_id: project, requester_id: requester, requester_name: 'Solicitante', requester_state: 'ativo', requester_type: 'pessoa_fisica', requester_organization: null,
   provider_id: provider, provider_name: 'Interessado', provider_state: 'ativo', provider_type: 'pessoa_fisica', interest_id: values[2], interest_need: values[1], interest_subject: provider, interest_state: 'ativo', interest_version: 1, interest_owner: user,
   collaboration_id: id(8), collaboration_project: project, collaboration_subject: provider, collaboration_state: 'ativo', collaboration_role: 'colaborador',
  }]};
  if (sql.startsWith('insert into public.cooperation_negotiations')) {
   const [nid, activity_id, need_id, purchase_id, requester_id, provider_id, interest_id, legacy, started_by_account_id, start_request_id] = values;
   const row = {id: nid, activity_id, need_id, purchase_id, requester_id, provider_id, interest_id, legacy, started_by_account_id, start_request_id} as Negotiation;
   negotiations.set(row.id, row);return {rows: [row]};
  }
  if (sql.includes('from public.cooperation_negotiations')) {
   const rows = [...negotiations.values()].filter(n => sql.includes('where id=$1') ? n.id === values[0] : sql.includes('start_request_id=$2') ? n.started_by_account_id === values[0] && n.start_request_id === values[1] : n.activity_id === values[0] && n.need_id === values[1] && n.provider_id === values[2] && n.legacy);
   return {rows};
  }
  if (sql.includes('from public.cooperation_events')) return {rows: events.filter(e => e.negotiationId === values[0])};
  if (sql.startsWith('insert into public.cooperation_events')) {
   const [nid, activity_id, need_id, purchase_id, requester_id, provider_id, subject, actorAccount, sequence, requestId, kind, version, payload, created] = values;
   const n = negotiations.get(String(nid))!;
   expect([activity_id, need_id, purchase_id, requester_id, provider_id]).toEqual([n.activity_id, n.need_id, n.purchase_id, n.requester_id, n.provider_id]);
   const event = {negotiationId: nid, legacySequence: ++locator, sequence, requestId, kind, version, payload: JSON.parse(String(payload)), created, subject, account: actorAccount} as CooperationEvent & {requestId: string};
   events.push(event);return {rows: [{sequence: event.legacySequence}]};
  }
  if (sql.includes('from public.registros_autorais')) return {rows: []};
  if (sql.includes('from public.sujeitos_publicadores')) return {rows: [{id: requester, nome_publico: 'Solicitante'}, {id: provider, nome_publico: 'Interessado'}]};
  throw Error('Unexpected synthetic SQL: '+sql);
 });
 const transaction: Transaction = operation => operation({query} as unknown as Sql);
 const service = createCooperationService({transaction, actor: async () => ({id: user, email_confirmed_at: 'synthetic'})});
 const selection = (need = id(10), interest = id(11)) => ({activityId: a, needId: need, interestId: interest, providerId: provider, subjectId: caller});
 return {service, query, negotiations, events, selection, caller: (sid: string) => {caller = sid;}, revoke: () => {revoked = true;}};
}

it('consulta não inicia negociação; início explícito é idempotente e dois inícios legítimos possuem IDs próprios', async () => {
 const s = setup();await s.service.resolveContext(s.selection());expect(s.negotiations.size).toBe(0);
 const c1 = await s.service.startNegotiation(s.selection(), id(20));
 expect(await s.service.startNegotiation(s.selection(), id(20))).toEqual(c1);
 const c2 = await s.service.startNegotiation(s.selection(), id(21));
 expect(c1.negotiationId).not.toBe(c2.negotiationId);expect(s.negotiations.size).toBe(2);expect(s.events).toEqual([]);
 await expect(s.service.startNegotiation(s.selection(id(12), id(13)), id(20))).rejects.toMatchObject({status: 409});
});

it('C1/N1 e C2/N2 isolam propostas, versões, aceites, retry, entrega, recebimento e avaliação', async () => {
 const s = setup();const c1 = await s.service.startNegotiation(s.selection(), id(20));const c2 = await s.service.startNegotiation(s.selection(id(12), id(13)), id(21));
 const send = (cid: string, input: Record<string, unknown>) => s.service.actNegotiation(cid, provider, input);
 await send(c1.negotiationId, {...offer, requestId: id(30)});
 await send(c2.negotiationId, {...offer, requestId: id(30)});
 expect(s.events).toHaveLength(2);expect(s.events.map(e => [e.sequence, e.version])).toEqual([[1, 1], [1, 1]]);
 await send(c1.negotiationId, {...offer, requestId: id(30)});expect(s.events).toHaveLength(2);
 await send(c1.negotiationId, {kind: 'aceite', expected: 1, requestId: id(31)});
 s.caller(requester);await s.service.actNegotiation(c1.negotiationId, requester, {kind: 'aceite', expected: 1, requestId: id(32)});
 expect((await s.service.readNegotiation(c1.negotiationId, requester)).state).toBe('aceita');
 expect((await s.service.readNegotiation(c2.negotiationId, requester)).state).toBe('aberta');
 s.caller(provider);await send(c1.negotiationId, {kind: 'realizacao', expected: 1, requestId: id(33), text: 'Entrega C1', occurred: '2026-12-01'});
 await expect(send(c2.negotiationId, {kind: 'realizacao', expected: 1, requestId: id(33), text: 'Entrega C2', occurred: '2026-12-01'})).rejects.toMatchObject({status: 409});
 s.caller(requester);await s.service.actNegotiation(c1.negotiationId, requester, {kind: 'recebimento', expected: 1, target: 4, requestId: id(34), text: 'Recebi C1', occurred: '2026-12-01'});
 await s.service.actNegotiation(c1.negotiationId, requester, {kind: 'avaliacao', expected: 1, target: 5, requestId: id(35), text: 'Avaliação C1'});
 await expect(s.service.actNegotiation(c2.negotiationId, requester, {kind: 'recebimento', expected: 1, target: 4, requestId: id(34), text: 'Não recebi C2', occurred: '2026-12-01'})).rejects.toMatchObject({status: 409});
 expect(s.events.filter(e => e.negotiationId === c2.negotiationId)).toHaveLength(1);
});

it('mesma atividade/necessidade/participante admite novo acordo independente depois do primeiro', async () => {
 const s = setup();const c1 = await s.service.startNegotiation(s.selection(), id(20));
 await s.service.actNegotiation(c1.negotiationId, provider, {...offer, requestId: id(30)});
 await s.service.actNegotiation(c1.negotiationId, provider, {kind: 'aceite', expected: 1, requestId: id(31)});
 s.caller(requester);await s.service.actNegotiation(c1.negotiationId, requester, {kind: 'aceite', expected: 1, requestId: id(32)});
 const c2 = await s.service.startNegotiation(s.selection(), id(21));
 s.caller(provider);await s.service.actNegotiation(c2.negotiationId, provider, {...offer, requestId: id(30)});
 expect((await s.service.readNegotiation(c1.negotiationId, provider)).state).toBe('aceita');
 expect((await s.service.readNegotiation(c2.negotiationId, provider)).state).toBe('aberta');
});

it('terceiros, seleção adulterada e autorização revogada não leem nem alteram a negociação', async () => {
 const s = setup();const c = await s.service.startNegotiation(s.selection(), id(20));
 s.caller(id(99));await expect(s.service.readNegotiation(c.negotiationId, id(99))).rejects.toMatchObject({status: 404});
 await expect(s.service.actNegotiation(c.negotiationId, id(99), {...offer, requestId: id(30)})).rejects.toMatchObject({status: 404});
 s.caller(provider);s.revoke();await expect(s.service.readNegotiation(c.negotiationId, provider)).rejects.toMatchObject({status: 404});
 await expect(s.service.actNegotiation(c.negotiationId, provider, {...offer, requestId: id(30)})).rejects.toMatchObject({status: 404});
 expect(s.events).toEqual([]);
});

it('domínio rejeita mistura de identidades mesmo quando sequência, versão e partes coincidem', () => {
 const c1 = {requester, provider, negotiationId: id(40)}, c2 = {...c1, negotiationId: id(41)};
 const e1 = advance([], c1, {subject: provider, account}, offer, now);
 expect(e1.negotiationId).toBe(c1.negotiationId);
 expect(() => advance([e1], c2, {subject: requester, account: id(7)}, {kind: 'aceite', expected: 1}, now)).toThrow();
 expect(() => view([e1, {...e1, negotiationId: c2.negotiationId}], now)).toThrow();
});

it('eventos usam ID canônico e preservam localizador histórico sem renumerar sequência local', async () => {
 const s = setup();const c = await s.service.startNegotiation(s.selection(), id(20));
 const n = s.negotiations.get(c.negotiationId)!;
 const event = advance([], {requester, provider, negotiationId: n.id}, {subject: provider, account}, offer, now);
 await appendNegotiationEvent({query: s.query} as unknown as Sql, n, event, id(30));
 const rows = await negotiationEvents({query: s.query} as unknown as Sql, n.id);
 expect(rows[0]).toMatchObject({negotiationId: n.id, sequence: 1, legacySequence: 101});
 expect(s.query.mock.calls.some(([sql]) => /for update/.test(sql) && sql.includes('cooperation_negotiations'))).toBe(false);
 await expect(appendNegotiationEvent({query: s.query} as unknown as Sql, n, {...event, negotiationId: id(99)}, id(31))).rejects.toMatchObject({status: 409});
});

it('retry compara conteúdo JSONB sem depender da ordem das propriedades', async () => {
 const s = setup();const c = await s.service.startNegotiation(s.selection(), id(20));
 await s.service.actNegotiation(c.negotiationId, provider, {...offer, requestId: id(30)});
 s.events[0].payload = {expires: '2099-12-31', modality: 'voluntaria', text: offer.text};
 await expect(s.service.actNegotiation(c.negotiationId, provider, {...offer, requestId: id(30)})).resolves.toBeUndefined();
 expect(s.events).toHaveLength(1);
});

it('readback vincula negociação à atividade da rota sem ampliar contrato legado',async()=>{const s=setup(),c=await s.service.startNegotiation(s.selection(),id(20));await expect(s.service.readNegotiation(c.negotiationId,provider,id(999))).rejects.toMatchObject({status:404});expect((await s.service.readNegotiation(c.negotiationId,provider,a)).negotiationId).toBe(c.negotiationId);});
