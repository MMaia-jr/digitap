import { ProductPage } from '../../../components/ProductPage';
import { ControlledAccessNotice } from '../../../components/ControlledAccessNotice';
import { controlledAccess } from '../../../lib/auth/controlled-access';
import Link from 'next/link';
import { AuthForm } from '../../../components/AuthForm';
export default function Signup(){
 if (controlledAccess()) return <ControlledAccessNotice audience="organizacoes"/>;
 return <ProductPage eyebrow="Primeiro passo" title="Crie seu acesso" surface><p>Confirme seu e-mail antes de cadastrar a organização. Seu e-mail e sua senha não serão públicos.</p><AuthForm mode="signup"/><p>Leia <Link href="/privacidade">como os dados são usados</Link>.</p><Link href="/login">Já tenho conta</Link><p><Link href="/cadastro">Sou pessoa física</Link></p></ProductPage>;}
