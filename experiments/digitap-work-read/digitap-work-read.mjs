import { randomUUID } from 'node:crypto';

const isResponse = (message, id) => message.id === id && message.jsonrpc === '2.0';

async function responseFor(response, id) {
  const mediaType = response.headers.get('content-type')?.split(';')[0];
  if (mediaType === 'application/json') return response.json();
  if (mediaType !== 'text/event-stream' || !response.body) return;

  const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
  let buffer = '';
  let received = 0;
  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) return;
      received += value.length;
      if (received > 262144) throw new Error('Resposta SSE excede o limite da prova');
      buffer += value;
      const frames = buffer.split(/\r?\n\r?\n/);
      buffer = frames.pop();
      for (const frame of frames) {
        const data = frame.split(/\r?\n/).filter(line => line.startsWith('data:'))
          .map(line => line.slice(5).replace(/^ /, '')).join('\n');
        if (!data) continue;
        const message = JSON.parse(data);
        if (isResponse(message, id)) return message;
      }
    }
  } finally {
    await reader.cancel().catch(() => {});
  }
}

/** The approved client supplies send, including protected auth and redirect rejection.
 * The probe never handles access material, accepts no task ID and returns no task body.
 */
export async function verifyTeamRead(send) {
  let sessionId;
  let version = '2025-03-26';
  async function request(method, params, notification = false) {
    const id = notification ? undefined : randomUUID();
    const response = await send({
      headers: { accept: 'application/json, text/event-stream', 'content-type': 'application/json',
        'mcp-protocol-version': version, ...(sessionId ? { 'mcp-session-id': sessionId } : {}) },
      body: JSON.stringify({ jsonrpc: '2.0', id, method, params }),
      redirect: 'error'
    });
    if (!response.ok || response.redirected) throw new Error('Transporte MCP recusado');
    if (notification) {
      if (response.status !== 202 && response.status !== 204) throw new Error('Notificação MCP recusada');
      return;
    }
    if (method === 'initialize') sessionId = response.headers.get('mcp-session-id');
    const message = await responseFor(response, id);
    if (!message || !isResponse(message, id) || message.error || !Object.hasOwn(message, 'result')) {
      throw new Error('Resposta MCP ausente ou rejeitada');
    }
    return message.result;
  }

  const init = await request('initialize', {
    protocolVersion: version, capabilities: {}, clientInfo: { name: 'digitap-work-read-probe', version: '1.0' }
  });
  if (!/^\d{4}-\d{2}-\d{2}$/.test(init.protocolVersion)) throw new Error('Versão MCP ausente');
  version = init.protocolVersion;
  await request('notifications/initialized', undefined, true);
  const { tools, nextCursor } = await request('tools/list', {});
  if (nextCursor || tools?.length !== 1 || tools[0].name !== 'read_team_task'
      || tools[0].annotations?.readOnlyHint !== true) {
    throw new Error('Escopo de leitura inesperado');
  }
  const reply = await request('tools/call', { name: tools[0].name, arguments: {} });
  if (reply.isError || !(reply.structuredContent || reply.content?.length)) {
    throw new Error('Leitura de tarefa indisponível');
  }
  return { operation: tools[0].name, protocolVersion: version, resultReceived: true };
}
