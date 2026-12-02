import Link from 'next/link';
import {uuid} from '../../../lib/activities/publication';
import {commercialPresences} from '../../../lib/commerce/presences.server';
import {commerce} from '../../../lib/commerce/service.server';
import {CommerceWorkspace} from '../../../components/CommerceWorkspace';
export const dynamic='force-dynamic';
export default async function CommercialPage({searchParams}:{searchParams:Promise<{modo?:string;pedido?:string;presenca?:string}>}){
 const params=await searchParams;
 const mode=params.modo==='vender'?'sell':'buy';
 const loginQuery=new URLSearchParams({comercio:mode==='sell'?'vender':'comprar'});if(uuid(params.pedido))loginQuery.set('pedido',params.pedido!);if(uuid(params.presenca))loginQuery.set('presenca',params.presenca!);
 const available=await commercialPresences();
 const presences=available?.toSorted((a,b)=>Number(b.id===params.presenca)-Number(a.id===params.presenca));
 if(!presences?.length)return <section className="card">
  <h1>{mode==='sell'?'Quero vender':'Quero comprar'}</h1>
  <p>Identifique-se para preservar a autoria, os pedidos e as condições privadas. A exploração pública permanece aberta.</p>
  <Link href={'/login?'+loginQuery}>Entrar para continuar</Link>
  <p><Link href="/encontros">Continuar explorando</Link></p>
 </section>;
 let initial:Awaited<ReturnType<typeof commerce.list>>|null=null;
 let initialCurrent:Awaited<ReturnType<typeof commerce.read>>|null=null;
 try{
  initial=await commerce.list(presences[0].id);
  initialCurrent=params.pedido?await commerce.read(presences[0].id,params.pedido):null;
 }catch{initial=null;}
 if(initial===null)return <section className="card">
  <h1>Compras e fornecimento</h1>
  <p>Este percurso não está disponível neste ambiente. Seus demais registros permanecem acessíveis.</p>
  <Link href="/meu-espaco">Voltar ao Meu Espaço</Link>
 </section>;
 return <CommerceWorkspace presences={presences} initial={initial} initialCurrent={initialCurrent} mode={mode} synthetic={process.env.DIGITAP_LOCAL_PROFILE==='com01'}/>;
}
