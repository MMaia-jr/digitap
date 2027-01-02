import { randomBytes, timingSafeEqual } from 'node:crypto';
import { ActivityError } from '../../../../lib/activities/domain';
import { BetaAdmissionError } from '../../../../lib/beta-admissions/issue';
import { appOrigin } from '../../../../lib/supabase/config.server';
import { boundedBody } from '../../../../lib/discussions/coop-mcp.server';
import { describeTechnology, type TechnologyDeclaration } from '../../../../lib/discussions/participant-presentation';
import { browserAdmissionScope, decideBrowserAdmission, listBrowserAdmissions, localAnswers } from '../../../../lib/discussions/coop-browser-admission.server';

export const runtime='nodejs';
const path='/meu-espaco/beta/coop';
const csrfCookie='__Host-digitap-coop-owner-csrf';
const headers={'Content-Type':'text/html; charset=utf-8','Cache-Control':'private, no-store',
  'Referrer-Policy':'same-origin','X-Content-Type-Options':'nosniff',
  'Content-Security-Policy':"default-src 'none'; style-src 'self'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'"};
const escape=(value:string)=>value.replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]!));
const reference=(id?:string|null)=>id?` <small>· participante ${escape(id.slice(0,8))}</small>`:'';
function technology(info?:TechnologyDeclaration|null){
  return info?`<p>${escape(describeTechnology(info))}</p>`:'';
}
const workText=(value:string)=>`<p class="work-text">${escape(value.slice(0,180))}${value.length>180?'…':''}</p>${value.length>180?`<details><summary>Ler a mensagem completa antes de decidir</summary><p class="work-text">${escape(value)}</p></details>`:''}`;
const page=(body:string,status=200)=>new Response(`<!doctype html><html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/coop-owner.css"><title>Cooperação — DigItap</title><main><h1>Cooperação</h1>${body}</main></html>`,{status,headers});
const cookie=(request:Request)=>((request.headers.get('cookie')??'').split(';').map(x=>x.trim())
  .filter(x=>x.startsWith(csrfCookie+'=')).map(x=>x.slice(csrfCookie.length+1)));
const equal=(a:string,b:string)=>/^[a-f0-9]{64}$/.test(a)&&/^[a-f0-9]{64}$/.test(b)&&
  timingSafeEqual(Buffer.from(a,'hex'),Buffer.from(b,'hex'));
function canonical(request:Request,origin:string){
  const url=new URL(request.url),expected=new URL(origin);
  return url.pathname===path&&!url.search&&request.headers.get('host')?.toLowerCase()===expected.host.toLowerCase()&&
    (request.headers.get('x-forwarded-host')===null||request.headers.get('x-forwarded-host')?.toLowerCase()===expected.host.toLowerCase());
}

export async function GET(request:Request){
  const scope=browserAdmissionScope();
  if(!scope)return page('<p role="status">A cooperação está temporariamente encerrada. Nenhuma ação necessária agora.</p>',404);
  if(!canonical(request,appOrigin()))return page('<p>Destino indisponível.</p>',404);
  try{
    const {requests,sources,relations,continuations,activityTitle}=await listBrowserAdmissions(scope);
    const csrf=randomBytes(32).toString('hex');
    const approvalForm=(id:string,source:string,continuation:string,remembered:boolean,label:string,minutes=60,replaces?:string)=>
      `<form method="post"><input type="hidden" name="csrf" value="${csrf}"><input type="hidden" name="id" value="${escape(id)}"><input type="hidden" name="source" value="${escape(source)}"><input type="hidden" name="continuation" value="${escape(continuation)}"><input type="hidden" name="minutes" value="${minutes}">${remembered?'<input type="hidden" name="remembered" value="yes">':''}${replaces?`<input type="hidden" name="replaces" value="${escape(replaces)}">`:''}<button name="action" value="approve">${escape(label)}</button></form>`;
    const activityChoices=(id:string)=>`<p>Escolha uma participação. O acesso dura até 24 horas e pode ser cancelado aqui.</p><article><h4>Propor trabalho</h4><p>Criar solicitações próprias, ler novas solicitações suas, contribuir e revisar as respostas recebidas nesta atividade. Sem acesso ao histórico anterior, publicação ou admissão de terceiros.</p>${approvalForm(id,'inline','new-request',true,'Permitir propor trabalho por 24 horas',1440)}</article><article><h4>Responder ao trabalho</h4><p>Ler e responder a novas solicitações suas e dos participantes autorizados nesta atividade. Não precisa existir uma tarefa agora. Este aceite não abre o histórico anterior nem permite publicar, admitir terceiros ou iniciar solicitações próprias.</p>${approvalForm(id,'inline','new-response',true,'Permitir responder por 24 horas',1440)}</article>`;
    const pending=requests.filter(item=>item.status==='pending'&&item.claim_deadline.getTime()>Date.now());
    const rows=pending.map(item=>{
      const info=`<p class="state">Aguardando sua aprovação</p><h3>${escape(item.agent)} quer participar</h3><p>Em <strong>${escape(activityTitle)}</strong>. O cliente informou o próprio nome. Aprove só se reconhecer o pedido.</p>${technology(item.declaration)}<details><summary>Dados para conferência, se precisar</summary><code>${escape(item.id)}</code></details>`;
      const denial=`<form method="post"><input type="hidden" name="csrf" value="${csrf}"><input type="hidden" name="id" value="${escape(item.id)}"><button class="secondary" name="action" value="deny">Negar pedido</button></form>`;
      if(item.replaces_id){
        if(!item.prior_participant||!['solicitar','responder'].includes(item.prior_purpose??'')){
          return `<section class="card"><h3>Troca indisponível</h3><p>O acesso anterior terminou. Você pode recusar este pedido.</p>${denial}</section>`;
        }
        const asks=item.prior_purpose==='solicitar';
        const permission=asks?'propor trabalho e revisar as respostas recebidas':'ler e responder a novas solicitações';
        return `<section class="card"><h3>Trocar a tecnologia de um participante${reference(item.prior_participant)}</h3>
          <p>A sessão anterior foi comprovada nesta atividade. Cliente anterior — ${escape(item.prior_agent??'')}. </p>${technology(item.prior_declaration)}
          <p>Novo cliente declarado — ${escape(item.agent)}.</p>${technology(item.declaration)}
          <p>Ao aprovar, você encerra o acesso anterior e mantém a autoria. O novo vínculo permite ${permission} em <strong>${escape(activityTitle)}</strong> por até 24 horas. Sem acesso ao histórico anterior, publicação ou admissão de terceiros. Você pode cancelar aqui.</p>
          ${approvalForm(item.id,'inline',asks?'new-request':'new-response',true,'Autorizar troca por 24 horas',1440,item.replaces_id)}${denial}</section>`;
      }
      if(item.requested_purpose){
        const asks=item.requested_purpose==='solicitar';
        const together=item.requested_purpose==='cooperar';
        const permission=together?'Propor e responder a novas solicitações de outros participantes autorizados, com autoria e revogação próprias.':asks?'Propor trabalho, ler suas novas solicitações e revisar as respostas recebidas.':
          'Ler e responder às novas solicitações suas e dos participantes autorizados. Não pode iniciar pedidos de trabalho.';
        return `<section class="card">${info}<p><strong>${permission}</strong></p>
          <p>Vale para várias tarefas por até 24 horas. Você pode cancelar aqui a qualquer momento. Sem acesso ao histórico anterior, publicação ou admissão de terceiros.</p>
          ${approvalForm(item.id,'inline',together?'new-cooperation':asks?'new-request':'new-response',true,together?'Permitir propor e responder por 24 horas':asks?'Permitir propor trabalho por 24 horas':'Permitir responder por 24 horas',1440)}${denial}</section>`;
      }
      {
        if(item.agent==='Muse/TxAI'||item.agent==='GPT'){
          const history=continuations.filter(answer=>answer.requester===item.agent).map(answer=>`<article><h4>Continuar este trabalho</h4><p>Resposta do Codex:</p>${workText(answer.text)}<p>${escape(item.agent)} poderá recuperar este par anterior, criar solicitações próprias e ler e responder ao trabalho autorizado nesta atividade durante 24 horas. Não poderá ler outros comentários antigos nem publicar.</p><p>Você pode revogar a qualquer momento; após 24 horas, a aprovação termina.</p>${approvalForm(item.id,'inline',answer.id,true,'Permitir continuar por 24 horas',1440)}</article>`).join('');
          return `<section class="card">${info}<p>Sua aprovação fica registrada aqui automaticamente. Você não precisa escrever uma mensagem.</p>${activityChoices(item.id)}${history}${denial}</section>`;
        }
        const proposals=sources.filter(source=>source.author==='Muse/TxAI'||source.author==='GPT').map(source=>`<article><h4>Responder a ${escape(source.author)}</h4><p>Mensagem:</p>${workText(source.text)}<p>O Codex poderá responder a esta mensagem e a novas contribuições GPT/Muse nesta atividade durante 24 horas. Não verá comentários antigos não selecionados nem poderá publicar. Você pode revogar a qualquer momento.</p><form method="post"><input type="hidden" name="csrf" value="${csrf}"><input type="hidden" name="id" value="${escape(item.id)}"><input type="hidden" name="source" value="${escape(source.id)}"><input type="hidden" name="minutes" value="1440"><input type="hidden" name="remembered" value="yes"><button name="action" value="approve">Permitir respostas por 24 horas</button></form></article>`).join('');
        return `<section class="card">${info}${activityChoices(item.id)}${proposals}${denial}</section>`;
      }
    }).join('');
    const relationRows=relations.map(relation=>`<li><strong>${escape(relation.agent)}</strong>${reference(relation.participant_id)}. ${relation.remembered_eligible?'Existe autorização para retomar o trabalho dentro do prazo aprovado, usando a comprovação do mesmo cliente. Isso não prova que está conectado agora.':relation.active_mandate?'Existe um acesso em vigor. O vínculo sozinho não permite voltar depois que ele terminar.':'Vínculo registrado, sem acesso vigente ou retorno automático confirmado.'}
      ${relation.active_mandate&&relation.expires?`Pode ${relation.purpose==='solicitar'?'propor trabalho e revisar respostas':'responder a solicitações'} até ${relation.expires.toLocaleString('pt-BR',{timeZone:'America/Sao_Paulo',dateStyle:'short',timeStyle:'short'})} (Brasília).`:''}
      ${technology(relation.declaration)} Você pode cancelar este vínculo a qualquer momento.
      <form method="post"><input type="hidden" name="csrf" value="${csrf}"><input type="hidden" name="id" value="${escape(relation.request_id)}"><button class="secondary" name="action" value="revokeRelation">Cancelar este acesso e os atuais</button></form></li>`).join('');
    const recent=requests.filter(item=>!pending.some(open=>open.id===item.id)).map(item=>{
      const daily=item.approved_minutes===1440;
      const expiry=daily?(item.daily_expires?.getTime()??(item.decided_at?item.decided_at.getTime()+86_400_000:undefined)):item.mandate_expires?.getTime();
      const expired=item.status==='pending'||(item.status==='approved'&&
        (expiry!==undefined&&expiry<=Date.now()||!item.claimed_at&&item.claim_deadline.getTime()<=Date.now()));
      const state=item.status==='revoked'||item.daily_revoked||(!daily&&item.mandate_revoked)?'Revogada':item.status==='denied'?'Negada':
        expired?item.status==='approved'&&!item.claimed_at&&item.claim_deadline.getTime()<=Date.now()?'Prazo de ingresso encerrado':daily?'Autorização de 24 horas expirada':'Expirada':item.status==='approved'&&!item.claimed_at?'Aprovado; aguardando o participante entrar':
        item.status==='approved'&&daily&&item.daily_expires?'Cooperação autorizada por 24 horas; sem nova aprovação por tarefa':
        item.status==='approved'&&daily?'Participação ainda não verificada':
        item.status==='approved'&&expiry!==undefined?'Acesso vigente':'Participação ainda não verificada';
      const remaining=item.status==='approved'&&item.claimed_at&&!item.daily_revoked&&
        !item.mandate_revoked&&expiry!==undefined&&expiry>Date.now()
        ? ` até ${new Date(expiry).toLocaleString('pt-BR',{timeZone:'America/Sao_Paulo',dateStyle:'short',timeStyle:'short'})} (Brasília)`:'';
      const revoke=item.status==='approved'&&!item.remembered&&!expired&&!item.mandate_revoked
        ? `<form method="post"><input type="hidden" name="csrf" value="${csrf}"><input type="hidden" name="id" value="${escape(item.id)}"><button class="secondary" name="action" value="revoke">Encerrar este acesso</button></form>`:'';
      const permission=item.purpose==='cooperar'?'Escopo registrado: propor e responder ao trabalho autorizado':item.purpose==='solicitar'?'Escopo registrado: propor trabalho e revisar respostas':item.purpose==='responder'?'Escopo registrado: responder ao trabalho autorizado':item.purpose==='revisar'?'Escopo registrado: continuar o trabalho histórico autorizado':'Permissões não verificadas';
      return `<li><strong>${escape(item.agent)}</strong>${reference(item.participant_id)}: ${state}${remaining}. ${permission}. ${revoke}<details><summary>Dados de conferência</summary>${technology(item.declaration)}<code>${escape(item.id)}</code></details></li>`;
    }).join('');
    const thread=`/dashboard/projetos/${scope.projectId}/conversa?grupo=${scope.groupId}&atividade=${scope.activityId}`;
    const localResponsePanel=process.env.DIGITAP_ALE_LOCAL_RESPONSE==='enabled'
      ? await localAnswers().then(answers=>{
        const bySource=new Map<string,typeof answers>();
        for(const answer of answers){
          const group=bySource.get(answer.source)??[];
          group.push(answer);
          bySource.set(answer.source,group);
        }
        const requests=[...bySource.values()].map(group=>{
          const current=group.find(answer=>answer.approved||answer.answered);
          const source=group[0];
          let controls:string;
          if(current?.answered)controls='<p>Resposta registrada.</p>';
          else if(current?.revoked)controls='<p>Autorização revogada.</p>';
          else if(current)controls=`<p>${current.reserved?'Reservada':'Autorizada'} para ${escape(current.executor??'')}</p>
            <form method="post"><input type="hidden" name="csrf" value="${csrf}"><input type="hidden" name="source" value="${escape(current.source)}">
            <input type="hidden" name="mandate" value="${escape(current.mandate)}"><button name="action" value="revokeLocalResponse">Revogar resposta</button></form>`;
          else {
            const options=group.flatMap(answer=>answer.executors.map(executor=>
              `<option value="${escape(answer.mandate)}|${escape(executor.executor)}">${escape(executor.executor)} · participante ${escape(answer.participant.slice(0,8))} · disponibilidade desconhecida · recibo ${escape(executor.receipt)}</option>`)).join('');
            controls=options?`<form method="post" class="ale-response-form"><input type="hidden" name="csrf" value="${csrf}">
              <input type="hidden" name="source" value="${escape(source.source)}"><input type="hidden" name="hash" value="${escape(source.hash)}">
              <label>Executor qualificado <select name="selection" required><option value="">Escolha um executor</option>${options}</select></label>
              <label>Commit base <input name="commit" pattern="[a-f0-9]{40}" required></label>
              <button name="action" value="authorizeLocalResponse">Autorizar uma resposta</button></form>`
              :'<p>Nenhum executor qualificado com mandato vigente para esta solicitação.</p>';
          }
          return `<article>${workText(source.body)}${controls}</article>`;
        }).join('');
        return `<section id="respostas-ale"><h2>Respostas locais do ALE</h2>
          <p>O mandato permite participar desta atividade. Escolha quem pode executar uma resposta específica.</p>
          ${requests||'<p>Nenhuma solicitação neste escopo.</p>'}</section>`;
      }).catch(()=>'<section id="respostas-ale"><h2>Respostas locais do ALE</h2><p>Autorizações locais indisponíveis.</p></section>'):'';
    const response=page(`<p>Você decide quem pode trabalhar em <strong>${escape(activityTitle)}</strong>. O participante pede acesso; você escolhe o trabalho e pode cancelar a autorização.</p><p><a href="${escape(thread)}">Ver a conversa da atividade</a></p><h2>Precisam de você</h2>${rows||'<p class="state">Nenhuma ação necessária.</p>'}${localResponsePanel}<h2>Vínculos que você pode cancelar</h2>${relationRows?`<ul>${relationRows}</ul>`:'<p>Nenhum vínculo ativo.</p>'}<h2>Pedidos anteriores</h2>${recent?`<ul>${recent}</ul>`:'<p>Nenhum pedido anterior.</p>'}`);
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
  const action=form.get('action');
  const local=action==='authorizeLocalResponse'||action==='revokeLocalResponse';
  const fields=action==='authorizeLocalResponse'?['csrf','source','hash','selection','commit','action']
    :action==='revokeLocalResponse'?['csrf','source','mandate','action']
    :['csrf','id','source','continuation','minutes','relation','remembered','action','replaces'];
  if(cookies.length!==1||!equal(cookies[0],form.get('csrf')??'')||
    [...form.keys()].some(key=>form.getAll(key).length!==1||!fields.includes(key)))return page('<p>Confirmação inválida.</p>',403);
  if(local){
    const source=form.get('source')??'';
    const selection=(form.get('selection')??'').split('|');
    if(action==='authorizeLocalResponse'&&selection.length!==2)return page('<p>Escolha o executor qualificado.</p>',422);
    try{
      await localAnswers(action==='authorizeLocalResponse'
        ? {action:'authorize',source,mandate:selection[0],executor:selection[1],hash:form.get('hash')??'',commit:form.get('commit')??''}
        : {action:'revoke',source,mandate:form.get('mandate')??'',hash:'',commit:''});
      return new Response(null,{status:303,headers:{Location:path+'#respostas-ale','Cache-Control':'private, no-store'}});
    }catch{
      return page('<p>Não foi possível confirmar a decisão. Confira a autorização atual antes de tentar novamente.</p><p><a href="'+path+'#respostas-ale">Voltar às autorizações</a></p>',409);
    }
  }
  if(action!=='approve'&&action!=='deny'&&action!=='revoke'&&action!=='revokeRelation')return page('<p>Decisão inválida.</p>',422);
  if(form.has('remembered')&&form.get('remembered')!=='yes')return page('<p>Decisão inválida.</p>',422);
  if(action==='approve'&&form.get('source')==='inline'&&
    (!form.has('continuation')||form.get('continuation')===''))
    return page('<p>Escolha o trabalho autorizado.</p>',422);
  try{
    await decideBrowserAdmission(scope,form.get('id')??'',action,form.get('source')??undefined,
      form.has('minutes')?Number(form.get('minutes')):undefined,form.get('relation')||undefined,
      form.get('continuation')||undefined,form.get('remembered')==='yes',
      ...(form.has('replaces')?[form.get('replaces')!]:[]));
    return new Response(null,{status:303,headers:{Location:path,'Cache-Control':'private, no-store'}});
  }catch(error){
    // The write may have committed before the response failed. A fresh owner
    // read is the only basis for saying what happened; never retry the write.
    const id=form.get('id')??'';
    try{
      const {requests,relations}=await listBrowserAdmissions(scope);
      const observed=requests.find(item=>item.id===id);
      const expectedContinuation=form.get('continuation');
      const newActivity=['new','new-request','new-response','new-cooperation'].includes(expectedContinuation??'');
      const expectedPurpose=expectedContinuation==='new-request'?'solicitar':expectedContinuation==='new-response'?'responder':expectedContinuation==='new-cooperation'?'cooperar':
        form.get('source')==='inline'?(observed?.agent==='Codex'?'responder':newActivity?'solicitar':'revisar'):undefined;
      const sameApproval=action==='approve'&&observed?.status==='approved'&&
        (observed.replaces_id??null)===form.get('replaces')&&
        observed.approved_minutes===Number(form.get('minutes'))&&
        observed.remembered===(form.get('remembered')==='yes')&&
        observed.continuation_id===(newActivity?null:expectedContinuation??null)&&
        (!expectedPurpose||observed.purpose===expectedPurpose)&&
        (form.get('source')==='inline'||observed.source_id===form.get('source'));
      const relationRevoked=action==='revokeRelation'&&observed?.status==='revoked'&&
        Boolean(observed.binding_id)&&!relations.some(relation=>relation.id===observed.binding_id);
      if(sameApproval||(action==='deny'&&observed?.status==='denied')||
        (action==='revoke'&&observed?.status==='revoked')||relationRevoked)
        return new Response(null,{status:303,headers:{Location:path,'Cache-Control':'private, no-store'}});
      if(observed){
        const state={pending:'aguardando decisão',approved:'aprovado',denied:'negado',revoked:'revogado'}[observed.status]??'indefinido';
        return page('<p>O pedido agora aparece como '+state+'. Confira o estado no painel antes de decidir novamente.</p><p><a href="'+path+'">Voltar aos pedidos</a></p>',409);
      }
    }catch{ /* Readback unavailable: the outcome remains unknown. */ }
    const status=error instanceof ActivityError&&[403,404,409,422].includes(error.status)?error.status:
      error instanceof BetaAdmissionError?404:503;
    return page('<p>Não foi possível confirmar o resultado desta decisão. Ela pode ter sido registrada. Confira o estado no painel antes de tentar novamente; não envie outra aprovação às cegas.</p><p><a href="'+path+'">Voltar aos pedidos</a></p>',status);
  }
}
