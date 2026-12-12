import {readFileSync} from 'node:fs';
import {beforeEach, expect, it, vi} from 'vitest';
vi.mock('server-only', () => ({}));
vi.mock('../../src/lib/database.server', () => ({withTransaction: vi.fn()}));
const deps = vi.hoisted(() => ({owned: vi.fn()}));
vi.mock('../../src/lib/queries/profiles.server', () => ({ownedProfile: deps.owned, profileUser: vi.fn()}));
import {createCooperationService} from '../../src/lib/cooperation/service.server';
import {advance, view, type CooperationEvent} from '../../src/lib/cooperation/domain';
import {cooperationContext, cooperationNeedFor} from '../../src/lib/cooperation/contexts';
import {territoryId} from '../../src/lib/territory/demo';
import {createSubjectSnapshot} from '../../src/lib/activities/publication';
import {snapshotHash} from '../../src/lib/activities/publication.server';
import type {Sql, Transaction} from '../../src/lib/database.server';

const id = (n: number) => `d1060000-0000-4000-8000-${String(n).padStart(12, '0')}`;
// Use an existing demo entry to exercise the unmodified real read()/eventsFor() path.
// No demo selector or domain is mocked. These are synthetic rows, not stored demo data.
const activity = territoryId('40', 12);
const context = cooperationContext(activity)!;
const provider = context.providers[0];
const needA = cooperationNeedFor(context, provider);
const needB = id(2);
const negotiationId = (need: string) => need === needA ? id(40) : id(41);
const project = id(3);
const user = id(4);
const providerActor = {subject: provider, account: id(5)};
const requesterActor = {subject: context.requester, account: id(6)};
const now = new Date('2026-12-06T12:00:00Z');
const offer = {kind: 'proposta', expected: 0, text: 'Condição sintética comum às duas necessidades.', modality: 'voluntaria', expires: '2099-12-31'} as const;
type Stored = CooperationEvent & {negotiation_id: string; activity_id: string; need_id: string; provider_id: string; requestId: string};
const needs = [needA, needB].map((need, index) => ({id: need, projectId: project, description: `Necessidade sintética ${index ? 'B' : 'A'}`, state: 'aberta', visibility: 'visivel'}));
const interests = needs.map((need, index) => ({id: id(10 + index), needId: need.id, subjectId: provider, state: 'ativo'}));
const snapshot = createSubjectSnapshot({id: activity, versao_submetida: 1, titulo: 'Atividade sintética compartilhada', descricao: 'Uma atividade, duas necessidades, a mesma presença.', inicio_previsto: '2030-01-01T12:00:00Z', orientacao_acesso: 'Acesso sintético.', referencia_oficial: null}, {id: context.requester, nome_publico: 'Solicitante sintético', tipo: 'pessoa_fisica'}, 'programada', now, now);

function historyFor(need: string, accepted = false, realized = false, revised = false): Stored[] {
 const history: Stored[] = [];
 const append = (actor: typeof providerActor, command: Parameters<typeof advance>[3]) => {
  const event = advance(history, {...contextForDomain(), negotiationId: negotiationId(need)}, actor, command, now);
  history.push({...event, negotiation_id: negotiationId(need), activity_id: activity, need_id: need, provider_id: provider, requestId: id(100 + event.sequence)});
 };
 append(providerActor, offer);
 if (revised) append(providerActor, {...offer, expected: 1, text: 'Revisão exclusiva da necessidade B.'});
 if (accepted) {
  append(providerActor, {kind: 'aceite', expected: 1});
  append(requesterActor, {kind: 'aceite', expected: 1});
 }
 if (realized) append(providerActor, {kind: 'realizacao', expected: 1, text: 'Entrega exclusiva da necessidade B.', occurred: '2026-12-01', authorRecord: id(20)});
 return history;
}
const contextForDomain = () => ({requester: context.requester, provider, negotiationId: negotiationId(needA)});

function setup(stored: Stored[]) {
 const reads: {sql: string; values: unknown[]; rows: (CooperationEvent & {requestId: string})[]}[] = [];
 let inserts = 0;
 const query = vi.fn(async (sql: string, values: unknown[] = []) => {
  if (/^\s*(insert|update|delete|merge)\b/i.test(sql)) {inserts++;throw Error('SYNTHETIC_WRITE_BLOCKED');}
  if (sql.includes('from public.cooperation_negotiations')) {
   const rows = [...new Set(stored.map(e => e.need_id))].map(need => ({id: negotiationId(need), activity_id: activity, need_id: need, purchase_id: null, requester_id: context.requester, provider_id: provider, legacy: true, interest_id: null, started_by_account_id: null, start_request_id: null}));
   return {rows: rows.filter(n => sql.includes('where id=$1') ? n.id === values[0] : n.activity_id === values[0] && n.need_id === values[1] && n.provider_id === values[2])};
  }
  if (sql.includes('from public.cooperation_events')) {
   // Narrow transaction stub: honor equality predicates actually sent by eventsFor(),
   // not an ideal need-aware query. No PostgreSQL execution/constraint proof is claimed.
   const where = sql.split(/\bwhere\b/i)[1] ?? '';
   const selected = stored.filter(row => (['activity_id', 'provider_id', 'need_id', 'negotiation_id'] as const).every(field => {
    const binding = where.match(new RegExp(`\\b${field}\\s*=\\s*\\$(\\d+)`));
    return !binding || row[field] === values[Number(binding[1]) - 1];
   }) && (!where.includes('request_id=$3') || row.requestId === values[2]) && (!where.includes('is distinct from $4') || row.negotiation_id !== values[3])).sort((a, b) => a.sequence - b.sequence);
   const rows = selected.map(({negotiation_id, sequence, version, kind, subject, account, created, payload, requestId}) => ({negotiationId: negotiation_id, legacySequence: sequence, sequence, version, kind, subject, account, created, payload, requestId}));
   reads.push({sql, values, rows});return {rows};
  }
  if (sql.includes('pg_advisory_xact_lock')) return {rows: []};
  if (sql.includes('from public.registros_autorais')) return {rows: Array.isArray(values[1]) ? [{id: id(20)}] : []};
  if (sql.includes('from public.interesses_necessidade')) return {rows: interests.filter(i => i.needId === values[0] && i.subjectId === values[1]).map(() => ({owner_auth_user_id: user}))};
  if (sql.includes('from public.vinculos_publicadores')) return {rows: [{id: provider}]};
  if (sql.includes('from public.necessidades_projeto n')) {
   const need = needs.find(n => n.id === values[1]);
   const interest = interests.find(i => i.id === values[2] && i.needId === need?.id && i.subjectId === values[3]);
   return {rows: need && interest ? [{
    activity_id: activity, activity_project: project, activity_subject: context.requester, activity_state: 'publicada', activity_schedule: 'programada', published_version: 1,
    coordination_state: null, coordination_version: null, need_id: need.id, need_project: project, need_state: need.state, need_visibility: need.visibility, need_description: need.description, need_version: 1,
    project_id: project, requester_id: context.requester, requester_name: 'Solicitante sintético', requester_state: 'ativo', requester_type: 'pessoa_fisica', requester_organization: null,
    provider_id: provider, provider_name: 'Interessado sintético', provider_state: 'ativo', provider_type: 'pessoa_fisica',
    interest_id: interest.id, interest_need: need.id, interest_subject: provider, interest_state: interest.state, interest_version: 1, interest_owner: user,
    collaboration_id: id(30), collaboration_project: project, collaboration_subject: provider, collaboration_state: 'ativo', collaboration_role: 'colaborador',
   }] : []};
  }
  if (sql.includes('from public.atividades')) return {rows: [{id: activity, organizacao_id: null, sujeito_id: context.requester, sujeito_tipo: 'pessoa_fisica', numero_versao_publicada: 1, versao_publicada: snapshot, estado_programacao: 'programada'}]};
  if (sql.includes('from public.eventos_editoriais')) return {rows: [{executada_por_conta_id: requesterActor.account, justificativa_restrita: JSON.stringify({tipo: 'publicacao.v1', pedido_id: id(31), versao_esperada: 1, autorizacao_id: id(32), aprovacao_evento_id: id(33), snapshot_sha256: snapshotHash(snapshot)})}]};
  if (sql.includes('from public.autorizacoes_publicacao')) return {rows: [{id: id(32)}]};
  if (sql.includes('from public.sujeitos_publicadores')) return {rows: [{id: context.requester, nome_publico: 'Solicitante sintético'}, {id: provider, nome_publico: 'Interessado sintético'}]};
  throw Error('Unexpected synthetic query');
 });
 const transaction: Transaction = operation => operation({query} as unknown as Sql);
 const service = createCooperationService({transaction, actor: async () => ({id: user, email_confirmed_at: 'synthetic'})});
 async function readA() {
  const result = await service.read(activity);
  expect(reads.length).toBeGreaterThan(0);
  expect(reads.at(-1)!.sql).toContain('where negotiation_id=$1');
  expect(reads.at(-1)!.values).toEqual([stored.some(e => e.need_id === needA) ? negotiationId(needA) : null]);
  expect(inserts).toBe(0);
  return result.find(item => item.provider === provider)!;
 }
 return {service, readA, reads, query, inserts: () => inserts};
}
beforeEach(() => {
 vi.resetAllMocks();
 deps.owned.mockImplementation(async (_sql, _user, subject) => subject === provider ? {id: provider, conta_id: providerActor.account, tipo: 'pessoa_fisica', organizacao_legada_id: null} : null);
});

it('COOP-06 controle: uma atividade, duas necessidades abertas e duas manifestações ativas da mesma presença', () => {
 expect(needA).not.toBe(needB);expect(needs.map(n => n.projectId)).toEqual([project, project]);
 expect(interests.map(i => [i.needId, i.subjectId, i.state])).toEqual([[needA, provider, 'ativo'], [needB, provider, 'ativo']]);
 expect(cooperationNeedFor(context, provider)).toBe(needA);
});

it('COOP-06 controle: histórico isolado de A mantém o comportamento demonstrativo existente', async () => {
 const stored = historyFor(needA, true);const s = setup(stored);const lane = await s.readA();
 expect(lane.state).toBe('aceita');expect(lane.history.map(e => e.kind)).toEqual(['proposta', 'aceite', 'aceite']);
 expect(view(s.reads.at(-1)!.rows, now).agreement).toBe(true);expect(s.inserts()).toBe(0);
});

it('COOP-06 ISOLAMENTO propostas: B não pode aparecer como proposta do percurso A', async () => {
 const s = setup(historyFor(needB));const lane = await s.readA();
 expect(lane.history.filter(e => e.kind === 'proposta')).toEqual([]);
});

it('COOP-06 ISOLAMENTO versões: revisões de B não podem consumir a versão inicial de A', async () => {
 const s = setup(historyFor(needB, false, false, true));await s.readA();
 // Pass precisely the rows returned by the actual event read to the unmodified domain.
 expect(() => advance(s.reads.at(-1)!.rows, contextForDomain(), providerActor, offer, now)).not.toThrow();
});

it('COOP-06 ISOLAMENTO aceites: aceites bilaterais em B não podem tornar A aceita', async () => {
 const s = setup(historyFor(needB, true));const lane = await s.readA();
 expect({state: lane.state, agreement: view(s.reads.at(-1)!.rows, now).agreement}).toEqual({state: 'sem proposta', agreement: false});
});

it('COOP-06 ISOLAMENTO pedido: retry de B não pode ser reconhecido silenciosamente como pedido de A', async () => {
 const b = historyFor(needB);const s = setup(b);
 // act() has a fixed demo need A, while its persisted retry candidate belongs to B.
 // A safe refusal is required here; no new agreement/event is ever written by this test.
 await expect(s.service.act(activity, {subject: provider, provider, requestId: b[0].requestId, ...offer})).rejects.toMatchObject({status: 409});
});

it('COOP-06 ISOLAMENTO realizações: entrega e referência pública de B não podem aparecer no percurso A', async () => {
 const s = setup(historyFor(needB, true, true));const lane = await s.readA();
 expect(lane.history.filter(e => e.kind === 'realizacao').map(e => ({sequence: e.sequence, text: e.payload.text, hasPublicReference: e.hasPublicReference}))).toEqual([]);
});

it('COOP-06 ISOLAMENTO alvo: realização de B não pode habilitar recebimento atribuído a A', async () => {
 const b = historyFor(needB, true, true);const s = setup(b);await s.readA();
 expect(() => advance(s.reads.at(-1)!.rows, contextForDomain(), requesterActor, {kind: 'recebimento', expected: 1, target: b.at(-1)!.sequence, occurred: '2026-12-01', text: 'Recebimento tentado para A.'}, now)).toThrow();
});

it('COOP-06 suporte estrutural: identidade própria isola negociações e preserva localizadores antigos', () => {
 const ddl = readFileSync(new URL('../../supabase/migrations/20261206120000_cooperation_negotiations.sql', import.meta.url), 'utf8');
 expect(ddl).toContain('id uuid primary key default gen_random_uuid()');
 expect(ddl).toContain('unique(negotiation_id,negotiation_sequence)');
 expect(ddl).toContain('unique(negotiation_id,request_id)');
 expect(ddl).toContain('negotiation_id,version,subject_id');
 expect(ddl).not.toContain('drop constraint cooperation_legacy_reference');
});

it('COOP-06 controle: resolveContext distingue as duas seleções sem ler/gravar históricos ou registrar acordo', async () => {
 const s = setup(historyFor(needB, true, true));
 const selections = [];
 for (const interest of interests) selections.push(await s.service.resolveContext({activityId: activity, needId: interest.needId, interestId: interest.id, providerId: provider, subjectId: provider}));
 expect(selections.map(c => [c.activity.id, c.need.id, c.interested.id, c.interest.id, c.agreement])).toEqual(interests.map(i => [activity, i.needId, provider, i.id, false]));
 expect(s.reads).toEqual([]);expect(s.inserts()).toBe(0);
 expect(s.query.mock.calls.map(([sql]) => sql).join('\n')).not.toMatch(/cooperation_events|insert\s+into/i);
});

it('COOP-06 controle: contextos não demonstrativos continuam sem acesso a act/read legado', async () => {
 const s = setup([]);
 await expect(s.service.read(id(90))).rejects.toMatchObject({status: 404});
 await expect(s.service.act(id(90), {subject: provider, provider, requestId: id(91), ...offer})).rejects.toMatchObject({status: 404});
 expect(s.query).not.toHaveBeenCalled();expect(s.inserts()).toBe(0);
});
