import test from 'node:test';
import assert from 'node:assert/strict';
import {readMcpWorkContext} from '../operations/connect-01/ale-001/mcp-stdio-client.mjs';
const fixture=new URL('./fake-mcp-server.mjs',import.meta.url).pathname;
const workId='digitap-pr8-pr10-ale001-public-20261209';

test('MCP STDIO handshake, tools/list and read_public_work_context can be executed without shell',async()=>{
 const data=await readMcpWorkContext({workId,serverPath:fixture,timeoutMs:6000});
 assert.equal(data.kind,'digitap_work_context');assert.equal(data.workId,workId);
 assert.deepEqual(data.refs.map(x=>x.number),[8,10]);
});

test('unapproved IDs are rejected without spawning a process',async()=>{
 let spawned=0;
 await assert.rejects(readMcpWorkContext({workId:'../private',serverPath:fixture,spawnProcess:()=>{spawned++;throw Error('STARTED')}}),/MCP_SCOPE/);
 assert.equal(spawned,0);
});

test('invalid tool response from a compromised MCP process is rejected by the projector',async()=>{
 const result=await readMcpWorkContext({workId,serverPath:fixture,timeoutMs:6000,envExtra:{TEST_FORGED:'1'}});
 const {projectApprovedContext}=await import('../operations/connect-01/ale-001/ale-core.mjs');
 assert.throws(()=>projectApprovedContext(result),/CONTEXT_UNTRUSTED/);
});
