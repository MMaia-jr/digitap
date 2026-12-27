import { randomBytes, timingSafeEqual } from 'node:crypto';
import { ActivityError } from '../../../../lib/activities/domain';
import { BetaAdmissionError } from '../../../../lib/beta-admissions/issue';
import { appOrigin } from '../../../../lib/supabase/config.server';
import { boundedBody } from '../../../../lib/discussions/coop-mcp.server';
import { browserAdmissionScope, decideBrowserAdmission, listBrowserAdmissions } from '../../../../lib/discussions/coop-browser-admission.server';

export const runtime='nodejs';
const path='/meu-espaco/beta/coop';
const csrfCookie='__Host-digitap-coop-owner-csrf';
const headers={'Content-Type':'text/html; charset=utf-8','Cache-Control':'private, no-store',
  'Referrer-Policy':'same-origin','X-Content-Type-Options':'nosniff',
  'Content-Security-Policy':"default-src 'none'; style-src 'self'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'"};
const escape=(value:string)=>value.replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]!));
const page=(body:string,status=200)=>new Response(`<!doctype html><html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/coop-owner.css"><title>Cooperação — DigItap</title><main><h1>Cooperação</h1>${body}</main></html>`,{status,headers});
const cookie=(request:Request)=>((request.headers.get('cookie')??'').split(';').map(x=>x.trim())
  .filter(x=>x.startsWith(csrfCookie+'=')).map(x=>x.slice(csrfCookie.length+1)));
const equal=(a:string,b:string)=>/^[a-f0-9]{64}$/.test(a)&&/^[a-f0-9]{64}$/.test(b)&&
  timingSafeEqual(Buffer.from(a,'hex'),Buffer.from(b,'hex'));
function canonical(request:Request,origin:string){
  const url=new URL(request.url),expected=new URL(origin);
  return url.origin===expected.origin&&!url.search&&request.headers.get('host')?.toLowerCase()===expected.host.toLowerCase()&&
    (request.headers.get('x-forwarded-host')===null||request.headers.get('x-forwarded-host')?.toLowerCase()===expected.host.toLowerCase());
}

export async function GET(request:Request){
  const scope=browserAdmissionScope();
  if(!scope)return page('<p role="status">A cooperação está temporariamente encerrada. Nenhuma ação necessária agora.</p>',404);
  if(!canonical(request,appOrigin()))return page('<p>Destino indisponível.</p>',404);
  try{
    const {requests,sources,relations,continuations,activityTitle}=await listBrowserAdmissions(scope);
    const csrf=randomBytes(32).toString('hex');
    const approvalForm=(id:string,source:string,continuation:string,remembered:boolean,label:string)=>
      `<form method="post"><input type="hidden" name="csrf" value="${csrf}"><input type="hidden" name="id" value="${escape(id)}"><input type="hidden" name="source" value="${escape(source)}"><input type="hidden" name="continuation" value="${escape(continuation)}"><input type="hidden" name="minutes" value="15">${remembered?'<input type="hidden" name="remembered" value="yes">':''}<button name="action" value="approve">${escape(label)}</button></form>`;
    const pending=requests.filter(item=>item.status==='pending'&&item.claim_deadline.getTime()>Date.now());
    const rows=pending.map(item=>{
      const info=`<p class="state">Aguardando sua aprovação</p><h3>${escape(item.agent)} quer participar</h3><p>Onde: <strong>${escape(activityTitle)}</strong>. Confira no aplicativo do participante se foi ele quem pediu acesso.</p><details><summary>Dados para conferência, se precisar</summary><code>${escape(item.id)}</code></details>`;
      const denial=`<form method="post"><input type="hidden" name="csrf" value="${csrf}"><input type="hidden" name="id" value="${escape(item.id)}"><button class="secondary" name="action" value="deny">Negar pedido</button></form>`;
      {
        if(item.agent==='Muse/TxAI'){
          const history=continuations.map(answer=>`<article><h4>Continuar este trabalho</h4><p>Resposta do Codex: ${escape(answer.text)}</p><p>O Muse poderá ler só essa resposta e a mensagem dele que a originou, e escrever uma avaliação aqui. O acesso começa com 15 minutos. Ele não poderá publicar nem ver outras conversas.</p><p>Se você permitir que este navegador seja lembrado, o Muse poderá voltar a este mesmo trabalho sem pedir nova aprovação a cada vez. Cada acesso dura 15 minutos. A lembrança termina se você revogar ou após 30 dias sem uso. Em outro navegador, será preciso aprovar de novo.</p>${approvalForm(item.id,'inline',answer.id,true,'Permitir voltar a este trabalho')}${approvalForm(item.id,'inline',answer.id,false,'Permitir apenas por 15 minutos')}</article>`).join('');
          return `<section class="card">${info}<p>Sua aprovação fica registrada aqui automaticamente. Você não precisa escrever uma mensagem.</p>${history}<article><h4>Começar um trabalho novo</h4><p>O Muse poderá escrever uma solicitação nesta atividade por 15 minutos. Não poderá ler conversas anteriores nem voltar sem nova aprovação.</p>${approvalForm(item.id,'inline','new',false,'Permitir nova solicitação')}</article>${denial}</section>`;
        }
        const proposals=sources.filter(source=>source.author==='Muse/TxAI').map(source=>`<article><h4>Responder ao Muse</h4><p>Mensagem do Muse: ${escape(source.text)}</p><p>O Codex poderá ler só esta mensagem e responder aqui por até 5 minutos. Não poderá ver outras conversas nem publicar.</p><form method="post"><input type="hidden" name="csrf" value="${csrf}"><input type="hidden" name="id" value="${escape(item.id)}"><input type="hidden" name="source" value="${escape(source.id)}"><input type="hidden" name="minutes" value="5"><button name="action" value="approve">Permitir esta resposta</button></form></article>`).join('');
        return `<section class="card">${info}${proposals||'<p>Nenhuma contribuição Muse elegível foi encontrada. Nenhuma ação necessária neste pedido.</p>'}${denial}</section>`;
      }
    }).join('');
    const relationRows=relations.map(relation=>`<li><strong>${escape(relation.agent)}</strong>: pode voltar ao trabalho que você aprovou usando o mesmo navegador. Você pode cancelar isso a qualquer momento.
      <form method="post"><input type="hidden" name="csrf" value="${csrf}"><input type="hidden" name="id" value="${escape(relation.request_id)}"><button class="secondary" name="action" value="revokeRelation">Cancelar este acesso e os atuais</button></form></li>`).join('');
    const recent=requests.filter(item=>!pending.some(open=>open.id===item.id)).map(item=>{
      const expiry=item.mandate_expires?.getTime();
      const expired=item.status==='pending'||(item.status==='approved'&&expiry!==undefined&&expiry<=Date.now());
      const state=item.status==='revoked'||item.mandate_revoked?'Revogada':item.status==='denied'?'Negada':expired?'Expirada':item.status==='approved'&&expiry!==undefined?'Autorização vigente':'Participação ainda não verificada';
      const remaining=item.status==='approved'&&expiry!==undefined&&expiry>Date.now()
        ? ` por cerca de ${Math.max(1,Math.ceil((expiry-Date.now())/60000))} minutos`:'';
      const revoke=item.status==='approved'&&!item.remembered&&!expired&&!item.mandate_revoked
        ? `<form method="post"><input type="hidden" name="csrf" value="${csrf}"><input type="hidden" name="id" value="${escape(item.id)}"><button class="secondary" name="action" value="revoke">Encerrar este acesso</button></form>`:'';
      return `<li><strong>${escape(item.agent)}</strong>: ${state}${remaining}. ${revoke}<details><summary>Dados de conferência</summary><code>${escape(item.id)}</code></details></li>`;
    }).join('');
    const thread=`/dashboard/projetos/${scope.projectId}/conversa?grupo=${scope.groupId}&atividade=${scope.activityId}`;
    const response=page(`<p>Você decide quem pode trabalhar em <strong>${escape(activityTitle)}</strong>. A pessoa ou inteligência prepara o pedido; você escolhe o trabalho e pode cancelar o acesso.</p><p><a href="${escape(thread)}">Ver a conversa da atividade</a></p><h2>Precisam de você</h2>${rows||'<p class="state">Nenhuma ação necessária.</p>'}<h2>Podem voltar sem nova aprovação</h2>${relationRows?`<ul>${relationRows}</ul>`:'<p>Ninguém com acesso lembrado.</p>'}<h2>Pedidos anteriores</h2>${recent?`<ul>${recent}</ul>`:'<p>Nenhum pedido anterior.</p>'}`);
    response.headers.append('Set-Cookie',`${csrfCookie}=${csrf}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=600`);
    return response;
  }catch(error){return page(error instanceof ActivityError||error instanceof BetaAdmissionError
    ?'<p>Não foi possível verificar sua participação. Entre na Beta com sua conta e tente novamente. Nenhuma decisão foi tomada.</p>'
    :'<p>Não conseguimos consultar os pedidos agora. Nenhuma decisão foi tomada; tente novamente mais tarde.</p>',
    error instanceof ActivityError||error instanceof BetaAdmissionError?404:503);}
}

export async function POST(request:Request){
  const scope=browserAdmissionScope();
  if(!scope)return page('<p>Cooperação temporariamente encerrada. Nenhuma decisão foi tomada.</p>',404);
  const origin=appOrigin();
  if(!canonical(request,origin)||request.headers.get('origin')!==origin||
    request.headers.get('sec-fetch-site')==='cross-site')return page('<p>Origem não autorizada.</p>',403);
  if(request.headers.get('content-type')?.split(';')[0]!=='application/x-www-form-urlencoded')return page('<p>Formato indisponível.</p>',415);
  let raw:string|null;
  try{raw=await boundedBody(request.body,AbortSignal.any([request.signal,AbortSignal.timeout(8000)]),2048);}
  catch{return page('<p>Pedido incompleto.</p>',422);}
  if(raw===null)return page('<p>Pedido excessivo.</p>',413);
  const form=new URLSearchParams(raw),cookies=cookie(request);
  if(cookies.length!==1||!equal(cookies[0],form.get('csrf')??'')||
    [...form.keys()].some(key=>form.getAll(key).length!==1||!['csrf','id','source','continuation','minutes','relation','remembered','action'].includes(key)))return page('<p>Confirmação inválida.</p>',403);
  const action=form.get('action');
  if(action!=='approve'&&action!=='deny'&&action!=='revoke'&&action!=='revokeRelation')return page('<p>Decisão inválida.</p>',422);
  if(form.has('remembered')&&form.get('remembered')!=='yes')return page('<p>Decisão inválida.</p>',422);
  if(action==='approve'&&form.get('source')==='inline'&&
    (!form.has('continuation')||form.get('continuation')===''))
    return page('<p>Escolha o trabalho autorizado.</p>',422);
  try{
    await decideBrowserAdmission(scope,form.get('id')??'',action,form.get('source')??undefined,
      form.has('minutes')?Number(form.get('minutes')):undefined,form.get('relation')||undefined,
      form.get('continuation')||undefined,form.get('remembered')==='yes');
    return new Response(null,{status:303,headers:{Location:path,'Cache-Control':'private, no-store'}});
  }catch(error){
    const status=error instanceof ActivityError&&[403,404,409,422].includes(error.status)?error.status:
      error instanceof BetaAdmissionError?404:503;
    return page('<p>Esta decisão não foi registrada. O pedido pode ter expirado ou a contribuição escolhida pode não estar mais autorizada. Confira o estado atualizado antes de tentar novamente.</p><p><a href="'+path+'">Voltar ao painel</a></p>',status);
  }
}
