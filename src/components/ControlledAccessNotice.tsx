import Link from 'next/link';
import {NavigationProgress} from './NavigationProgress';

export function ControlledAccessNotice({ audience }: { audience: 'pessoas' | 'organizacoes' }) {
  const label = audience === 'pessoas' ? 'pessoa física' : 'organizações';
  const browseLabel = audience === 'pessoas' ? 'Explorar encontros e oportunidades' : 'Explorar perfis e atividades';
  return <section className="card">
    <p className="eyebrow">Acesso beta</p>
    <h1>Acesso controlado para {label}</h1>
    <p>A criação de contas no beta é controlada. Você pode explorar o território antes de entrar, sem criar uma conta DigItap.</p>
    <p>Se você já recebeu acesso, entre na sua conta. Depois, poderá continuar seu perfil e as ações permitidas a ele.</p>
    <div className="controlled-access-actions">
      <Link href="/encontros">{browseLabel}<NavigationProgress/></Link>
      <Link href="/#atividades-publicas">Ver atividades publicadas<NavigationProgress/></Link>
      <Link href="/login">Entrar na minha conta</Link>
    </div>
  </section>;
}
