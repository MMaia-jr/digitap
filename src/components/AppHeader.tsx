import { controlledAccess } from '../lib/auth/controlled-access';
import Link from 'next/link';
import {DigItapLogo} from './DigItapLogo';
import { AuthForm } from './AuthForm';
import {CommunityIcon} from './CommunityIcons';
import {NavigationProgress} from './NavigationProgress';
import { getViewer } from './Viewer.server';
import { privateCommunityEnabled } from '../lib/communities/config.server';
export async function AppHeader() {
  const viewer = await getViewer();
  return <header className="app-header" data-territorial-header><div className="app-header-inner">
    <Link href="/" className="brand" aria-label="DigItap — início"><DigItapLogo/></Link>
    <nav aria-label="Navegação principal">{viewer.kind === 'ready' ? <><Link className="nav-explore" href="/#explorar">Início<NavigationProgress/></Link><Link href="/encontros">Descobrir<NavigationProgress/></Link>{viewer.dashboard==='/dashboard/pessoa-fisica'&&privateCommunityEnabled()&&<Link href="/dashboard/comunidade">Comunidade<NavigationProgress/></Link>}</> : <><Link className="nav-explore" href="/#explorar">Explorar<NavigationProgress/></Link><Link href="/meu-espaco">Meu espaço</Link></>}
      {viewer.kind === 'ready' ? <><Link className="nav-create" href="/meu-espaco/ideia">Criar</Link><Link href="/meu-espaco">Meu espaço</Link><details className="header-tools"><summary>Menu</summary><div className="header-tools-panel"><Link href={viewer.dashboard}>Olá, {viewer.name}</Link><Link href="/meu-espaco/presencas">Minhas presenças</Link><Link href="/meu-espaco/capacidades">Capacidades</Link><Link href="/biblioteca-acoes">Biblioteca de Ações</Link>{viewer.editorial&&<><Link href="/meu-espaco/mvp-01">Realização do MVP-01</Link><Link href="/admin/atividades">Admin</Link></>}<AuthForm mode="signout" /></div></details></> : <><Link className="nav-login" href="/login">Entrar</Link><details className="header-tools"><summary>Menu</summary><div className="header-tools-panel"><Link href="/encontros">Descobrir</Link><Link href="/biblioteca-acoes">Biblioteca de Ações</Link><Link className="nav-signup" href="/cadastro">{controlledAccess()?'Acesso controlado':'Criar acesso'}<CommunityIcon name="arrow"/></Link></div></details></>}
    </nav>
  </div></header>;
}
