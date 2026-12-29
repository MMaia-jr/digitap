// Effective entrypoint, inert on import. A fresh explicit human grant is required.
import{readFileSync,writeFileSync,existsSync,openSync,closeSync}from'node:fs';import{fileURLToPath,pathToFileURL}from'node:url';
import{verifyArtifacts}from'../../../../../../../scripts/verify-engineering-artifacts.mjs';
import{execute}from'../engine.mjs';import{ResumeRuntime,digest,resume,candidateRoot}from'./runtime.mjs';
const consumed=new Set(['191cc406dcf0cd1a9621a2df35ccdf5a216ca04bb049da6ff95104cef1e4c62c','65a0d5158686e8ebbd04c28c57036e0643f1066c58e2b4c695b51d0f6836769c','a248b9cbcf897a148f559aab0fe991131ea9a5ba377f7cc803a565d431b1666c','2a553f88011103b88634c8693c3c6a768c54f0879e6ea113c36b961aba834ca7']);
export function requireFreshGrant(hash){if(!/^[a-f0-9]{64}$/.test(hash??'')||consumed.has(hash))throw Error('FRESH_MANIFEST_AUTHORIZATION_REQUIRED');}
export async function main(hash){
 requireFreshGrant(hash);process.umask(0o077);
 const directory=fileURLToPath(new URL('.',import.meta.url));if(process.cwd()!==candidateRoot)throw Error('CANDIDATE_REQUIRED');
 const bytes=readFileSync(directory+'manifest.json');if(digest(bytes)!==hash)throw Error('MANIFEST_HASH_MISMATCH');
 const repo=process.cwd().split('/operations/megazord-01/')[0];const verified=await verifyArtifacts(repo,JSON.parse(bytes));if(verified.status!=='PASS')throw Error('MANIFEST_INPUT_DRIFT');
 if(existsSync(resume+'execution.json'))throw Error('SINGLE_EXECUTION_ALREADY_USED');const rt=new ResumeRuntime(hash);const fd=openSync(resume+'execution.json','wx',0o600);writeFileSync(fd,JSON.stringify(rt.record,null,2)+'\n');closeSync(fd);
 const stop=()=>{rt.interrupted=true;};process.once('SIGINT',stop);process.once('SIGTERM',stop);
 try{const result=await execute(rt);rt.record.result=result;rt.record.status=result.status;rt.persist();return{...result,applicationURL:null,record:resume+'execution.json',productAccepted:false};}
 finally{process.removeListener('SIGINT',stop);process.removeListener('SIGTERM',stop);}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 try{const r=await main(process.argv[2]?.replace(/^--authorized-manifest=/,''));console.log(JSON.stringify(r));process.exitCode=r.status==='TECHNICAL_QA_COMPLETE_HUMAN_ACCEPTANCE_NOT_INFERRED'?0:1;}
 catch{console.error('RESUME_ADMISSION_BLOCKED_NO_AUTOMATIC_RETRY');process.exitCode=1;}
}
