import 'server-only';
import { createHmac, timingSafeEqual } from 'node:crypto';
import { boundedBody } from './coop-mcp.server';

type Operate = (authorization: string, input: unknown, mode?: 'operation' | 'authorize') => Promise<unknown>;
/** Select the existing exact regrant, without treating a historical revocation as active. */
export function createWebCooperationOperation(standard: Operate, regrant: Operate,
  permitted: (mandate: string, source: string, requestOperationId: string) => boolean): Operate {
  return async (authorization, input, mode = 'operation') => {
    let selected = standard;
    let grant: unknown;
    try { grant = await standard(authorization, null, 'authorize'); }
    catch {
      const candidate = await regrant(authorization, null, 'authorize') as {
        agent?:string; mandateId?:string; requestId?:string; requestOperationId?:string
      };
      if (candidate.agent !== 'Muse/TxAI' || !candidate.mandateId || !candidate.requestId ||
          !candidate.requestOperationId || !permitted(candidate.mandateId, candidate.requestId,
            candidate.requestOperationId)) throw Error('REGRANT_NOT_AUTHORIZED');
      selected = regrant; grant = candidate;
    }
    return mode === 'authorize' ? grant : selected(authorization, input);
  };
}

const escape = (value: string) => value.replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]!));
const headers = {
  'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'private, no-store',
  'Referrer-Policy': 'no-referrer', 'X-Content-Type-Options': 'nosniff',
  'Content-Security-Policy': "default-src 'none'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'",
};
const page = (body: string, status = 200) => new Response(`<!doctype html><html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Participação autorizada — DigItap</title><main><h1>Participação autorizada</h1>${body}</main></html>`, { status, headers });
const cookieName = '__Secure-digitap-coop';
const csrf = (credential: string, origin: string) => createHmac('sha256', credential).update('coop-web:' + origin).digest('hex');
const equal = (a: string, b: string) => /^[a-f0-9]{64}$/.test(a) && /^[a-f0-9]{64}$/.test(b) && timingSafeEqual(Buffer.from(a, 'hex'), Buffer.from(b, 'hex'));
const entry = `<p>Use sua concessão individual vigente. A autoria e o escopo serão conferidos pelo DigItap.</p><form method="post"><label>Credencial individual <input type="password" name="credential" required autocomplete="off"></label><input type="hidden" name="action" value="read"><button>Ler solicitação autorizada</button></form>`;

/** HTML transport only: no identity issuer, session store or alternate persistence. */
export function createCooperationWeb(operate: Operate, origin: string) {
  const expected = new URL(origin);
  return async (request: Request) => {
    const url = new URL(request.url);
    const host = request.headers.get('host');
    const forwardedHost = request.headers.get('x-forwarded-host');
    const forwardedProto = request.headers.get('x-forwarded-proto');
    if (url.origin !== expected.origin || url.search || !host || host.toLowerCase() !== expected.host.toLowerCase() ||
        (forwardedHost !== null && forwardedHost.toLowerCase() !== expected.host.toLowerCase()) ||
        (forwardedProto !== null && forwardedProto.toLowerCase() !== expected.protocol.slice(0, -1))) {
      return page('<p>Destino indisponível.</p>', 404);
    }
    // GET and previews never authenticate, consume a credential or mutate state.
    if (request.method === 'GET') {
      const found = (request.headers.get('cookie') ?? '').split(';').map(item => item.trim())
        .filter(item => item.startsWith(cookieName + '='));
      const saved = found.length === 1 ? found[0].slice(cookieName.length + 1) : '';
      return page(/^[a-f0-9]{64}$/.test(saved)
        ? `<p>Há uma concessão neste navegador. O DigItap verificará sua validade no próximo passo.</p><form method="post"><input type="hidden" name="csrf" value="${csrf(saved, origin)}"><button name="action" value="read">Retomar solicitação</button><button name="action" value="recover">Recuperar contribuições</button></form>` : entry);
    }
    if (request.method !== 'POST') return page('<p>Método indisponível.</p>', 405);
    if (!(request.headers.get('cookie') ?? '').includes(cookieName + '=') &&
      (request.headers.get('origin') !== origin || request.headers.get('sec-fetch-site') === 'cross-site'))
      return page('<p>Origem não autorizada.</p>', 403);
    if (request.headers.get('content-type')?.split(';')[0] !== 'application/x-www-form-urlencoded') return page('<p>Formato indisponível.</p>', 415);
    let raw: string | null;
    try { raw = await boundedBody(request.body, AbortSignal.any([request.signal, AbortSignal.timeout(8000)]), 32768); }
    catch { return page('<p>Não foi possível ler o pedido. Nenhuma operação foi iniciada.</p>', 422); }
    if (raw === null) return page('<p>Pedido incompleto ou excede o limite. Nenhuma operação foi iniciada.</p>', 413);
    const form = new URLSearchParams(raw);
    if ([...form.keys()].some(key => form.getAll(key).length !== 1)) return page('<p>Pedido inválido.</p>', 422);
    const cookieValues = (request.headers.get('cookie') ?? '').split(';').map(item => item.trim())
      .filter(item => item.startsWith(cookieName + '='));
    if (cookieValues.length > 1) return page('<p>Sessão inválida.</p>', 401);
    const session = cookieValues[0]?.slice(cookieName.length + 1);
    const sessionBased = Boolean(session && !form.get('credential'));
    // The admitted browser already proved control of a Strict cookie and the
    // form token. Some clients rewrite/omit Origin on its subsequent POST.
    // A newly supplied bearer still requires the exact canonical Origin.
    if (!sessionBased && (request.headers.get('origin') !== origin ||
      request.headers.get('sec-fetch-site') === 'cross-site')) return page('<p>Origem não autorizada.</p>', 403);
    const credential = form.get('credential') || session || '';
    if (session && !form.get('credential') && !equal(form.get('csrf') ?? '', csrf(session, origin))) {
      return page('<p>Confirmação da sessão indisponível.</p>', 403);
    }
    if (!/^[a-f0-9]{64}$/.test(credential)) return page('<p>Concessão indisponível.</p>', 401);
    const authorization = `Bearer ${credential}`;
    const recoveryForm = () => `<form method="post"><input type="hidden" name="csrf" value="${csrf(credential, origin)}"><label>Credencial individual, se a sessão não foi mantida <input type="password" name="credential" autocomplete="off"></label><label>Texto preservado <textarea name="text" required>${escape(form.get('text') ?? '')}</textarea></label><input type="hidden" name="commit" value="${escape(form.get('commit') ?? '')}"><button name="action" value="confirm">Conferir gravação sem reenviar</button><button name="action" value="read" formnovalidate>Recuperar solicitação</button></form>`;
    let verifiedGrant = false;
    try {
      // Server resolves identity; no caller-supplied author or subject is accepted.
      const grant = await operate(authorization, null, 'authorize') as { agent?: string; requestId?: string; issuer?: string; subject?: string; expiresAt?: string };
      if (!grant.agent || !grant.issuer || !grant.subject || !grant.requestId) throw Error('BOUND_IDENTITY_REQUIRED');
      verifiedGrant = true;
      const action = form.get('action');
      const input = action === 'read' ? { action: 'read' } : action === 'recover' ? {action:'recover'} : action === 'contribute' || action === 'confirm' ? {
        action, request: { id: grant.requestId, version: 1 }, text: form.get('text'), commit: form.get('commit'),
      } : null;
      if (!input) return page('<p>Operação inválida.</p>', 422);
      const result = await operate(authorization, input);
      // Never echo credential into response, hidden fields, links or receipt.
      const confirmation = action === 'confirm' && result && typeof result === 'object' && 'status' in result
        ? result as {status:string;entryId?:string} : null;
      const labels:Record<string,string> = {
        CONFIRMADA:'Contribuição confirmada. O registro já estava salvo.',
        AUSENTE:'Nenhuma contribuição deste mandato foi encontrada. Nada foi reenviado.',
        DIVERGENTE:'Este mandato contém uma contribuição diferente. Nada foi reenviado.',
        INDETERMINADA:'Não foi possível determinar o resultado. Nada foi reenviado.',
      };
      const receipt = confirmation && labels[confirmation.status]
        ? `<p role="status">${labels[confirmation.status]}${confirmation.status === 'CONFIRMADA' && confirmation.entryId ? ` Recibo: <code>${escape(confirmation.entryId)}</code>.` : ''}</p>`
        : `<pre>${escape(JSON.stringify(result, null, 2))}</pre>`;
      const response = page(`<p>Identidade conferida: ${escape(grant.agent)}</p>${receipt}<form method="post"><input type="hidden" name="csrf" value="${csrf(credential, origin)}"><label>Contribuição <textarea name="text" maxlength="3800" required>${escape(form.get('text') ?? '')}</textarea></label><label>Referência da versão utilizada <input name="commit" pattern="[a-f0-9]{40}" required value="${escape(form.get('commit') ?? '')}"></label><button name="action" value="contribute">Registrar contribuição</button><button name="action" value="confirm">Confirmar gravação sem reenviar</button><button name="action" value="read" formnovalidate>Recuperar solicitação</button><button name="action" value="recover" formnovalidate>Recuperar par autorizado</button></form><p>Se a resposta for incerta, confirme a gravação antes de repetir o envio. A sessão exige cookies; se este cliente não os mantiver, interrompa e preserve o recibo.</p>`, confirmation?.status === 'INDETERMINADA' ? 503 : 200);
      const remaining = grant.expiresAt ? Math.floor((Date.parse(grant.expiresAt) - Date.now()) / 1000) : 0;
      if (remaining > 0 && Number.isFinite(remaining) && origin.startsWith('https://')) {
        response.headers.append('Set-Cookie', `${cookieName}=${credential}; Path=/api/beta/codex; HttpOnly; Secure; SameSite=Strict; Max-Age=${Math.min(grant.agent === 'Codex' ? 28800 : 3600, remaining)}`);
      }
      return response;
    } catch (error) {
      const status = error && typeof error === 'object' && 'status' in error &&
        typeof error.status === 'number' && [401,403,404,409,422].includes(error.status) ? error.status : 503;
      const message = form.get('action') === 'confirm' && status === 503 && verifiedGrant
        ? 'INDETERMINADA: não foi possível verificar a gravação. Nada foi reenviado.'
        : status === 404 ? 'Concessão ou escopo indisponível.'
        : 'Não foi possível confirmar a operação. Confira a gravação antes de repetir. O texto abaixo é um rascunho, não prova de persistência.';
      return page(`<p role="status">${message}</p>` + recoveryForm(), status);
    }
  };
}
