import {readFileSync} from 'node:fs';
function canonicalMounts(mounts){
 if(!Array.isArray(mounts)||mounts.length!==3)return null;
 const fields=['Destination','Type','Name','Source','RW','Mode','Propagation','Driver'];
 if(mounts.some(m=>!m||typeof m!=='object'||Object.keys(m).some(k=>!fields.includes(k))))return null;
 if(new Set(mounts.map(m=>m.Destination)).size!==mounts.length)return null;
 return mounts.map(m=>Object.fromEntries(fields.map(k=>[k,m[k]??null]))).sort((a,b)=>String(a.Destination).localeCompare(String(b.Destination)));
}
export function initializedPrincipalGate(current,before){
 return current.id===before.id&&current.name===before.name&&current.image===before.image&&current.labels?.['com.supabase.cli.project']===before.labels?.['com.supabase.cli.project']&&current.running===false&&current.status==='exited'&&current.finishedAt===before.finishedAt&&current.startedAt===before.startedAt&&current.startedAt!=='0001-01-01T00:00:00Z'&&canonicalMounts(current.mounts)!==null&&JSON.stringify(canonicalMounts(current.mounts))===JSON.stringify(canonicalMounts(before.mounts));
}
export function existingKeyPlan(){return{principal:'390267b47efcda0a6562dfed3dfc736a608655ac705f3ab622643b4ca5b76014',regenerate:false,reinitialize:false,generateNativeKeys:1,copyTargets:['/usr/lib/postgresql/bin/pgsodium_getkey.sh']};}
export function beforeObservation(){return JSON.parse(readFileSync(new URL('../stopped-native-observation.json',import.meta.url)));}
import{createHash}from'node:crypto';
import{splitReviewedArgv,parseReviewedArgv}from'../../../bootstrap/native-observer.mjs';
export function validateBootstrapFrame(bytes,expectedSha,markers){
 if(createHash('sha256').update(bytes).digest('hex')!==expectedSha)throw Error('PRESERVED_BOOTSTRAP_DRIFT');
 const frames=splitReviewedArgv(bytes);if(frames.length!==1)throw Error('BOOTSTRAP_ALREADY_PROBED');
 const t=frames[0].toString('utf8').split('\0'),topology=[];let i=5;while(t[i]==='TOPOLOGY'){topology.push({kind:t[i+1],path:t[i+2],sha256:t[i+3]});i+=4;}
 const frame=parseReviewedArgv(frames[0],{phase:'bootstrap',expected:65,markers,topology});if(frame.uid!==100)throw Error('BOOTSTRAP_OWNER_DRIFT');return frame;
}
