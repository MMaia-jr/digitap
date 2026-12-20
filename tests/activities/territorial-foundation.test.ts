import {expect, it, vi} from 'vitest';
import {publicPublisher, type PublicActivityV2} from '../../src/lib/activities/publication';
import type {MemorySource} from '../../src/lib/memory/domain';
import {createPublicQueries} from '../../src/lib/queries/public.server';
import {snapshotHash} from '../../src/lib/activities/publication.server';
import {ownedProfile} from '../../src/lib/queries/profiles.server';

vi.mock('server-only', () => ({}));
vi.mock('../../src/lib/database.server', () => ({withTransaction: vi.fn()}));

// Internal composition is distinct from public disclosure; the latter has no proven place gate.
import {placeIdentity, createTerritorialProjection, type TerritorialPlace as Place, type TerritorialSpace as Space, type TerritorialReference as Reference} from '../../src/lib/territory/identity';
const api = {placeIdentity, createTerritorialProjection};

const id = (n: number) => 'a1000000-0000-4000-8000-' + String(n).padStart(12, '0');
const source: MemorySource = {
  title: 'Fonte territorial sintética', author: 'Autoria sintética A', nature: 'declaração não verificada',
  date: '2030-01-01', url: 'https://example.invalid/territorio', license: 'CC0-1.0', pages: null,
};
const place: Place = {id: id(1), version: 1, coordinates: {latitude: 10, longitude: 20}, sources: [source]};
const space: Space = {subjectId: id(2), projectId: null, placeIds: [place.id]};
const activity: PublicActivityV2 = {
  tipo: 'atividade-publica.v2', id: id(3), versao: 1, titulo: 'Atividade sintética autorizada',
  descricao: 'Conteúdo sintético publicado para testar referências territoriais.',
  inicio_previsto: '2030-02-01T12:00:00.000Z', orientacao_acesso: 'Ensaio sintético.', referencia_oficial: null,
  sujeito: {id: space.subjectId, tipo: 'pessoa_fisica', nome_publico: 'Sujeito sintético A'},
  estado_programacao: 'programada', publicada_em: '2030-01-01T12:00:00.000Z',
};
const reference: Reference = {kind: 'activity', id: activity.id, version: activity.versao, placeId: place.id};

// Real public-query implementation over an injected SQL fixture. No database is contacted.
function publicGate() {
  let authorized = true;
  let eligible = true;
  let publishedSnapshot = true;
  let editorial: 'publicada' | 'rascunho' | 'retirada' = 'publicada';
  const query = vi.fn(async (statement: string, values?: unknown[]) => {
    if (statement.includes('from public.atividades a')) {
      expect(values).toEqual([[activity.id]]);
      expect(statement).toContain("a.estado_editorial in ('publicada','rascunho','enviada','em_revisao','aprovada','devolvida','rejeitada')");
      expect(statement).toContain('a.versao_publicada is not null');
      expect(statement).toContain("s.estado='ativo' and s.risco<>'alto'");
      return {rows: eligible && publishedSnapshot && editorial !== 'retirada' ? [{
        id: activity.id, organizacao_id: null, sujeito_id: space.subjectId, sujeito_tipo: 'pessoa_fisica',
        numero_versao_publicada: 1, versao_publicada: activity,
      }] : []};
    }
    if (statement.includes('from public.eventos_editoriais')) return {rows: [{
      objeto_id: activity.id, executada_por_conta_id: id(4), justificativa_restrita: JSON.stringify({
        tipo: 'publicacao.v1', pedido_id: id(5), versao_esperada: 1, autorizacao_id: id(6),
        aprovacao_evento_id: id(7), snapshot_sha256: snapshotHash(activity),
      }),
    }]};
    if (statement.includes('from public.autorizacoes_publicacao')) {
      expect(statement).toContain("situacao='vigente' and revogada_em is null");
      return {rows: authorized ? [{id: id(6), objeto_id: activity.id,
        escopo_autorizado: ['divulgacao', 'atividade:versao:1'], papel_autorizante: 'Declarante sintético',
        comprovante_restrito: 'Declaração sintética restrita que não pode vazar'}] : []};
    }
    throw Error('Unexpected SQL in synthetic public gate');
  });
  const service = createPublicQueries({transaction: async operation => operation({query} as never)});
  return {
    service, query,
    revoke: () => { authorized = false; },
    makeIneligible: () => { eligible = false; },
    makePrivate: () => { editorial = 'rascunho'; publishedSnapshot = false; },
    startRevision: () => { editorial = 'rascunho'; },
    withdraw: () => { editorial = 'retirada'; },
  };
}

it('T01: changing coordinates preserves the stable identity of a place', async () => {
  const corrected = {...place, version: 2, coordinates: {latitude: 11, longitude: 21}};
  expect(api.placeIdentity(place)).toBe(place.id);
  expect(api.placeIdentity(corrected)).toBe(place.id);
  expect(place.coordinates).toEqual({latitude: 10, longitude: 20});
});

it('T02: independent spaces reference one place without merging their holders or projects', async () => {
  const gate = {byIds: vi.fn().mockResolvedValue([])};
  const projection = api.createTerritorialProjection({publicActivities: gate});
  const other = {...space, subjectId: id(8), projectId: id(9)};
  const first = await projection.projectInternalSpace({space, places: [place], references: []});
  const second = await projection.projectInternalSpace({space: other, places: [place], references: []});
  expect(first.space).toEqual(space);
  expect(second.space).toEqual(other);
  expect(first.places.map(p => p.id)).toEqual([place.id]);
  expect(second.places.map(p => p.id)).toEqual([place.id]);
  expect(first.space.subjectId).not.toBe(second.space.subjectId);
  expect(first.space.projectId).toBeNull();
});

it('T03: a digital space can exist without any associated place', async () => {
  const gate = {byIds: vi.fn().mockResolvedValue([])};
  const noPlace = {...space, placeIds: []};
  expect(await api.createTerritorialProjection({publicActivities: gate}).projectInternalSpace({space: noPlace, places: [], references: []}))
    .toEqual({space: noPlace, places: [], content: []});
  expect(gate.byIds).not.toHaveBeenCalled();
});

it('T04: repeated references reuse the canonical content id/version without duplicating content', async () => {
  const gate = {byIds: vi.fn().mockResolvedValue([activity])};
  const refs = [reference, {...reference}];
  const result = await api.createTerritorialProjection({publicActivities: gate}).projectInternalSpace({space, places: [place], references: refs});
  expect(gate.byIds).toHaveBeenCalledExactlyOnceWith([activity.id]);
  expect(result.content).toEqual([activity]);
  expect(refs).toEqual([reference, reference]);
});

it('T05: public projection excludes private/ineligible/withdrawn content and rechecks revocation on the next read', async () => {
  const gate = publicGate();
  const projection = api.createTerritorialProjection({publicActivities: gate.service});
  const input = {space, places: [place], references: [reference]};
  expect((await projection.projectInternalSpace(input)).content).toEqual([activity]);
  gate.revoke();
  expect((await projection.projectInternalSpace(input)).content).toEqual([]);
  for (const change of ['makePrivate', 'makeIneligible', 'withdraw'] as const) {
    const isolated = publicGate(); isolated[change]();
    expect((await api.createTerritorialProjection({publicActivities: isolated.service}).projectInternalSpace(input)).content).toEqual([]);
  }
  expect(JSON.stringify(await projection.projectInternalSpace(input))).not.toContain('restrita');
});

it('T06: sharing a place does not relabel another subject as holder or make its private content visible', async () => {
  const foreign = {...space, subjectId: id(8)};
  const gate = publicGate();
  const projection = api.createTerritorialProjection({publicActivities: gate.service});
  const input = {space: foreign, places: [place], references: [reference]};
  const result = await projection.projectInternalSpace(input);
  expect(result.space.subjectId).toBe(foreign.subjectId);
  expect(result.content).toHaveLength(1);
  expect(publicPublisher(result.content[0]).id).toBe(space.subjectId);
  expect(result.content[0]).not.toHaveProperty('pode_editar');
  const unauthorizedOwner = vi.fn(async (statement: string, values: unknown[]) => {
    expect(statement).toContain('join public.vinculos_publicadores v');
    expect(statement).toContain("v.papel_vinculo='titular' and 'editar'=any(v.escopos)");
    expect(values).toEqual([id(4), space.subjectId]);
    return {rows: []};
  });
  expect(await ownedProfile({query: unauthorizedOwner} as never, id(4), space.subjectId, true)).toBeNull();
  gate.makePrivate();
  expect((await projection.projectInternalSpace(input)).content).toEqual([]);
});

it('T07: keeps source authorship, information nature, original version and publisher distinct', async () => {
  const result = await api.createTerritorialProjection({publicActivities: {byIds: async () => [activity]}})
    .projectInternalSpace({space, places: [place], references: [reference]});
  expect(result.places[0]).toEqual(place);
  expect(result.places[0].sources).toEqual([source]);
  expect(result.places[0].version).toBe(1);
  expect(result.content[0]).toEqual(activity);
  expect(result.content[0].versao).toBe(reference.version);
  expect(result.places[0].sources[0].author).not.toBe(publicPublisher(result.content[0]).nome_publico);
  const stale = {...reference, version: 2};
  expect((await api.createTerritorialProjection({publicActivities: {byIds: async () => [activity]}})
    .projectInternalSpace({space, places: [place], references: [stale]})).content).toEqual([]);
});

it('T08: respects existing editorial withdrawal/blocking and excludes memory without a proven editorial gate', async () => {
  const gate = publicGate();
  const input = {space, places: [place], references: [reference, {...reference, kind: 'memory' as const, id: id(10)}]};
  const projection = api.createTerritorialProjection({publicActivities: gate.service});
  expect((await projection.projectInternalSpace(input)).content).toEqual([activity]);
  gate.withdraw();
  expect((await projection.projectInternalSpace(input)).content).toEqual([]);
  const blockedPublisher = publicGate(); blockedPublisher.makeIneligible();
  expect((await api.createTerritorialProjection({publicActivities: blockedPublisher.service}).projectInternalSpace(input)).content).toEqual([]);
  expect(gate.query.mock.calls.every(([sql]) => /^\s*select\b/.test(sql))).toBe(true);
});

it('control: the existing public activity gate accepts the valid synthetic publication', async () => {
  expect(await publicGate().service.byIds([activity.id])).toEqual([activity]);
});

it('control: the existing public activity gate rechecks revocation without caching a grant', async () => {
  const gate = publicGate();
  expect(await gate.service.byIds([activity.id])).toHaveLength(1);
  gate.revoke();
  expect(await gate.service.byIds([activity.id])).toEqual([]);
});

it('control: a new private draft does not hide the previous still-authorized public snapshot', async () => {
  const gate = publicGate(); gate.startRevision();
  expect(await gate.service.byIds([activity.id])).toEqual([activity]);
});


it('T02/T07 public gate: no place, subject association, coordinate or source is exposed without proven publication authority', async () => {
  const byIds = vi.fn().mockResolvedValue([activity]);
  const untrustedPlace = {...place, public: true, approved: true};
  const result = await api.createTerritorialProjection({publicActivities: {byIds}}).projectPublicSpace({
    space, places: [untrustedPlace], references: [reference],
  });
  expect(result).toEqual({status: 'BLOCKED', blockers: ['PLACE_PUBLICATION_GATE'], space: null, places: [], content: []});
  expect(byIds).not.toHaveBeenCalled();
  expect(JSON.stringify(result)).not.toContain(source.author);
  expect(JSON.stringify(result)).not.toContain(place.id);
});

it('T08 memory gate: no memory content is projected or authorization inferred from a public flag', async () => {
  const byIds = vi.fn().mockResolvedValue([activity]);
  const refs = [{...reference, kind: 'memory' as const}];
  const projector = api.createTerritorialProjection({publicActivities: {byIds}});
  expect((await projector.projectInternalSpace({space, places: [place], references: refs})).content).toEqual([]);
  expect(byIds).not.toHaveBeenCalled();
  expect(await projector.projectPublicSpace({space, places: [place], references: refs})).toEqual({
    status: 'BLOCKED', blockers: ['PLACE_PUBLICATION_GATE', 'MEMORY_EDITORIAL_GATE'], space: null, places: [], content: [],
  });
});

it('T04/T07: ignores unrelated places, injected public results and wrong-version references', async () => {
  const otherPlace = {...place, id: id(11)};
  const otherContent = {...activity, id: id(12)};
  const byIds = vi.fn().mockResolvedValue([activity, otherContent, activity]);
  const input = {space, places: [place, otherPlace], references: [reference, {...reference, id: otherContent.id, placeId: otherPlace.id}]};
  const result = await api.createTerritorialProjection({publicActivities: {byIds}}).projectInternalSpace(input);
  expect(byIds).toHaveBeenCalledExactlyOnceWith([activity.id]);
  expect(result.places).toEqual([place]);
  expect(result.content).toEqual([activity]);
});

it('T05: a failing public service stays unavailable instead of becoming a fake empty success', async () => {
  const byIds = vi.fn().mockRejectedValue(new Error('synthetic unavailable service'));
  await expect(api.createTerritorialProjection({publicActivities: {byIds}}).projectInternalSpace({space, places: [place], references: [reference]}))
    .rejects.toThrow('synthetic unavailable service');
});

it('T01: rejects malformed place identity and invalid coordinates instead of inventing identifiers', () => {
  expect(() => api.placeIdentity({...place, id: 'not-an-id'})).toThrow();
  expect(() => api.placeIdentity({...place, version: 0})).toThrow();
  expect(() => api.placeIdentity({...place, coordinates: {latitude: 91, longitude: 20}})).toThrow();
  expect(() => api.placeIdentity({...place, coordinates: {latitude: 10, longitude: Number.NaN}})).toThrow();
  expect(api.placeIdentity({...place, coordinates: null})).toBe(place.id);
});


it('T01/T04: normalizes locator case and deduplicates a place without rewriting its sources', async () => {
  const uppercase = {...space, subjectId: space.subjectId.toUpperCase(), placeIds: [place.id.toUpperCase(), place.id]};
  const result = await api.createTerritorialProjection({publicActivities: {byIds: async () => []}})
    .projectInternalSpace({space: uppercase, places: [place, structuredClone(place)], references: []});
  expect(result.places).toEqual([place]);
  expect(result.space.placeIds).toEqual([place.id]);
  expect(result.space.subjectId).toBe(space.subjectId);
  expect(uppercase.placeIds).toEqual([place.id.toUpperCase(), place.id]);
});

it('T01/T07: conflicting versions or coordinates for one place are ambiguous, not silently selected', async () => {
  const projector = api.createTerritorialProjection({publicActivities: {byIds: async () => []}});
  await expect(projector.projectInternalSpace({space, places: [place, {...place, version: 2}], references: []}))
    .rejects.toMatchObject({status: 409});
  await expect(projector.projectInternalSpace({space, places: [place, {...place, coordinates: null}], references: []}))
    .rejects.toMatchObject({status: 409});
});

it('T02/T03: rejects malformed subject or project locators without querying any content', async () => {
  const byIds = vi.fn().mockResolvedValue([]);
  const projector = api.createTerritorialProjection({publicActivities: {byIds}});
  for (const malformed of [{...space, subjectId: 'invalid'}, {...space, projectId: 'invalid'}]) {
    await expect(projector.projectInternalSpace({space: malformed, places: [place], references: [reference]}))
      .rejects.toMatchObject({status: 422});
  }
  expect(byIds).not.toHaveBeenCalled();
});
