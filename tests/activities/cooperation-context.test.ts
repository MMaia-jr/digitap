import {beforeEach, expect, it, vi} from 'vitest';
vi.mock('server-only', () => ({}));
vi.mock('../../src/lib/database.server', () => ({withTransaction: vi.fn()}));
const deps = vi.hoisted(() => ({owned: vi.fn()}));
vi.mock('../../src/lib/queries/profiles.server', () => ({ownedProfile: deps.owned, profileUser: vi.fn()}));
import {createCooperationService} from '../../src/lib/cooperation/service.server';
import {createSubjectSnapshot} from '../../src/lib/activities/publication';
import {snapshotHash} from '../../src/lib/activities/publication.server';
import {cooperationContext, cooperationNeedFor, formationRepairNeed} from '../../src/lib/cooperation/contexts';
import {actors, territoryId} from '../../src/lib/territory/demo';
import type {Sql, Transaction} from '../../src/lib/database.server';

const id = (n: number) => `d1040000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const ids = {activity: id(1), need: id(2), interest: id(3), provider: id(4), requester: id(5), project: id(6), user: id(7), authorization: id(8)};
const selection = {activityId: ids.activity, needId: ids.need, interestId: ids.interest, providerId: ids.provider, subjectId: ids.provider};
const generic = {status: 404, message: 'Cooperação indisponível para esta presença.'};
const now = new Date('2030-01-01T00:00:00Z');
const snapshot = createSubjectSnapshot({id: ids.activity, versao_submetida: 2, titulo: 'Atividade publicada sintética', descricao: 'Conteúdo autorizado da atividade sintética.', inicio_previsto: '2030-04-01T15:00:00Z', orientacao_acesso: 'Acesso sintético.', referencia_oficial: null}, {id: ids.requester, tipo: 'pessoa_fisica', nome_publico: 'Solicitante sintético'}, 'programada', now, now);
const baseline = () => ({
 activity_id: ids.activity, activity_project: ids.project, activity_subject: ids.requester,
 activity_state: 'publicada', activity_schedule: 'programada', published_version: 2,
 coordination_state: null as string | null, coordination_version: null as number | null,
 need_id: ids.need, need_project: ids.project, need_state: 'aberta', need_visibility: 'visivel', need_description: 'Organizar ferramentas sintéticas', need_version: 3,
 project_id: ids.project, requester_id: ids.requester, requester_name: 'Solicitante sintético', requester_state: 'ativo', requester_type: 'pessoa_fisica', requester_organization: null as string | null,
 provider_id: ids.provider, provider_name: 'Interessada sintética', provider_state: 'ativo', provider_type: 'pessoa_fisica',
 interest_id: ids.interest, interest_need: ids.need, interest_subject: ids.provider, interest_state: 'ativo', interest_version: 4, interest_owner: ids.user,
 collaboration_id: id(9), collaboration_project: ids.project, collaboration_subject: ids.provider, collaboration_state: 'ativo', collaboration_role: 'colaborador',
});
function setup() {
 const row = baseline();
 const state = {exists: true, ownershipExists: true, authorized: true, publicExists: true, publicationEvent: true, corruptHash: false, schedule: 'programada', title: snapshot.titulo, activityMember: true, broken: false};
 const query = vi.fn(async (sql: string, values?: unknown[]) => {
  if (state.broken) throw Error('PRIVATE_DATABASE_DETAIL');
  if (sql.includes('from public.vinculos_publicadores')) return {rows: state.ownershipExists ? [{id: ids.provider}] : []};
  if (sql.includes('from public.necessidades_projeto n')) return {rows: state.exists ? [{...row, email: 'PRIVATE_EMAIL', request_hash: 'PRIVATE_HASH'}] : []};
  if (sql.includes('from public.vinculos_colaboracao')) return {rows: state.activityMember ? [{id: id(10)}] : []};
  if (sql.includes('from public.atividades')) return {rows: state.publicExists ? [{id: ids.activity, organizacao_id: null, sujeito_id: row.activity_subject, sujeito_tipo: 'pessoa_fisica', numero_versao_publicada: 2, versao_publicada: {...snapshot, titulo: state.title, sujeito: {...snapshot.sujeito, id: row.activity_subject}}, estado_programacao: state.schedule, descricao: 'PRIVATE_DRAFT'}] : []};
  if (sql.includes('from public.eventos_editoriais')) return {rows: state.publicationEvent ? [{executada_por_conta_id: id(20), justificativa_restrita: JSON.stringify({tipo: 'publicacao.v1', pedido_id: id(21), versao_esperada: 2, autorizacao_id: ids.authorization, aprovacao_evento_id: id(22), snapshot_sha256: state.corruptHash ? '0'.repeat(64) : snapshotHash({...snapshot, titulo: state.title, sujeito: {...snapshot.sujeito, id: row.activity_subject}})})}] : []};
  if (sql.includes('from public.autorizacoes_publicacao')) return {rows: state.authorized ? [{id: ids.authorization}] : []};
  if (sql.includes('from public.sujeitos_publicadores')) return {rows: row.requester_state === 'ativo' ? [{id: row.requester_id}] : []};
  if (sql.includes('from public.organizacoes')) return {rows: []};
  throw Error(`Unexpected read: ${sql} ${JSON.stringify(values)}`);
 });
 const transaction: Transaction = operation => operation({query} as unknown as Sql);
 const actor = vi.fn(async () => ({id: ids.user, email_confirmed_at: 'synthetic'}));
 const service = createCooperationService({transaction, actor});
 return {row, state, query, actor, service};
}
beforeEach(() => {
 vi.resetAllMocks();
 deps.owned.mockImplementation(async (_sql, _user, subject) => ({id: subject, conta_id: id(30), tipo: 'pessoa_fisica', organizacao_legada_id: null}));
});

it('COOP-04 resolve IDs não demonstrativos explicitamente selecionados e retorna somente o contexto, sem acordo', async () => {
 const s = setup();
 expect(cooperationContext(ids.activity)).toBeNull();
 expect(await s.service.resolveContext(selection)).toEqual({
  projectId: ids.project, subjectId: ids.provider, selection: 'explicit', agreement: false,
  activity: {id: ids.activity, title: snapshot.titulo, state: 'publicada', schedule: 'programada', version: 2},
  need: {id: ids.need, description: s.row.need_description, state: 'aberta', visibility: 'visivel', version: 3},
  requester: {id: ids.requester, name: s.row.requester_name, state: 'ativo'},
  interested: {id: ids.provider, name: s.row.provider_name, state: 'ativo'},
  interest: {id: ids.interest, state: 'ativo', version: 4},
  collaboration: {id: id(9), state: 'ativo', role: 'colaborador'},
 });
 expect(deps.owned).toHaveBeenCalledWith(expect.anything(), ids.user, ids.provider);
 const sql = s.query.mock.calls.map(([q]) => q).join('\n');
 expect(sql).not.toMatch(/\b(insert|update\s+public\.|delete|merge|pg_advisory|nextval)\b/i);
 expect(sql).not.toMatch(/cooperation_events|registros_autorais|memorias/);
 const contextRead = s.query.mock.calls.find(([q]) => q.includes('from public.necessidades_projeto n'))!;
 expect(contextRead[1]).toEqual([ids.activity, ids.need, ids.interest, ids.provider]);
 for (const relationship of ['p.id=n.projeto_id', 'a.projeto_id=p.id', 'i.necessidade_id=n.id', 'i.sujeito_id=s.id', 'v.projeto_id=p.id', 'v.sujeito_id=s.id']) expect(contextRead[0]).toContain(relationship);
 expect(contextRead[0]).toContain('for share');
 expect(sql).toContain("situacao='vigente'");
 expect(sql).toContain('revogada_em is null');
});

it('COOP-04 titularidade usa locks compartilhados antes da validação canônica, sem ciclo de locks exclusivos entre leitores', async () => {
 const s = setup();
 await s.service.resolveContext(selection);
 const [sql, values] = s.query.mock.calls[0];
 expect(sql).toContain('from public.vinculos_publicadores');
 expect(sql).toContain('for share of v,c,s');
 expect(values).toEqual([ids.provider, ids.user]);
 expect(s.query.mock.invocationCallOrder[0]).toBeLessThan(deps.owned.mock.invocationCallOrder[0]);
 expect(deps.owned).toHaveBeenCalledWith(expect.anything(), ids.user, ids.provider);
 expect(s.query.mock.calls.map(([q]) => q).join('\n')).not.toMatch(/for update/i);
 s.state.ownershipExists = false;
 await expect(s.service.resolveContext(selection)).rejects.toMatchObject(generic);
});

it('COOP-04 permite à presença solicitante titular consultar a seleção sem ser titular da manifestação', async () => {
 const s = setup(); s.row.interest_owner = id(90);
 expect((await s.service.resolveContext({...selection, subjectId: ids.requester})).subjectId).toBe(ids.requester);
});

it('COOP-04 duas necessidades e manifestações no mesmo projeto permanecem seleções distintas, nunca inferidas', async () => {
 const s = setup();
 const first = await s.service.resolveContext(selection);
 s.row.need_id = id(40); s.row.interest_need = id(40); s.row.interest_id = id(41); s.row.need_description = 'Outra necessidade sintética';
 await expect(s.service.resolveContext(selection)).rejects.toMatchObject(generic);
 const second = await s.service.resolveContext({...selection, needId: id(40), interestId: id(41)});
 expect(first.need.id).toBe(ids.need); expect(second.need.id).toBe(id(40)); expect(second.interest.id).toBe(id(41));
 expect(second.activity.id).toBe(first.activity.id);
});

it.each([
 ['atividade de outro projeto', {activity_project: id(99)}],
 ['necessidade de outro projeto', {need_project: id(99)}],
 ['manifestação de outra necessidade', {interest_need: id(99)}],
 ['manifestação de outra presença', {interest_subject: id(99)}],
 ['outra manifestação', {interest_id: id(99)}],
 ['outra necessidade', {need_id: id(99)}],
 ['outra atividade', {activity_id: id(99)}],
 ['outra presença', {provider_id: id(99)}],
 ['colaboração em outro projeto', {collaboration_project: id(99)}],
 ['colaboração de outra pessoa', {collaboration_subject: id(99)}],
 ['necessidade encerrada', {need_state: 'encerrada'}],
 ['necessidade privada', {need_visibility: 'privada'}],
 ['manifestação retirada', {interest_state: 'retirado'}],
 ['convite pendente', {collaboration_state: 'pendente'}],
 ['convite recusado ou vínculo removido', {collaboration_state: 'recusado'}],
 ['titular da manifestação mudou', {interest_owner: id(99)}],
 ['atividade em rascunho', {activity_state: 'rascunho'}],
 ['atividade retirada', {activity_state: 'retirada'}],
 ['atividade cancelada', {activity_schedule: 'cancelada'}],
 ['solicitante suspenso', {requester_state: 'suspenso'}],
 ['interessado suspenso', {provider_state: 'suspenso'}],
 ['tipo não admitido na colaboração', {provider_type: 'organizacao'}],
] as const)('COOP-04 bloqueia %s sem revelar existência ou conteúdo', async (_label, patch) => {
 const s = setup(); Object.assign(s.row, patch);
 await expect(s.service.resolveContext(selection)).rejects.toMatchObject(generic);
});

it.each(['pendente', 'rejeitada', null])('COOP-04 atividade de colaborador exige decisão de coordenação aprovada, não %s', async coordination => {
 const s = setup(); s.row.activity_subject = ids.provider; s.row.coordination_state = coordination; s.row.coordination_version = 2;
 await expect(s.service.resolveContext(selection)).rejects.toMatchObject(generic);
});
it('COOP-04 versão aprovada e colaboração do autor da atividade também precisam ser vigentes', async () => {
 const s = setup(); s.row.activity_subject = id(50); s.row.coordination_state = 'aprovada'; s.row.coordination_version = 1;
 await expect(s.service.resolveContext(selection)).rejects.toMatchObject(generic);
 s.row.coordination_version = 2;
 expect((await s.service.resolveContext(selection)).activity.version).toBe(2);
 s.state.activityMember = false;
 await expect(s.service.resolveContext(selection)).rejects.toMatchObject(generic);
});

it.each(['authorized', 'publicExists', 'publicationEvent'] as const)('COOP-04 reusa gate editorial real: %s ausente é a mesma indisponibilidade', async key => {
 const s = setup(); s.state[key] = false;
 await expect(s.service.resolveContext(selection)).rejects.toMatchObject(generic);
});
it('COOP-04 rejeita snapshot adulterado e programação pública cancelada', async () => {
 const s = setup(); s.state.corruptHash = true;
 await expect(s.service.resolveContext(selection)).rejects.toMatchObject(generic);
 s.state.corruptHash = false; s.state.schedule = 'cancelada';
 await expect(s.service.resolveContext(selection)).rejects.toMatchObject(generic);
});

it('COOP-04 terceiros, titularidade revogada e inexistência recebem a mesma resposta', async () => {
 const s = setup();
 await expect(s.service.resolveContext({...selection, subjectId: id(99)})).rejects.toMatchObject(generic);
 deps.owned.mockResolvedValue(null);
 await expect(s.service.resolveContext(selection)).rejects.toMatchObject(generic);
 deps.owned.mockImplementation(async (_sql, _user, subject) => ({id: subject, tipo: 'pessoa_fisica'}));
 s.state.exists = false;
 await expect(s.service.resolveContext(selection)).rejects.toMatchObject(generic);
});
it('COOP-04 mantém autoridade institucional existente e não libera organização não validada', async () => {
 const s = setup(); s.row.requester_type = 'organizacao'; s.row.requester_organization = id(60);
 deps.owned.mockResolvedValue({id: ids.requester, conta_id: id(30), tipo: 'organizacao', organizacao_legada_id: id(60)});
 await expect(s.service.resolveContext({...selection, subjectId: ids.requester})).rejects.toMatchObject(generic);
});
it.each([null, {}, [], {...selection, needId: undefined}, {...selection, interestId: 'invalid'}, {...selection, projectId: id(99)}])('COOP-04 exige seleção exata completa e não consulta com entrada malformada %j', async input => {
 const s = setup();
 await expect(s.service.resolveContext(input)).rejects.toMatchObject(generic);
 expect(s.query).not.toHaveBeenCalled();
});
it('COOP-04 exige autenticação confirmada antes de acessar dados', async () => {
 const s = setup(); s.actor.mockResolvedValue({id: ids.user, email_confirmed_at: ''});
 await expect(s.service.resolveContext(selection)).rejects.toMatchObject({status: 401});
 expect(s.query).not.toHaveBeenCalled();
});
it('COOP-04 saída não inclui extras privados mesmo presentes no resultado SQL', async () => {
 const s = setup(); const result = await s.service.resolveContext(selection);
 expect(JSON.stringify(result)).not.toMatch(/PRIVATE|owner_auth|interest_owner|conta_id|request_hash|email|histor(y|ico)|proposta|pagamento/);
 expect(result.activity.title).toBe(snapshot.titulo);
});

it('COOP-04 preserva todos os contextos demonstrativos e não abre act/read legado para IDs reais', async () => {
 for (const n of [10, 11, 12]) expect(cooperationContext(territoryId('40', n))?.activityId).toBe(territoryId('40', n));
 const formation = cooperationContext(territoryId('40', 11))!;
 expect(cooperationNeedFor(formation, actors.tecnico)).toBe(formationRepairNeed);
 expect(cooperationNeedFor(formation, actors.recuperacao)).toBe(territoryId('0a', 11));
 const s = setup();
 await expect(s.service.read(ids.activity)).rejects.toMatchObject(generic);
 await expect(s.service.act(ids.activity, {kind: 'proposta'})).rejects.toMatchObject(generic);
 expect(s.query).not.toHaveBeenCalled();
});
