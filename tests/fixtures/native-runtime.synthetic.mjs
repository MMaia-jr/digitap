import fs from 'node:fs';import{syncBuiltinESMExports}from'node:module';
// Synthetic unit inputs only. Not a resource inventory, grant, native receipt or runtime profile.
import {ResumeRuntime,privateRoot,resume} from '../../operations/productive-memory/mvp-01/physical/remaining/resume/key-fix/runtime.mjs';
export const proof={sha256:'a'.repeat(64),before:'1:2:100:101:64:1',after:'1:2:100:101:64:1',modeBefore:'640',modeAfter:'600',uid:100,gid:101};
export function runtimeFixture({consumerContinuation=false}={}){
 const r=Object.create(ResumeRuntime.prototype);
 const operation=resume+(consumerContinuation?'native-proof/':'');
 Object.assign(r,{consumerContinuation,operation,recordPath:undefined,raw:privateRoot+'evidence/remaining01/'+(consumerContinuation?'consumer-exe-proof01/':'key-fix01/'),principalBefore:{startedAt:'2000-01-01T00:00:00.000Z'},continuationState:{proofSha256:'b'.repeat(64),keyIdentity:proof.before},hash:'synthetic',managed:new Map(),touched:new Set(),branches:[],keys:{},sequence:0,interrupted:false,endAt:Infinity,record:{version:1,authorizedManifest:'synthetic',status:'RUNNING',created:[],events:[],productAccepted:false}});
 r.persist=()=>{};
 r.docker=()=>{throw Error('SYNTHETIC_DOCKER_NOT_CONFIGURED');};
 r.invoke=()=>{throw Error('SYNTHETIC_COMMAND_NOT_CONFIGURED');};
 const originalProof=r.verifyExistingKey;
 r.verifyExistingKey=function(){const original=fs.readFileSync;try{fs.readFileSync=(file,...args)=>String(file)===resume+'key-fingerprint.json'?Buffer.from(JSON.stringify({sha256:proof.sha256})):original(file,...args);syncBuiltinESMExports();return originalProof.call(this);}finally{fs.readFileSync=original;syncBuiltinESMExports();}};
 return r;
}
export function predecessorFixture(){return{authorizedManifest:'4ccfd96bee4e37aab970dd0faa7c3ecdd32da0183b66e5a76546b1d64d174988',status:'FAIL',created:[],previousUnchanged:true,portsReleased:true,result:{failedStage:'nativeUnset',reason:'MVP01_POSTMASTER_NAME',rollbackPassed:true,passed:['admit']},consumerReadiness:{ready:true},consumerObservation:{exec_uid:'100',exec_gid:'101'},consumerInstance:{stable:true,before:{pid:42,startedAt:'2000-01-01T00:00:00.000Z'},after:{pid:42,startedAt:'2000-01-01T00:00:00.000Z',running:true}},reusedCorrectedKey:{mode:'600',readerSha256:'266040a1bf24aee2537a7e90f32a0e80c0485a9f4707489f5c535fe9e1f6f80c'}};}
