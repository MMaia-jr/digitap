import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';
import { ActivityError } from '../../../../lib/activities/domain';
import { appOrigin } from '../../../../lib/supabase/config.server';
import { boundedBody } from '../../../../lib/discussions/coop-mcp.server';
import { browserAdmissionScope, browserAdmissionStatus, claimBrowserAdmission,
  rememberedBrowserStatus, renewBrowserAdmission, requestBrowserAdmission,
  type BrowserAgent } from '../../../../lib/discussions/coop-browser-admission.server';

export const runtime = 'nodejs';
const cookieName = '__Host-digitap-coop-pending';
const coopCookie = '__Secure-digitap-coop';
const rememberedCookie = '__Host-digitap-coop-remember';
const invitationSeconds = 7200;
const headers = {'Content-Type':'text/html; charset=utf-8','Cache-Control':'private, no-store',
  'Referrer-Policy':'same-origin','X-Content-Type-Options':'nosniff',
  'Content-Security-Policy':"default-src 'none'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'"};
const escape = (value:string) => value.replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]!));
const page = (body:string,status=200) => new Response(`<!doctype html><html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Ingresso cooperativo — DigItap</title><main><h1>Ingresso cooperativo</h1>${body}</main></html>`,{status,headers});
const values = (request:Request,name:string) => (request.headers.get('cookie')??'').split(';').map(x=>x.trim())
  .filter(x=>x.startsWith(name+'=')).map(x=>x.slice(name.length+1));
const csrf = (secret:string) => createHash('sha256').update('coop-browser-form:').update(secret).digest('hex');
const tokenField = (secret:string) => `<input type="hidden" name="csrf" value="${csrf(secret)}">`;
const renew = (response:Response,secret:string) => {
  response.headers.append('Set-Cookie',`${cookieName}=${secret}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=${invitationSeconds}`);
  return response;
};
const labelFields=['provider','model','version','environment'];
const entry = (secret:string,replace:boolean) => `<p>Solicitar ingresso não concede acesso. O titular decide no DigItap; nome declarado não prova identidade do fornecedor.</p><form method="post">${tokenField(secret)}<label>Cliente <select name="agent"><option>Muse/TxAI</option><option>GPT</option><option>Codex</option><option value="declarado">Outro / declarado</option></select></label><details><summary>Tecnologia declarada</summary><p>Use apenas rótulos técnicos. Não inclua segredos ou dados pessoais. Fornecedor, modelo e versão podem acompanhar a autoria na atividade.</p><label>Fornecedor <input name="provider" maxlength="64"></label><label>Modelo <input name="model" maxlength="64"></label><label>Versão <input name="version" maxlength="64"></label><label>Ambiente <input name="environment" maxlength="64"></label></details><button name="action" value="${replace?'replace':'request'}">${replace?'Solicitar troca de tecnologia':'Solicitar ingresso'}</button></form>`;
function freshEntry(message='',replace=false) {
  const secret=randomBytes(32).toString('hex');
  const response=page(`${message}${entry(secret,replace)}`);
  response.headers.append('Set-Cookie',`${cookieName}=${secret}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=${invitationSeconds}`);
  return response;
}
function freshRenewal() {
  const secret=randomBytes(32).toString('hex');
  const response=page(`<p>Este cliente tem uma relação autorizada. Confirme para receber um mandato curto na mesma atividade, sem novo pedido ao titular.</p><form method="post">${tokenField(secret)}<button name="action" value="renew">Continuar trabalho</button></form>`);
  return renew(response,secret);
}

function canonical(request:Request,origin:string) {
  const target=new URL(request.url),expected=new URL(origin);
  return target.origin===expected.origin&&!target.search&&
    request.headers.get('host')?.toLowerCase()===expected.host.toLowerCase()&&
    (request.headers.get('x-forwarded-host')===null||request.headers.get('x-forwarded-host')?.toLowerCase()===expected.host.toLowerCase())&&
    (request.headers.get('x-forwarded-proto')===null||request.headers.get('x-forwarded-proto')===expected.protocol.slice(0,-1));
}

export async function GET(request:Request) {
  const scope=browserAdmissionScope();
  if(!scope)return page('<p>Entrada indisponível.</p>',404);
  const origin=appOrigin();
  if(!canonical(request,origin))return page('<p>Destino indisponível.</p>',404);
  const remembered=values(request,rememberedCookie);
  const replacing=request.headers.get('x-digitap-coop-replace')==='1';
  if(replacing&&remembered.length!==1)return page('<p>É necessário comprovar o acesso anterior.</p>',401);
  if(remembered.length>1)return page('<p>Sessão inválida.</p>',401);
  if(remembered.length===1) {
    if(!/^[a-f0-9]{64}$/.test(remembered[0]))return page('<p>Sessão inválida.</p>',401);
    try {
      const status=await rememberedBrowserStatus(scope,remembered[0]);
      // Approval retires the old relation before the replacement is claimed.
      // Preserve the pending cookie across a restart, including a lost response.
      if(replacing||!status){
        const pending=values(request,cookieName);
        if(pending.length>1)return page('<p>Sessão inválida.</p>',401);
        if(pending.length===1){
          if(!/^[a-f0-9]{64}$/.test(pending[0]))return page('<p>Sessão inválida.</p>',401);
          const existing=await browserAdmissionStatus(scope,pending[0]);
          if(existing.status==='approved'&&existing.replacing&&!status)
            return page(`<p>Pedido ${escape(existing.id)}: approved.</p><form method="post">${tokenField(pending[0])}<button name="action" value="claim">Continuar com a troca aprovada</button></form>`);
          if(existing.status==='pending'&&existing.replacing&&status&&status.daily)
            return page(`<p>Pedido ${escape(existing.id)}: pending.</p><form method="post">${tokenField(pending[0])}<button name="action" value="status">Conferir decisão</button></form>`);
        }
      }
      if(replacing){
        if(!status||!status.daily)return page('<p>A troca exige autorização diária vigente.</p>',404);
        return freshEntry('<p>Informe a nova tecnologia. A troca depende de nova decisão do titular e encerra o acesso anterior.</p>',true);
      }
      if(status&&status.daily)return page('<p>Sua autorização de cooperação está vigente. A mesma sessão permite várias tarefas nesta atividade, sem renovar o acesso a cada operação.</p><p>Use o contrato HTTP diário do DigItap para listar, criar, ler e confirmar o trabalho autorizado.</p>');
      if(status)return freshRenewal();
      const response=freshEntry('<p>A relação deste cliente terminou. É necessário novo ingresso.</p>');
      response.headers.append('Set-Cookie',`${rememberedCookie}=; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=0`);
      return response;
    }catch{return page('<p>Não foi possível conferir a relação.</p>',503);}
  }
  const cookies=values(request,cookieName);
  if(cookies.length>1)return page('<p>Sessão inválida.</p>',401);
  if(cookies.length===0)return freshEntry();
  if(!/^[a-f0-9]{64}$/.test(cookies[0]))return page('<p>Sessão inválida.</p>',401);
  try {
    const state=await browserAdmissionStatus(scope,cookies[0]);
    if(state.status==='unavailable')return freshEntry();
    if(state.status==='denied'||state.status==='revoked')return freshEntry(`<p>Pedido ${escape(state.id)}: ${escape(state.status)}. Este pedido não concede acesso.</p>`);
    const action=state.status==='approved'?'claim':'status';
    return page(`<p>Pedido ${escape(state.id)}: ${escape(state.status)}. A autorização, se concedida, vale apenas para esta sessão.</p><form method="post">${tokenField(cookies[0])}<button name="action" value="${action}">${action==='claim'?'Reivindicar concessão':'Conferir estado'}</button></form>`);
  } catch {return page('<p>Não foi possível conferir o pedido.</p>',503);}
}

export async function POST(request:Request) {
  const scope=browserAdmissionScope();
  if(!scope)return page('<p>Entrada indisponível.</p>',404);
  const origin=appOrigin();
  if(!canonical(request,origin))return page('<p>Destino não autorizado.</p>',403);
  if(request.headers.get('content-type')?.split(';')[0]!=='application/x-www-form-urlencoded')return page('<p>Formato indisponível.</p>',415);
  let raw:string|null;
  try{raw=await boundedBody(request.body,AbortSignal.any([request.signal,AbortSignal.timeout(8000)]),2048);}
  catch{return page('<p>Pedido incompleto.</p>',422);}
  if(raw===null)return page('<p>Pedido excessivo.</p>',413);
  const form=new URLSearchParams(raw);
  const action=form.get('action');
  const admission=action==='request'||action==='replace';
  const allowed=admission?['action','agent','csrf','purpose',...labelFields]:['action','csrf'];
  if([...form.keys()].some(key=>form.getAll(key).length!==1||!allowed.includes(key)))return page('<p>Pedido inválido.</p>',422);
  const cookies=values(request,cookieName);
  if(cookies.length!==1||!/^[a-f0-9]{64}$/.test(cookies[0]))return page('<p>Sessão inválida.</p>',401);
  const supplied=form.get('csrf');
  const expected=csrf(cookies[0]);
  // Some browser clients omit or rewrite Origin. The canonical host plus the
  // first-party Strict cookie and unreadable form token remain mandatory.
  if(!supplied||!/^[a-f0-9]{64}$/.test(supplied)||
    !timingSafeEqual(Buffer.from(supplied,'hex'),Buffer.from(expected,'hex')))
    return page('<p>Confirmação da sessão inválida.</p>',403);
  try{
    if(action==='renew'){
      if(form.has('agent'))return page('<p>Pedido inválido.</p>',422);
      const remembered=values(request,rememberedCookie);
      if(remembered.length!==1)return page('<p>Relação indisponível.</p>',401);
      const grant=await renewBrowserAdmission(scope,remembered[0],cookies[0]);
      const remaining=Math.floor((Date.parse(grant.expiresAt)-Date.now())/1000);
      if(remaining<1)return page('<p>Concessão expirada.</p>',404);
      const response=page(grant.daily
        ? `<p>Cooperação ativa para ${escape(grant.agent)} nesta atividade até ${escape(grant.expiresAt)}. A sessão HTTP continua válida sem renovação manual.</p>`
        : `<p>Mandato curto ativo para ${escape(grant.agent)} nesta atividade.</p><p><a href="/api/beta/codex">Participar no DigItap</a></p>`);
      if(!grant.daily)response.headers.append('Set-Cookie',`${coopCookie}=${cookies[0]}; Path=/api/beta/codex; HttpOnly; Secure; SameSite=Strict; Max-Age=${Math.min(86400,remaining)}`);
      response.headers.append('Set-Cookie',`${rememberedCookie}=${remembered[0]}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=${grant.daily?Math.min(86400,remaining):2592000}`);
      return response;
    }
    if(admission){
      const agent=form.get('agent');
      const known=agent==='Muse/TxAI'||agent==='GPT'||agent==='Codex';
      const declarado=agent==='declarado'&&Object.keys(Object.fromEntries([...form].filter(([k,v])=>labelFields.includes(k)&&v!==''))).length>0;
      if(!known&&!declarado)return page('<p>Participante indisponível.</p>',422);
      const declaredAll=Object.fromEntries([...form].filter(([key,value])=>labelFields.includes(key)&&value!==''));
      const declaration = agent==='declarado'
        ? Object.keys(declaredAll).length===4 && ['provider','model','version','environment'].every(k=>declaredAll[k])
          ? declaredAll : null
        : declaredAll;
      if(agent==='declarado'&&!declaration)return page('<p>Declaração incompleta: informe fornecedor, modelo, versão e ambiente.</p>',422);
      const declared=declaration!==null&&Object.keys(declaration).length>0;
      const purpose=form.get('purpose')??undefined;
      const remembered=values(request,rememberedCookie);
      if(action==='replace'&&(!declared||remembered.length!==1))return page('<p>Troca indisponível. Confira o vínculo e a tecnologia.</p>',401);
      if(action==='request'&&remembered.length)return page('<p>Confira o acesso deste cliente antes de pedir outro ingresso.</p>',409);
      const previous=await browserAdmissionStatus(scope,cookies[0]);
      if(previous.status==='pending'&&previous.agent===agent&&purpose===undefined&&!declared&&!previous.hasDeclaration)return renew(page(`<p>Pedido ${escape(previous.id)} continua pendente. Confira a decisão nesta sessão.</p><form method="post">${tokenField(cookies[0])}<button name="action" value="status">Conferir decisão</button></form>`,202),cookies[0]);
      if(previous.status==='approved')return page(`<p>Há uma concessão aprovada nesta sessão. Reivindique-a antes de iniciar outro pedido.</p><form method="post">${tokenField(cookies[0])}<button name="action" value="claim">Reivindicar concessão</button></form>`,409);
      if(previous.status!=='unavailable'&&previous.status!=='pending')return page('<p>Recarregue a entrada antes de solicitar outro ingresso.</p>',409);
      const result=declared||purpose!==undefined
        ?await requestBrowserAdmission(scope,agent,cookies[0],{declaration:declared?declaration:undefined,purpose,
          replaceSecret:action==='replace'?remembered[0]:undefined})
        :await requestBrowserAdmission(scope,agent as BrowserAgent,cookies[0]);
      return renew(page(`<p>Pedido ${escape(result.id)} pendente. Este número serve para correlação; não é credencial nem prova de identidade. Aguarde a decisão do titular nesta mesma sessão.</p><form method="post">${tokenField(cookies[0])}<button name="action" value="status">Conferir decisão</button></form>`,202),cookies[0]);
    }
    if(action==='status'||action==='claim'){
      if(form.has('agent'))return page('<p>Sessão indisponível.</p>',401);
      const state=await browserAdmissionStatus(scope,cookies[0]);
      if(state.status==='unavailable')return page('<p>Pedido expirado ou indisponível.</p>',404);
      if(action==='status'||state.status!=='approved')return page(`<p>Pedido ${escape(state.id)}: ${escape(state.status)}.</p><form method="post">${tokenField(cookies[0])}<button name="action" value="status">Conferir novamente</button>${state.status==='approved'?'<button name="action" value="claim">Reivindicar concessão</button>':''}</form>`);
      const grant=await claimBrowserAdmission(scope,cookies[0]);
      const remaining=Math.floor((Date.parse(grant.expiresAt)-Date.now())/1000);
      if(remaining<1)return page('<p>Concessão expirada.</p>',404);
      const response=page(grant.daily
        ? `<p>Cooperação ativa para ${escape(grant.agent)} nesta atividade até ${escape(grant.expiresAt)}. Use esta mesma sessão no contrato HTTP diário; nenhuma renovação manual é necessária.</p>`
        : `<p>Concessão individual ativa para ${escape(grant.agent)}. Abra a participação autorizada para ler a solicitação.</p><p><a href="/api/beta/codex">Participar no DigItap</a></p>`);
      if(!grant.daily)response.headers.append('Set-Cookie',`${coopCookie}=${cookies[0]}; Path=/api/beta/codex; HttpOnly; Secure; SameSite=Strict; Max-Age=${Math.min(86400,remaining)}`);
      if(grant.rememberedSecret)response.headers.append('Set-Cookie',`${rememberedCookie}=${grant.rememberedSecret}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=${grant.daily?Math.min(86400,remaining):2592000}`);
      return response;
    }
    return page('<p>Operação inválida.</p>',422);
  }catch(error){
    const status=error instanceof ActivityError&&[401,403,404,409,422,429].includes(error.status)?error.status:503;
    return page('<p>Não foi possível concluir esta operação. Confira o estado antes de repetir.</p>',status);
  }
}
