import test from 'node:test';
import assert from 'node:assert/strict';
import {APPROVED_WORK_IDS,routePublicWorkContext} from '../operations/connect-01/mcp-02/work-context-router.mjs';
const old='digitap-coop-pr10-public-20261209',next='digitap-pr8-pr10-ale001-public-20261209';

test('legacy and new approved work IDs are both retained by the SAME MCP tool',async()=>{
 assert.deepEqual(APPROVED_WORK_IDS,[old,next]);
 let calls=[];
 const deps={readLegacy:async arg=>{calls.push('old');return {workId:arg.workId}},readEngineering:async arg=>{calls.push('new');return {workId:arg.workId}}};
 assert.deepEqual(await routePublicWorkContext({workId:old},deps),{workId:old});
 assert.deepEqual(await routePublicWorkContext({workId:next},deps),{workId:next});
 assert.deepEqual(calls,['old','new']);
});

test('unknown work IDs and extra arguments reject before reaching any reader',async()=>{
 let calls=0;const dependency=async()=>{calls++;throw Error('DANGEROUS_READER')};
 for(const arg of [null,{workId:'x'},{workId:next,scope:'private'},{workId:'../private'}]){
  await assert.rejects(routePublicWorkContext(arg,{readLegacy:dependency,readEngineering:dependency}),/WORK_ROUTER_SCOPE/);
 }
 assert.equal(calls,0);
});
