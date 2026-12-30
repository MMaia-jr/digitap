// Only describes publication of this version. Never authorizes a write.
type Source = {
  versao_submetida: number;
  numero_versao_publicada?: number | null;
  estado_editorial: string;
  projeto_aprovacao?: string | null;
  projeto_versao_aprovada?: number | null;
  pode_revisar: boolean;
  pode_publicar: boolean;
};

export function publicationStep(a: Source) {
  const state = a.estado_editorial;
  const reviewing = state === 'enviada' || state === 'em_revisao';
  if (!Number.isSafeInteger(a.versao_submetida) || a.versao_submetida < 1 ||
      typeof a.pode_revisar !== 'boolean' || typeof a.pode_publicar !== 'boolean' ||
      (a.pode_revisar && !reviewing) || (a.pode_publicar && state !== 'aprovada')) return 'unknown';
  if (a.projeto_aprovacao === 'pendente' && reviewing) return 'coordination';
  if (a.projeto_aprovacao !== null && (a.projeto_aprovacao !== 'aprovada' ||
      a.projeto_versao_aprovada !== a.versao_submetida)) return 'unknown';
  if (state === 'publicada') return a.numero_versao_publicada === a.versao_submetida ? 'published' : 'unknown';
  if (a.pode_revisar) return 'review';
  if (a.pode_publicar) return 'publish';
  return 'unknown';
}
