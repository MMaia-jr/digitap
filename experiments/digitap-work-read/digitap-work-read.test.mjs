import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { once } from 'node:events';
import { test } from 'node:test';
import { verifyTeamRead } from './digitap-work-read.mjs';

async function exercise(t, { media = 'json', fault } = {}) {
  const calls = [];
  const server = createServer(async (req, res) => {
    let raw = '';
    for await (const part of req) raw += part;
    const { id, method } = JSON.parse(raw);
    calls.push(method);
    if (fault === 'redirect') {
      res.writeHead(302, { location: '/unexpected' }).end();
      return;
    }
    if (fault === 'unauthorized') {
      res.writeHead(401).end();
      return;
    }
    if (method === 'notifications/initialized') {
      res.writeHead(202).end();
      return;
    }
    let result;
    if (method === 'initialize') {
      res.setHeader('mcp-session-id', 'synthetic-probe-session');
      result = { protocolVersion: '2025-03-26' };
    } else if (req.headers['mcp-session-id'] !== 'synthetic-probe-session') {
      res.writeHead(400).end();
      return;
    } else if (method === 'tools/list') {
      result = { tools: [{ name: 'read_team_task', annotations: { readOnlyHint: true } }] };
      if (fault === 'write-tool') result.tools.push({ name: 'contribute_team_task' });
      if (fault === 'cursor') result.nextCursor = 'more';
    } else {
      result = { content: [{ type: 'text', text: 'fixture-private-body' }] };
    }
    const payload = JSON.stringify({ jsonrpc: '2.0', id: fault === 'wrong-id' ? 'other' : id, result });
    if (media === 'sse') {
      // A stream can stay open after the matching response.
      res.writeHead(200, { 'content-type': 'text/event-stream' });
      res.write(`event: message\r\ndata: ${payload}\r\n\r\n`);
    } else res.writeHead(200, { 'content-type': 'application/json' }).end(payload);
  });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => new Promise(resolve => server.close(resolve)));
  const run = () => verifyTeamRead(options => fetch(`http://127.0.0.1:${server.address().port}/mcp`, {
    ...options, method: 'POST', signal: AbortSignal.timeout(2000)
  }));
  return { run, calls };
}

for (const media of ['json', 'sse']) test(`leitura com ${media} e sessão persistida`, async t => {
  const { run, calls } = await exercise(t, { media });
  const safe = await run();
  assert.deepEqual(calls, ['initialize', 'notifications/initialized', 'tools/list', 'tools/call']);
  assert.equal(safe.resultReceived, true);
  assert.doesNotMatch(JSON.stringify(safe), /fixture-private-body/);
});

for (const fault of ['unauthorized', 'redirect', 'write-tool', 'cursor', 'wrong-id']) test(`falha fechada: ${fault}`, async t => {
  const { run, calls } = await exercise(t, { fault });
  await assert.rejects(run);
  assert.ok(!calls.includes('tools/call'));
});
