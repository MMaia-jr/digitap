import test from 'node:test';
import assert from 'node:assert/strict';
import {planServerHook} from '../operations/connect-01/ale-001/attach-mcp.mjs';

const base=`import {readPublicWorkContext,approvedWorkId} from './public-work-context.mjs';
server.registerTool('read_public_memory',{something:'yes'},args=>publicToolResult(readPublicMemory,args));
server.registerTool('read_public_work_context',{
 description:'Return public context',
 inputSchema:z.object({workId:z.literal(approvedWorkId)}).strict(),annotations:readOnly
},args=>publicToolResult(readPublicWorkContext,args));
const transport=new StdioServerTransport();
`;

test('surgical MCP-05 hook retains existing memory tool and hardened response wrapper',()=>{
 const planned=planServerHook(base);
 assert.equal(planned.changed,true);
 assert.ok(planned.source.includes("server.registerTool('read_public_memory'"));
 assert.ok(planned.source.includes('publicToolResult(routePublicWorkContext,args)'));
 assert.ok(planned.source.includes('z.enum(APPROVED_WORK_IDS)'));
 assert.ok(!planned.source.includes('approvedWorkId'));
 assert.ok(!planned.source.includes("import {readPublicWorkContext"));
 assert.ok(!planned.source.includes('appendFileSync'));
 assert.equal(planServerHook(planned.source).changed,false);
});

test('unrecognized or already modified source is not overwritten',()=>{
 for(const bad of ['','a random Next.js server',base.replace('z.literal(approvedWorkId)','z.string()'),base+'\n'+base]){
  assert.throws(()=>planServerHook(bad),/HOOK_CONTRACT/);
 }
});

test('MCP-05 original async reader is also adapted without bypassing its original result shape',()=>{
 const older=base.replace('args=>publicToolResult(readPublicWorkContext,args)','async args=>({content:[{type:\'text\',text:JSON.stringify(await readPublicWorkContext(args))}]})');
 const patched=planServerHook(older);
 assert.ok(patched.source.includes('readPublicWorkContext')===false);
 assert.ok(patched.source.includes('JSON.stringify(await routePublicWorkContext(args))'));
});
