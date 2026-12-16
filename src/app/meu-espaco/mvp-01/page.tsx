import 'server-only';
import {redirect} from 'next/navigation';
import {getViewer} from '../../../components/Viewer.server';
import {ProductPage} from '../../../components/ProductPage';

export const dynamic = 'force-dynamic';

export default async function MvpRealizationPage() {
  const viewer = await getViewer();
  if (viewer.kind === 'visitor') redirect('/login');
  if (viewer.kind === 'unavailable') return <ProductPage eyebrow="Meu espaço" title="Acesso indisponível"><p>Não foi possível verificar sua sessão. Nenhum conteúdo interno foi carregado.</p></ProductPage>;
  if (!viewer.editorial) return <ProductPage eyebrow="Meu espaço" title="Acesso restrito"><p>Esta projeção interna exige uma conta editorial autorizada.</p></ProductPage>;

  const {default: snapshot} = await import('../../../lib/mvp-01.snapshot.json');
  const {MvpRealizationView} = await import('../../../components/MvpRealizationView');
  return <MvpRealizationView snapshot={snapshot}/>;
}
