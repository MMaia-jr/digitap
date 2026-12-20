import {expect, it, vi} from 'vitest';
import {validateDraft} from '../../src/lib/activities/domain';
import {createSubjectSnapshot, parseSnapshot} from '../../src/lib/activities/publication';
import {approvedContentHash} from '../../src/lib/activities/publication.server';
import {createTerritorialProjection} from '../../src/lib/territory/identity';
import {revokeAuthorization} from '../../src/lib/activities/revocation.server';

vi.mock('server-only', () => ({}));
vi.mock('../../src/lib/database.server', () => ({withTransaction: vi.fn()}));

// Proposed binding, not an authorization fixture. No publication grant is fabricated.
const id = (n: number) => 'b1000000-0000-4000-8000-' + String(n).padStart(12, '0');
const now = new Date('2030-01-01T00:00:00Z');
const territorialReference = {
  tipo: 'referencia-territorial.v1', place_id: id(1), place_version: 1,
  coordinates: {latitude: 10, longitude: 20},
  sources: [{title: 'Fonte sintética', author: 'Autoria sintética', nature: 'declaração não verificada',
    date: '2030-01-01', url: 'https://example.invalid/lugar', license: 'CC0-1.0', pages: null}],
  limits: 'Coordenadas sintéticas de demonstração; não representam localização pessoal real.',
};
const draft = {titulo: 'Atividade sintética', descricao: 'Descrição sintética sem localização implícita.',
  inicio_previsto: '2030-02-01T12:00:00.000Z', orientacao_acesso: 'Acesso sintético.',
  referencia_oficial: 'https://example.invalid/referencia-publicada'};
const row = {...draft, id: id(2), versao_submetida: 1, referencia_territorial: territorialReference};
const publisher = {id: id(3), tipo: 'pessoa_fisica' as const, nome_publico: 'Publicador sintético'};
const snapshot = createSubjectSnapshot(row, publisher, 'programada', now, now);
const input = {
  space: {subjectId: publisher.id, projectId: null, placeIds: [id(1)]},
  places: [{id: id(1), version: 1, coordinates: territorialReference.coordinates, sources: territorialReference.sources}],
  references: [{kind: 'activity' as const, id: snapshot.id, version: snapshot.versao, placeId: id(1)}],
};

it('RED R01: an explicit territorial reference must survive draft validation for human review', () => {
  expect(validateDraft({...draft, referencia_territorial: territorialReference}, now))
    .toMatchObject({referencia_territorial: territorialReference});
});

it('RED R02: changing only the territorial payload must change the content approved by the editor', () => {
  const corrected = {...row, referencia_territorial: {...territorialReference,
    place_version: 2, coordinates: {latitude: 11, longitude: 21}}};
  expect(approvedContentHash(row)).not.toBe(approvedContentHash(corrected));
});

it('RED R03: a new snapshot format must carry the exact versioned reference and its provenance', () => {
  const proposed = {...snapshot, tipo: 'atividade-publica.v3', referencia_territorial: territorialReference};
  expect(parseSnapshot(proposed)).toMatchObject({tipo: 'atividade-publica.v3', referencia_territorial: territorialReference});
});

it('R04: injected territorial fields do not become approved data in a legacy snapshot', () => {
  expect(parseSnapshot({...snapshot, referencia_territorial: territorialReference})).not.toHaveProperty('referencia_territorial');
  expect(snapshot).not.toHaveProperty('referencia_territorial');
});

it('R05: published content and a public URL do not authorize an externally supplied place', async () => {
  const byIds = vi.fn().mockResolvedValue([snapshot]);
  const projector = createTerritorialProjection({publicActivities: {byIds}});
  expect(await projector.projectPublicSpace(input)).toEqual({
    status: 'BLOCKED', blockers: ['PLACE_PUBLICATION_GATE'], space: null, places: [], content: [],
  });
  expect(byIds).not.toHaveBeenCalled();
});

it('R06: static consent flags cannot replace editorial publication or disclose provenance', async () => {
  const byIds = vi.fn().mockResolvedValue([snapshot]);
  const untrusted = {...input, places: input.places.map(place => ({...place, public: true, approved: true}))};
  const result = await createTerritorialProjection({publicActivities: {byIds}}).projectPublicSpace(untrusted);
  expect(result.places).toEqual([]);
  expect(result.content).toEqual([]);
  expect(result.space).toBeNull();
  expect(JSON.stringify(result)).not.toContain(territorialReference.sources[0].author);
  expect(byIds).not.toHaveBeenCalled();
});

it('R07: memory publication stays excluded without changing the private memory service', async () => {
  const byIds = vi.fn().mockResolvedValue([snapshot]);
  const result = await createTerritorialProjection({publicActivities: {byIds}}).projectPublicSpace({
    ...input, references: [{kind: 'memory', id: id(4), version: 1, placeId: id(1)}],
  });
  expect(result.blockers).toContain('MEMORY_EDITORIAL_GATE');
  expect(result.content).toEqual([]);
  expect(result.places).toEqual([]);
  expect(byIds).not.toHaveBeenCalled();
});

function revocationFixture(scopes: string[] | undefined, kind = 'atividade') {
  const query = vi.fn(async (statement: string) => ({rows: statement.includes('from public.autorizacoes_publicacao')
    ? [{id: id(5), objeto_tipo: kind, objeto_id: kind === 'atividade' ? row.id : id(6),
      situacao: 'vigente', revogada_em: null, escopo_autorizado: scopes}] : []}));
  const revoke = () => revokeAuthorization({query} as never, publisher.id, row.id, {
    pedido_id: id(7), autorizacao_id: id(5), motivo: 'Revogação sintética delimitada por escopo.',
  });
  return {query, revoke};
}

it('R08: revoking only the territorial reference does not close support for the independently authorized activity', async () => {
  const fixture = revocationFixture(['atividade:referencia-territorial:versao:1']);
  await expect(fixture.revoke()).resolves.toEqual({revogada: true, repetida: false});
  expect(fixture.query.mock.calls.some(([sql]) => sql.startsWith('update public.atividades'))).toBe(false);
  expect(fixture.query.mock.calls.some(([sql]) => sql.startsWith('update public.autorizacoes_publicacao'))).toBe(true);
});

it('R09: revoking content disclosure still closes support as required by the existing contract', async () => {
  const fixture = revocationFixture(['divulgacao', 'atividade:versao:1']);
  await fixture.revoke();
  expect(fixture.query.mock.calls.some(([sql]) => sql.includes('set apoios_abertos=false'))).toBe(true);
});

it('R10: record revocation does not change the activity support state', async () => {
  const fixture = revocationFixture(['registro_realizacao', 'registro:versao:1'], 'registro');
  await fixture.revoke();
  expect(fixture.query.mock.calls.some(([sql]) => sql.startsWith('update public.atividades'))).toBe(false);
});

it('R11: revoking a grant that also includes content disclosure preserves its content side effect', async () => {
  const fixture = revocationFixture(['divulgacao', 'atividade:versao:1', 'atividade:referencia-territorial:versao:1']);
  await fixture.revoke();
  expect(fixture.query.mock.calls.some(([sql]) => sql.includes('set apoios_abertos=false'))).toBe(true);
});

it('R12: revocation reads scopes from the locked authorization row instead of trusting request flags', async () => {
  const fixture = revocationFixture(['atividade:referencia-territorial:versao:1']);
  await fixture.revoke();
  const select = fixture.query.mock.calls.find(([sql]) => sql.includes('from public.autorizacoes_publicacao'))?.[0];
  expect(select?.split(' from ')[0]).toContain('escopo_autorizado');
  expect(select).toContain('for update');
});

it('R13: an unexpectedly missing scope keeps the conservative existing support effect', async () => {
  const fixture = revocationFixture(undefined);
  await fixture.revoke();
  expect(fixture.query.mock.calls.some(([sql]) => sql.includes('set apoios_abertos=false'))).toBe(true);
});
