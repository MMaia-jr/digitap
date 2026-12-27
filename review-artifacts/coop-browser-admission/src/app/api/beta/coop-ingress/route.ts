import { randomBytes } from 'node:crypto';
import { ActivityError } from '../../../../lib/activities/domain';
import { appOrigin } from '../../../../lib/supabase/config.server';
import { boundedBody } from '../../../../lib/discussions/coop-mcp.server';
import { browserAdmissionScope, browserAdmissionStatus, claimBrowserAdmission,
  requestBrowserAdmission, type BrowserAgent } from '../../../../lib/discussions/coop-browser-admission.server';

export const runtime = 'nodejs';
const cookieName = '__Host-digitap-coop-pending';
const coopCookie = '__Secure-digitap-coop';
const headers = {'Content-Type':'text/html; charset=utf-8','Cache-Control':'private, no-store',
  'Referrer-Policy':'no-referrer','X-Content-Type-Options':'nosniff',
  'Content-Security-Policy':"default-src 'none'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'"};
const escape = (value:string) => value.replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]!));
const page = (body:string,status=200) => new Response(`<!doctype html><html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Ingresso cooperativo — DigItap</title><main><h1>Ingresso cooperativo</h1>${body}</main></html>`,{status,headers});
const values = (request:Request,name:string) => (request.headers.get('cookie')??'').split(';').map(x=>x.trim())
  .filter(x=>x.startsWith(name+'=')).map(x=>x.slice(name.length+1));
const entry = `<p>Solicitar ingresso não concede acesso. O titular decide no DigItap; nome declarado não prova identidade do fornecedor.</p><form method="post"><label>Participante solicitado <select name="agent"><option>Muse/TxAI</option><option>Codex</option></select></label><button name="action" value="request">Solicitar ingresso</button></form>`;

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
  const cookies=values(request,cookieName);
  if(cookies.length>1)return page('<p>Sessão inválida.</p>',401);
  if(cookies.length===0)return page(entry);
  try {
    const state=await browserAdmissionStatus(scope,cookies[0]);
    if(state.status==='unavailable')return page(entry);
    if(state.status==='denied'||state.status==='revoked')return page(`<p>Pedido ${escape(state.id)}: ${escape(state.status)}. Este pedido não concede acesso.</p>${entry}`);
    const action=state.status==='approved'?'claim':'status';
    return page(`<p>Pedido ${escape(state.id)}: ${escape(state.status)}. A autorização, se concedida, vale apenas para esta sessão.</p><form method="post"><button name="action" value="${action}">${action==='claim'?'Reivindicar concessão':'Conferir estado'}</button></form>`);
  } catch {return page('<p>Não foi possível conferir o pedido.</p>',503);}
}

export async function POST(request:Request) {
  const scope=browserAdmissionScope();
  if(!scope)return page('<p>Entrada indisponível.</p>',404);
  const origin=appOrigin();
  if(!canonical(request,origin)||request.headers.get('origin')!==origin||
    request.headers.get('sec-fetch-site')==='cross-site')return page('<p>Origem não autorizada.</p>',403);
  if(request.headers.get('content-type')?.split(';')[0]!=='application/x-www-form-urlencoded')return page('<p>Formato indisponível.</p>',415);
  let raw:string|null;
  try{raw=await boundedBody(request.body,AbortSignal.any([request.signal,AbortSignal.timeout(8000)]),2048);}
  catch{return page('<p>Pedido incompleto.</p>',422);}
  if(raw===null)return page('<p>Pedido excessivo.</p>',413);
  const form=new URLSearchParams(raw);
  if([...form.keys()].some(key=>form.getAll(key).length!==1||!['action','agent'].includes(key)))return page('<p>Pedido inválido.</p>',422);
  const action=form.get('action');
  const cookies=values(request,cookieName);
  if(cookies.length>1)return page('<p>Sessão inválida.</p>',401);
  try{
    if(action==='request'){
      const agent=form.get('agent');
      if(agent!=='Muse/TxAI'&&agent!=='Codex')return page('<p>Participante indisponível.</p>',422);
      if(cookies.length===1){
        const previous=await browserAdmissionStatus(scope,cookies[0]);
        if(previous.status==='pending'&&previous.agent===agent)return page(`<p>Pedido ${escape(previous.id)} continua pendente. Confira a decisão nesta sessão.</p><form method="post"><button name="action" value="status">Conferir decisão</button></form>`,202);
        if(previous.status==='approved')return page('<p>Há uma concessão aprovada nesta sessão. Reivindique-a antes de iniciar outro pedido.</p><form method="post"><button name="action" value="claim">Reivindicar concessão</button></form>',409);
      }
      const secret=randomBytes(32).toString('hex');
      const result=await requestBrowserAdmission(scope,agent as BrowserAgent,secret);
      const response=page(`<p>Pedido ${escape(result.id)} pendente. Este número serve para correlação; não é credencial nem prova de identidade. Aguarde a decisão do titular nesta mesma sessão.</p><form method="post"><button name="action" value="status">Conferir decisão</button></form>`,202);
      response.headers.append('Set-Cookie',`${cookieName}=${secret}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=600`);
      return response;
    }
    if(action==='status'||action==='claim'){
      if(form.has('agent')||!cookies.length)return page('<p>Sessão indisponível.</p>',401);
      const state=await browserAdmissionStatus(scope,cookies[0]);
      if(state.status==='unavailable')return page('<p>Pedido expirado ou indisponível.</p>',404);
      if(action==='status'||state.status!=='approved')return page(`<p>Pedido ${escape(state.id)}: ${escape(state.status)}.</p><form method="post"><button name="action" value="status">Conferir novamente</button>${state.status==='approved'?'<button name="action" value="claim">Reivindicar concessão</button>':''}</form>`);
      const grant=await claimBrowserAdmission(scope,cookies[0]);
      const remaining=Math.floor((Date.parse(grant.expiresAt)-Date.now())/1000);
      if(remaining<1)return page('<p>Concessão expirada.</p>',404);
      const response=page(`<p>Concessão individual ativa para ${escape(grant.agent)}. Abra a participação autorizada para ler a solicitação.</p><p><a href="/api/beta/codex">Participar no DigItap</a></p>`);
      response.headers.append('Set-Cookie',`${coopCookie}=${cookies[0]}; Path=/api/beta/codex; HttpOnly; Secure; SameSite=Strict; Max-Age=${Math.min(3600,remaining)}`);
      return response;
    }
    return page('<p>Operação inválida.</p>',422);
  }catch(error){
    const status=error instanceof ActivityError&&[401,403,404,409,422,429].includes(error.status)?error.status:503;
    return page('<p>Não foi possível concluir esta operação. Confira o estado antes de repetir.</p>',status);
  }
}
