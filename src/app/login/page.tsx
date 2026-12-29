import { ProductPage } from '../../components/ProductPage';
import { controlledAccess } from '../../lib/auth/controlled-access';
import Link from 'next/link';
import {discoveryReturn,cooperationReturn,commerceReturn} from '../../lib/auth/author-record-return';
import {workspaceLoginReturn} from '../../lib/auth/workspace-login-return';
import { AuthForm } from '../../components/AuthForm';

type Query={continuar?:string|string[];pedido?:string;presenca?:string;comercio?:string;status?:string;atividade?:string;cooperacao?:string;ideia?:string;versao?:string;modelo?:string;necessidade?:string};
export default async function Login({searchParams}:{searchParams:Promise<Query>}){
 const {continuar,pedido,presenca,comercio,status,atividade,cooperacao,ideia,versao,modelo,necessidade}=await searchParams;
 const workspace=workspaceLoginReturn(continuar);
 const template=discoveryReturn(modelo), need=discoveryReturn(undefined,necessidade);
 return <ProductPage eyebrow="Bem-vindo ao DigItap" title="Entre na sua conta" description={<p>{workspace?.startsWith('/meu-espaco/memoria')?'Entre para consultar a Memória Viva.':workspace?'Entre para continuar na sua comunidade.':'Retome suas ideias, experiências e próximos passos no seu espaço.'}</p>} surface
  actions={<Link href="/#explorar">Continuar explorando</Link>}
  aside={<><h2>O que é seu continua com você</h2><p>Seu espaço de desenvolvimento é privado. Entrar não publica conteúdo nem autoriza envio para IA.</p><Link href="/privacidade">Como cuidamos dos seus dados</Link></>}>
  {commerceReturn(comercio)&&<p>Entre para recuperar pedidos e condições privadas. Nenhuma cotação, compra ou aceite será enviado automaticamente.</p>}
  {status==='senha-atualizada'&&<p role="status">Senha atualizada. Use a nova senha para entrar.</p>}
  {(template||need)&&<p>Entre para preparar sua participação. Você retomará o contexto escolhido; nenhuma atividade ou manifestação será criada automaticamente.</p>}
  {cooperationReturn(cooperacao)&&<p>As condições desta cooperação são restritas às presenças autorizadas. <Link href={'/atividade/'+cooperacao}>Voltar ao conteúdo público da atividade</Link></p>}
  {template&&<p><Link href={'/biblioteca-acoes#'+modelo}>Continuar consultando o modelo sem entrar</Link></p>}
  {need&&<p><Link href={need}>Continuar explorando sem entrar</Link></p>}
  <AuthForm mode="signin" returnWorkspace={workspace??undefined} returnCommerce={comercio} returnPurchaseId={pedido} returnSubjectId={presenca} returnTemplateId={modelo} returnNeedId={necessidade} returnActivityId={atividade} returnCooperationId={cooperacao} returnIdeaId={ideia} returnIdeaVersion={versao}/>
  <p><Link href="/recuperar-acesso">Esqueci minha senha</Link></p>
  <Link href="/cadastro">{controlledAccess()?'Acesso beta controlado':'Criar acesso'}</Link>
 </ProductPage>;
}
