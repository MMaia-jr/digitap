export const kinds = ['retrato', 'capa', 'galeria', 'video'] as const;
export type MediaKind = typeof kinds[number];
export const titles = {retrato: 'Foto de perfil', capa: 'Imagem de capa', galeria: 'Foto da galeria', video: 'Vídeo curto'};
export const fileLimit = 3 * 1024 * 1024;
export const profileLimit = 12;
export type ProfileMedia = {
  id: string;
  tipo: MediaKind;
  descricao: string;
  publica: boolean;
  pronta: boolean;
};
export function mediaPath(subjectId: string, id: string) {
  return '/api/perfil/' + subjectId + '/midias/' + id;
}
