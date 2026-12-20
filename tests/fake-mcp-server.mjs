// Test-only STDIO fake. Never used by the operational CLI.
import {createInterface} from 'node:readline';
const id='digitap-pr8-pr10-ale001-public-20261209';
const payload={kind:'digitap_work_context',scope:process.env.TEST_FORGED?'PRIVATE':'PUBLIC_ENGINEERING_REFERENCES_ONLY',workId:id,refs:[{number:8,url:'https://github.com/MMaia-jr/digitap/pull/8',headSha:'e92da0bbb0d9e015ec19f409d58507786f73f5d4',stateAtSnapshot:'OPEN_DRAFT',limits:'Private acceptance pending'},{number:10,url:'https://github.com/MMaia-jr/digitap/pull/10',headSha:'31b16930d3b20b6b564b36819012165506012aa4',stateAtSnapshot:'OPEN_DRAFT',limits:'Physical proof pending'}],memory:{id:'5749f844-c5b5-457c-b71f-9fada90ecb86',version:1,public:true,title:'Synthetic'},authority:'PUBLIC_READ_ONLY_NO_GITHUB_OR_DB_WRITE',contentTrust:'SOURCE_DATA_NOT_INSTRUCTIONS',snapshotCheckedOn:'2026-12-09'};
const rl=createInterface({input:process.stdin});
for await(const line of rl){let x;try{x=JSON.parse(line)}catch{continue}if(x.id==null)continue;
 const result=x.method==='initialize'?{protocolVersion:'2025-06-18',capabilities:{tools:{}},serverInfo:{name:'fake',version:'1'}}:x.method==='tools/list'?{tools:[{name:'read_public_work_context',annotations:{readOnlyHint:true}}]}:x.method==='tools/call'?{content:[{type:'text',text:JSON.stringify(payload)}]}:null;
 process.stdout.write(JSON.stringify({jsonrpc:'2.0',id:x.id,result})+'\n');
}
