import { controlledAccess } from '../lib/auth/controlled-access';
import Link from 'next/link';
import {DigItapLogo} from './DigItapLogo';
import { AuthForm } from './AuthForm';
import {CommunityIcon} from './CommunityIcons';
import {NavigationProgress} from './NavigationProgress';
import { getViewer } from './Viewer.server';
export async function AppHeader() {
  const viewer = await getViewer();
  return <header className="app-header"><div className="app-header-inner">
    <Link href="/" className="brand" aria-label="DigItap — início"><DigItapLogo/></Link>
    <nav aria-label="Navegação principal"><Link className="nav-explore" href="/#explorar">Explorar<NavigationProgress/></Link><Link href="/biblioteca-acoes">Biblioteca de Ações</Link>
      {viewer.kind === 'ready' ? <><Link href="/meu-espaco">Meu espaço</Link><Link href="/meu-espaco/presencas">Minhas presenças</Link><Link href="/meu-espaco/ideia">Descreva sua ideia</Link><Link href="/meu-espaco/capacidades">Capacidades</Link><Link href="/encontros">Encontros<NavigationProgress/></Link><Link href={viewer.dashboard}>Olá, {viewer.name}</Link>{viewer.editorial&&<Link href="/admin/atividades">Admin</Link>}<AuthForm mode="signout" /></> : <>
        <Link href="/encontros">Encontros<NavigationProgress/></Link><Link className="nav-login" href="/login">Entrar</Link><Link className="nav-signup" href="/cadastro">{controlledAccess()?'Acesso controlado':'Criar acesso'}<CommunityIcon name="arrow"/></Link>
      </>}
    </nav>
  </div></header>;
}
