import { ProductPage } from '../../../components/ProductPage';
import { ControlledAccessNotice } from '../../../components/ControlledAccessNotice';
import { controlledAccess } from '../../../lib/auth/controlled-access';
import Link from 'next/link';
import {AuthForm} from '../../../components/AuthForm';
export default function PersonSignup(){
 if (controlledAccess()) return <ControlledAccessNotice audience="pessoas"/>;

 return <ProductPage eyebrow="Começar no DigItap" title="Crie seu acesso como pessoa física" surface><p>Confirme seu e-mail para concluir seu cadastro. Você não precisa cadastrar uma organização.</p><p>A publicação depende de curadoria inicial. Seu e-mail e sua senha não serão públicos.</p><AuthForm mode="signup_pf"/><p>Leia <Link href="/privacidade">como os dados são usados</Link>.</p><Link href="/login">Já tenho conta</Link><p><Link href="/cadastro/organizacao">Cadastro de organização</Link></p></ProductPage>;
}
