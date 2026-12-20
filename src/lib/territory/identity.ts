import 'server-only';
import type {PublicActivity} from '../activities/publication';
import type {MemorySource} from '../memory/domain';
import {ActivityError} from '../activities/domain';
import {parseSnapshot, uuid} from '../activities/publication';
import {publicActivities} from '../queries/public.server';

export type TerritorialPlace = {id: string; version: number; coordinates: {latitude: number; longitude: number} | null; sources: MemorySource[]};
export type TerritorialSpace = {subjectId: string; projectId: string | null; placeIds: string[]};
export type TerritorialReference = {kind: 'activity' | 'memory'; id: string; version: number; placeId: string};
type Input = {space: TerritorialSpace; places: TerritorialPlace[]; references: TerritorialReference[]};
export type InternalTerritorialProjection = {space: TerritorialSpace; places: TerritorialPlace[]; content: PublicActivity[]};
export type BlockedTerritorialProjection = {status: 'BLOCKED'; blockers: ('PLACE_PUBLICATION_GATE' | 'MEMORY_EDITORIAL_GATE')[]; space: null; places: never[]; content: never[]};

function locator(id: string): string {
  if (!uuid(id)) throw new ActivityError(422, 'Referência territorial inválida.');
  return id.toLowerCase();
}

// Identity does not encode coordinates or any cartographic presentation.
export function placeIdentity(place: TerritorialPlace): string {
  if (!place || !uuid(place.id) || !Number.isSafeInteger(place.version) || place.version < 1) {
    throw new ActivityError(422, 'Identidade ou versão do lugar inválida.');
  }
  const coordinates = place.coordinates;
  if (coordinates !== null && (!coordinates || !Number.isFinite(coordinates.latitude)
    || !Number.isFinite(coordinates.longitude) || Math.abs(coordinates.latitude) > 90
    || Math.abs(coordinates.longitude) > 180)) {
    throw new ActivityError(422, 'Coordenadas do lugar inválidas.');
  }
  return locator(place.id);
}

export function createTerritorialProjection(deps: {publicActivities: Pick<typeof publicActivities, 'byIds'>} = {publicActivities}) {
  return {
    // Internal composition only: supplying place metadata is not publication authority.
    async projectInternalSpace(input: Input): Promise<InternalTerritorialProjection> {
      const space = {
        subjectId: locator(input.space.subjectId),
        projectId: input.space.projectId === null ? null : locator(input.space.projectId),
        placeIds: [...new Set(input.space.placeIds.map(locator))],
      };
      const ids = new Set(space.placeIds);
      const selected = new Map<string, TerritorialPlace>();
      for (const place of input.places) {
        const id = placeIdentity(place);
        if (!ids.has(id)) continue;
        const candidate = {id, version: place.version,
          coordinates: place.coordinates === null ? null : {...place.coordinates},
          sources: place.sources.map(source => ({title: source.title, author: source.author, nature: source.nature,
            date: source.date, url: source.url, license: source.license, pages: source.pages})),
        };
        const previous = selected.get(id);
        if (previous && JSON.stringify(previous) !== JSON.stringify(candidate)) {
          throw new ActivityError(409, 'Referências conflitantes para o mesmo lugar.');
        }
        selected.set(id, candidate);
      }
      const places = [...selected.values()];
      const placeIds = new Set(selected.keys());
      const references = input.references.filter(reference => reference.kind === 'activity'
        && uuid(reference.placeId) && placeIds.has(reference.placeId.toLowerCase()) && uuid(reference.id)
        && Number.isSafeInteger(reference.version) && reference.version > 0)
        .map(reference => ({...reference, id: reference.id.toLowerCase()}));
      const activityIds = [...new Set(references.map(reference => reference.id))];
      const rows = activityIds.length ? await deps.publicActivities.byIds(activityIds) : [];
      const expected = new Set(references.map(reference => reference.id + ':' + reference.version));
      const content = new Map<string, PublicActivity>();
      for (const row of rows) {
        const snapshot = parseSnapshot(row);
        const key = snapshot.id.toLowerCase() + ':' + snapshot.versao;
        if (expected.has(key)) {
          content.set(key, snapshot);
        }
      }
      return {space, places, content: [...content.values()]};
    },
    // No compatible place publication gate exists; do not accept caller-supplied consent flags.
    async projectPublicSpace(input: Input): Promise<BlockedTerritorialProjection> {
      const blockers: BlockedTerritorialProjection['blockers'] = ['PLACE_PUBLICATION_GATE'];
      if (input.references.some(reference => reference.kind === 'memory')) blockers.push('MEMORY_EDITORIAL_GATE');
      return {status: 'BLOCKED', blockers, space: null, places: [], content: []};
    },
  };
}
