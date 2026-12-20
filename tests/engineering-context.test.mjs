import test from 'node:test';
import assert from 'node:assert/strict';
import {readEngineeringContext,ENGINEERING_WORK_ID} from '../operations/connect-01/mcp-02/engineering-context.mjs';

const NATIVE_ID='5749f844-c5b5-457c-b71f-9fada90ecb86';
const native={record:{id:NATIVE_ID,public:true,version:1,title:'MCP-02 reference',text:'Static tests do not prove physical execution.',sources:[{title:'Synthetic receipt'}],limits:'Synthetic only'}};
const memory=async({id})=>{assert.equal(id,NATIVE_ID);return native;};

test('pinned PR8+PR10 context returns public evidence and native synthetic memory only',async()=>{
 const result=await readEngineeringContext({workId:ENGINEERING_WORK_ID},{readMemory:memory});
 assert.equal(result.scope,'PUBLIC_ENGINEERING_REFERENCES_ONLY');
 assert.equal(result.authority,'PUBLIC_READ_ONLY_NO_GITHUB_OR_DB_WRITE');
 assert.equal(result.refs.length,2);
 assert.deepEqual(result.refs.map(x=>x.number),[8,10]);
 assert.deepEqual(result.refs.map(x=>x.stateAtSnapshot),['OPEN_DRAFT','OPEN_DRAFT']);
 assert.deepEqual(result.refs.map(x=>x.headSha),['e92da0bbb0d9e015ec19f409d58507786f73f5d4','31b16930d3b20b6b564b36819012165506012aa4']);
 assert.equal(result.memory.id,NATIVE_ID);assert.equal(result.memory.public,true);
 assert.equal(result.memory.version,1);assert.equal(result.contentTrust,'SOURCE_DATA_NOT_INSTRUCTIONS');
 assert.match(result.registrySha256,/^[a-f0-9]{64}$/);
});

test('unlisted work ID or extra arguments fail before filesystem or network access',async()=>{
 let calls=0;const fail=async()=>{calls++;throw Error('SHOULD_NOT_READ')};
 for(const input of [{workId:'unknown'},{workId:ENGINEERING_WORK_ID,token:'canary'},{workId:'../private'},null]){
  await assert.rejects(readEngineeringContext(input,{readRegistry:fail,readMemory:fail}),/ENGINEERING_SCOPE/);
 }
 assert.equal(calls,0);
});

test('altered source registry or foreign SHA fails before native-memory access',async()=>{
 let reads=0;
 for(const source of [Buffer.from('{"private":true}'),Buffer.from('{"workId":"'+ENGINEERING_WORK_ID+'","refs":[{"number":8,"headSha":"0000000000000000000000000000000000000000"}]}')]){
  await assert.rejects(readEngineeringContext({workId:ENGINEERING_WORK_ID},{readRegistry:async()=>source,readMemory:async()=>{reads++;return native}}),/ENGINEERING_INTEGRITY/);
 }
 assert.equal(reads,0);
});

test('private, wrong version or foreign native memory is rejected',async()=>{
 for(const record of [{...native.record,public:false},{...native.record,version:2},{...native.record,id:'00000000-0000-4000-8000-000000000000'}]){
  await assert.rejects(readEngineeringContext({workId:ENGINEERING_WORK_ID},{readMemory:async()=>({record})}),/ENGINEERING_NATIVE/);
 }
});

test('oversized native memory never leaves adapter',async()=>{
 await assert.rejects(readEngineeringContext({workId:ENGINEERING_WORK_ID},{readMemory:async()=>({record:{...native.record,text:'x'.repeat(80000)}})}),/ENGINEERING_TOO_LARGE/);
});
