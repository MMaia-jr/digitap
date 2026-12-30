import { expect, it } from 'vitest';
import { publicationStep } from '../../src/lib/cuidar-de-nos/retomada';

const current = {
  numero_versao_publicada: 3, versao_submetida: 3, estado_editorial: 'enviada',
  projeto_aprovacao: 'aprovada', projeto_versao_aprovada: 3,
  pode_revisar: true, pode_publicar: false,
};
const cases: [string, Partial<typeof current>, string][] = [
  ['revisão disponível', {}, 'review'],
  ['publicação disponível', { estado_editorial: 'aprovada', pode_revisar: false, pode_publicar: true }, 'publish'],
  ['já publicada', { estado_editorial: 'publicada', pode_revisar: false }, 'published'],
  ['publicação de outra versão', { estado_editorial: 'publicada', pode_revisar: false, numero_versao_publicada: 2 }, 'unknown'],
  ['aprovação de outra versão', { projeto_versao_aprovada: 2 }, 'unknown'],
  ['sem atribuição pessoal', { pode_revisar: false }, 'unknown'],
  ['coordenação ainda não aprovou', { projeto_aprovacao: 'pendente' }, 'coordination'],
  ['rascunho ainda não enviado', { estado_editorial: 'rascunho', projeto_aprovacao: 'pendente', pode_revisar: false }, 'unknown'],
  ['ações incompatíveis', { pode_publicar: true }, 'unknown'],
  ['sem versão válida', { versao_submetida: -1 }, 'unknown'],
  ['estado inconsistente', { estado_editorial: 'publicada' }, 'unknown'],
  ['rejeitada', { projeto_aprovacao: 'rejeitada' }, 'unknown'],
];
for (const [title, delta, expected] of cases) {
  it(title, () => expect(publicationStep({ ...current, ...delta })).toBe(expected));
}
