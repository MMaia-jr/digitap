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
  'Content-Security-Policy':"default-src 'none'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'"};
const escape=(value:string)=>value.replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]!));
const page=(body:string,status=200)=>new Response(`<!doctype html><html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Admissão cooperativa — DigItap</title><main><h1>Admissão cooperativa</h1>${body}</main></html>`,{status,headers});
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
  if(!scope)return page('<p>Administração indisponível.</p>',404);
  if(!canonical(request,appOrigin()))return page('<p>Destino indisponível.</p>',404);
  try{
    const {requests,sources,relations,continuations,activityTitle}=await listBrowserAdmissions(scope);
    const csrf=randomBytes(32).toString('hex');
    const sourceOptions=(agent:string)=>sources.filter(source=>agent==='Muse/TxAI'
      ? source.author!=='Muse/TxAI'&&source.author!=='Codex'
      : source.author==='Muse/TxAI')
      .map(source=>`<option value="${escape(source.id)}">${escape(source.author)}: ${escape(source.text)} (${escape(source.id)})</option>`).join('');
    const approvalForm=(id:string,source:string,continuation:string,remembered:boolean,label:string)=>
      `<form method="post"><input type="hidden" name="csrf" value="${csrf}"><input type="hidden" name="id" value="${escape(id)}"><input type="hidden" name="source" value="${escape(source)}"><input type="hidden" name="continuation" value="${escape(continuation)}"><input type="hidden" name="minutes" value="15">${remembered?'<input type="hidden" name="remembered" value="yes">':''}<button name="action" value="approve">${escape(label)}</button></form>`;
    const rows=requests.map(item=>{
      const actions=item.agent==='Muse/TxAI'?'ler a fonte, solicitar e recuperar o par':'ler a solicitação Muse, responder e recuperar o par';
      const info=`<p>Participante declarado: ${escape(item.agent)}. Pedido ${escape(item.id)}. Estado ${escape(item.status)}. Ações: ${actions}. ${item.continuation_id?'Continuação autorizada da resposta '+escape(item.continuation_id)+'. ':''}${item.remembered?'Este cliente pode renovar mandatos curtos até a revogação ou 30 dias sem uso. ':''}Sem publicação ou acesso à Memória Viva. Criado ${escape(item.created_at.toISOString())}; reivindicação até ${escape(item.claim_deadline.toISOString())}.</p>`;
      const relationOptions=relations.filter(relation=>relation.agent===item.agent)
        .map(relation=>`<option value="${escape(relation.id)}">Relação ${escape(relation.subject)}</option>`).join('');
      if(item.status==='pending'&&item.claim_deadline.getTime()>Date.now()){
        const denial=`<form method="post"><input type="hidden" name="csrf" value="${csrf}"><input type="hidden" name="id" value="${escape(item.id)}"><button name="action" value="deny">Negar</button></form>`;
        if(item.agent==='Muse/TxAI'){
          const history=continuations.map(answer=>`<article><p><strong>Continuar este trabalho:</strong> resposta Codex ${escape(answer.text)}. Acesso somente à solicitação Muse e a esta resposta, nesta atividade; sem publicação nem Memória Viva.</p><p>Lembrar este cliente permite renovar mandatos de 15 minutos mediante prova da credencial guardada no próprio navegador, até revogação ou 30 dias sem uso. Outro cliente precisa de nova admissão.</p>${approvalForm(item.id,'inline',answer.id,true,'Aprovar este trabalho e lembrar o cliente')}${approvalForm(item.id,'inline',answer.id,false,'Aprovar este trabalho só por 15 minutos')}</article>`).join('');
          return `<section>${info}<p>Sua aprovação registra automaticamente um Comentário de autorização nesta atividade. Não é preciso enviar outra mensagem.</p>${history}<article><p><strong>Nova solicitação:</strong> permite somente solicitar trabalho nesta atividade, sem acesso ao histórico e sem relação lembrada.</p>${approvalForm(item.id,'inline','new',false,'Aprovar nova solicitação por 15 minutos')}</article>${denial}</section>`;
        }
        return `<section>${info}<form method="post"><input type="hidden" name="csrf" value="${csrf}"><input type="hidden" name="id" value="${escape(item.id)}"><label>Solicitação Muse autorizada <select name="source" required>${sourceOptions(item.agent)}</select></label><label>Relação <select name="relation"><option value="">Nova relação</option>${relationOptions}</select></label><label>Duração inicial <select name="minutes"><option value="15" selected>15 minutos</option><option value="5">5 minutos</option></select></label><button name="action" value="approve">Aprovar este escopo</button><button name="action" value="deny" formnovalidate>Negar</button></form></section>`;
      }
      if(item.status==='approved'&&!item.remembered)return `<section>${info}<form method="post"><input type="hidden" name="csrf" value="${csrf}"><input type="hidden" name="id" value="${escape(item.id)}"><button name="action" value="revoke">Encerrar só este mandato</button></form></section>`;
      return `<section>${info}</section>`;
    }).join('');
    const relationRows=relations.map(relation=>`<li>Participante ${escape(relation.agent)}. Relação ${escape(relation.subject)}.
      <form method="post"><input type="hidden" name="csrf" value="${csrf}"><input type="hidden" name="id" value="${escape(relation.request_id)}"><button name="action" value="revokeRelation">Revogar esta relação e todos os mandatos</button></form></li>`).join('');
    const thread=`/dashboard/projetos/${scope.projectId}/conversa?grupo=${scope.groupId}&atividade=${scope.activityId}`;
    const response=page(`<p>Atividade: <strong>${escape(activityTitle)}</strong>. Nome declarado não comprova fornecedor. Confira o identificador do pedido no cliente real que o iniciou e confira sua fonte antes de conceder acesso. O identificador é apenas correlação, nunca credencial. A aprovação vale apenas para esta atividade; o participante deve reivindicar na mesma sessão.</p><h2>Relações ativas</h2>${relationRows?`<ul>${relationRows}</ul>`:'<p>Sem relações ativas.</p>'}<h2>Pedidos recentes</h2><p><a href="${escape(thread)}">Abrir o fio privado desta atividade</a></p>${rows||'<p>Sem pedidos recentes.</p>'}`);
    response.headers.append('Set-Cookie',`${csrfCookie}=${csrf}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=600`);
    return response;
  }catch(error){return page('<p>Não foi possível conferir os pedidos. Nenhuma decisão foi tomada.</p>',
    error instanceof ActivityError||error instanceof BetaAdmissionError?404:503);}
}

export async function POST(request:Request){
  const scope=browserAdmissionScope();
  if(!scope)return page('<p>Administração indisponível.</p>',404);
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
    return page('<p>Não foi possível confirmar a decisão. Confira o estado antes de repetir.</p><p><a href="'+path+'">Voltar</a></p>',status);
  }
}
