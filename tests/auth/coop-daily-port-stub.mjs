import http from 'node:http';
import { createHash, randomBytes } from 'node:crypto';

const first = '11111111-1111-4111-8111-111111111111';
const second = '55555555-5555-4555-8555-555555555555';
const participantId = process.env.STUB_PARTICIPANT_ID || '33333333-3333-4333-8333-333333333333';
const mandateId = process.env.STUB_MANDATE_ID || '44444444-4444-4444-8444-444444444444';
const activityId = '77777777-7777-4777-8777-777777777777';
const projectId = '88888888-8888-4888-8888-888888888888';
const groupId = '99999999-9999-4999-9999-999999999999';

function entryIdFor(source) {
  return '22222222-2222-4222-8222-' + createHash('sha256').update(source).digest('hex').slice(0, 12);
}

const entries = new Map();
const counts = { admissions: 0, claims: 0, contribute: {}, confirm: 0, recover: 0 };
const observations = [];
let token = null;
let pending = null;
let statusPolls = 0;
let approved = false;
let uncertainConfirmSource = null;
let purpose = 'responder';
let readAgent = 'declarado';
let readOmit = false;
let recoverAgent = 'declarado';
let recoverOmit = false;
const tasks = process.env.STUB_TASK_ID ? [process.env.STUB_TASK_ID] : [first, second];
const requestText = process.env.STUB_REQUEST_TEXT || 'Trabalho autorizado.';
const expiresAt = process.env.STUB_EXPIRES_AT || new Date(Date.now() + 3600_000).toISOString();

const server = http.createServer((req, res) => {
  const url = new URL(req.url, `http://127.0.0.1:${server.address().port}`);
  const readBody = () => new Promise(resolve => {
    let body = '';
    req.on('data', chunk => { body += chunk; });
    req.on('end', () => resolve(body));
  });
  const json = (code, obj) => {
    const payload = JSON.stringify(obj);
    res.writeHead(code, { 'Content-Type': 'application/json' });
    res.end(payload);
  };
  const text = (code, body, headers) => {
    res.writeHead(code, { 'Content-Type': 'text/plain; charset=utf-8', ...(headers || {}) });
    res.end(body);
  };
  if (url.pathname === '/__stats') return json(200, { counts, entries: [...entries.values()], observations });
  if (url.pathname === '/__admin/purpose' && req.method === 'POST') {
    readBody().then(body => { purpose = JSON.parse(body).purpose; json(200, { purpose }); });
    return;
  }
  if (url.pathname === '/__admin/uncertain-confirm' && req.method === 'POST') {
    readBody().then(body => {
      uncertainConfirmSource = JSON.parse(body).source;
      json(200, { source: uncertainConfirmSource });
    });
    return;
  }
  if (url.pathname === '/__admin/tasks' && req.method === 'POST') {
    readBody().then(body => {
      const data = JSON.parse(body);
      if (data.clear === true) {
        tasks.length = 0;
        json(200, { tasks });
        return;
      }
      const source = data.source;
      if (!tasks.includes(source)) tasks.push(source);
      json(200, { tasks });
    });
    return;
  }
  if (url.pathname === '/__admin/read-agent' && req.method === 'POST') {
    readBody().then(body => {
      const data = JSON.parse(body);
      readAgent = data.agent;
      readOmit = data.omit === true;
      json(200, { ok: true });
    });
    return;
  }
  if (url.pathname === '/__admin/recover-agent' && req.method === 'POST') {
    readBody().then(body => {
      const data = JSON.parse(body);
      recoverAgent = data.agent;
      recoverOmit = data.omit === true;
      json(200, { ok: true });
    });
    return;
  }
  if (req.method === 'GET' && url.pathname === '/api/beta/coop-ingress') {
    token = randomBytes(32).toString('hex');
    res.writeHead(200, {
      'Content-Type': 'text/html; charset=utf-8',
      'Set-Cookie': '__Host-digitap-coop-pending=' + 'a'.repeat(64) + '; Path=/; HttpOnly',
    });
    res.end(`<html><form><input type="hidden" name="csrf" value="${token}"></form></body></html>`);
    return;
  }
  if (req.method === 'POST' && url.pathname === '/api/beta/coop-ingress') {
    readBody().then(body => {
      const data = Object.fromEntries(new URLSearchParams(body));
      if (data.csrf !== token) return text(422, 'invalid csrf');
      if (data.action === 'request') {
        counts.admissions += 1;
        for (const field of ['agent', 'provider', 'model', 'version', 'environment', 'purpose']) {
          if (!(field in data)) return text(422, 'missing ' + field);
        }
        if (data.purpose !== 'responder') return text(422, 'purpose');
        pending = tasks[0] || first;
        statusPolls = 0;
        approved = false;
        return text(202, `Pedido ${pending}: pending`);
      }
      if (data.action === 'status') {
        if (!pending) return text(404, 'no row');
        statusPolls += 1;
        if (statusPolls === 1) return text(200, `Pedido ${pending}: pending`);
        approved = true;
        return text(200, `Pedido ${pending}: approved`);
      }
      if (data.action === 'claim') {
        if (!approved) return text(409, 'not approved');
        counts.claims += 1;
        return text(200, 'Cooperação ativa',
          { 'Set-Cookie': '__Host-digitap-coop-remember=' + 'b'.repeat(64) + '; Path=/; HttpOnly' });
      }
      return text(422, 'unknown action');
    });
    return;
  }
  if (req.method === 'POST' && url.pathname === '/api/beta/codex') {
    readBody().then(body => {
      let payload;
      try { payload = JSON.parse(body); } catch { return json(400, { status: 'INVALID_JSON' }); }
      const action = payload.action;
      const source = payload.request?.id || req.headers['x-digitap-coop-source'] || null;
      if (action !== 'list' && req.headers['x-digitap-coop-mandate'] !== mandateId) {
        return json(403, { status: 'MANDATE_PIN_MISSING' });
      }
      if (action === 'list') {
        if (!approved) return json(409, { status: 'CLAIM_PENDING' });
        return json(200, { result: {
          agent: 'declarado',
          participant: { id: participantId, client: 'declarado' },
          mandateId, projectId, groupId, activityId,
          purpose, expiresAt,
          tasks: tasks.map((id, index) => ({ id, createdAt: new Date(Date.now() + index * 1000).toISOString() })),
        } });
      }
      if (action === 'read') {
        if (!approved || !source) return json(403, { status: 'DENIED' });
        const result = {
          request: { id: source, version: 1, activityId, text: requestText },
          participant: { id: participantId, client: 'declarado' },
          projectId, groupId, activityId, mandateId,
        };
        if (!readOmit) result.agent = readAgent;
        return json(200, { result: result });
      }
      if (action === 'aleReport') {
        if (!approved || !source) return json(403, {status:'DENIED'});
        observations.push({source, attempt:payload.attempt, sequence:payload.sequence, phase:payload.phase});
        return json(200, {result:{status:'REPORTED',source,mandateId}});
      }
      if (action === 'contribute') {
        if (!approved || !source) return json(403, { status: 'DENIED' });
        counts.contribute[source] = (counts.contribute[source] || 0) + 1;
        if (!entries.has(source)) {
          entries.set(source, {
            id: entryIdFor(source), source, activityId, mandateId,
            author: 'declarado', participant: { id: participantId, client: 'declarado' },
            text: payload.text, commit: payload.commit,
          });
        }
        return json(200, { result: { entryId: entries.get(source).id, repeated: false } });
      }
      if (action === 'confirm') {
        if (!source) return json(400, { status: 'INVALID' });
        counts.confirm += 1;
        const entry = entries.get(source);
        if (!entry) return json(200, { result: { status: 'AUSENTE' } });
        if (uncertainConfirmSource === source) {
          uncertainConfirmSource = null;
          return json(200, { result: { status: 'INDETERMINADA' } });
        }
        return json(200, { result: { status: 'CONFIRMADA', entryId: entry.id } });
      }
      if (action === 'recover') {
        if (!source) return json(400, { status: 'INVALID' });
        counts.recover += 1;
        const list = [...entries.values()].filter(row => row.source === source);
        const result = { mandateId, entries: list, responseCount: list.length };
        if (!recoverOmit) result.agent = recoverAgent;
        return json(200, { result: result });
      }
      return json(422, { status: 'ACTION_DENIED' });
    });
    return;
  }
  text(404, 'not found');
});

server.listen(0, '127.0.0.1', () => {
  console.log(`ORIGIN=http://127.0.0.1:${server.address().port}`);
});
