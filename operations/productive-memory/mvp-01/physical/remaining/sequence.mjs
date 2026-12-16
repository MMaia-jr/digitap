// One-shot operation recipes/gates. No service, process or supervisor is started here.
import assert from 'node:assert/strict';
import {createHmac} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {images,namespace} from '../bootstrap/create-args-mvp.mjs';
export const preserved=Object.freeze({
 engine:'b610fc00-9798-4bd4-b359-aafba5a4fd76',
 mail:'9b5294a8a7a001c1d69500f09231dac7e718fcb08e55d9ad2fe52453c93c33e7',
 proxy:'f73a32c536098df875bdabaf33be2479d7157795b1687621eb73a8e8da98604e',
 backend:'ce50b59d5904497613400753d0206fdd21e81a4441e3c66499dd927bc8f2b400',
 ingress:'7cac7f6607fe70c05f7b4a74d5c44ea959d000faaa81f2bd1791223a5a66bb3e'
});
export function remainingPlan(){
 const old=JSON.parse(readFileSync(new URL('../commands.json',import.meta.url)));
 const roles=['db','probe-db','auth','storage','rest','kong'];
 const create=roles.map(role=>{
  const argv=role==='probe-db'?old.probeDb:old.containers[role];
  assert.equal(argv[0],'container');assert.equal(argv[1],'create');assert.ok(argv.includes('--pull=never'));
  assert.equal(argv[argv.indexOf('--name')+1],namespace+'-'+role);
  assert.equal(argv[argv.indexOf('--network')+1],namespace+'-backend');
  assert.ok(!argv.includes('--publish')&&!argv.includes('--privileged')&&!argv.includes('--network=host'));
  assert.ok(argv.includes(images[role==='probe-db'?'db':role]));return{role,argv};
 });
 return{version:1,namespace,authorization:'NEW_CONSOLIDATED_GRANT_REQUIRED',reuse:[{role:'mail',id:preserved.mail},{role:'proxy',id:preserved.proxy}],networkChanges:0,volumeCreation:0,newInputGeneration:false,create,phases:['admission','native-unset','native-set','native-secrecy-admission','native-auth-storage','application-migrations','runtime-admission','application','journey','independent-QA','supervised-human-evaluation','selective-rollback']};
}
export function bindCreatedId(recipe,record){
 assert.equal(record.createdByThisRun,true);assert.ok(/^[a-f0-9]{64}$/.test(record.id));assert.ok(['db','probe-db'].includes(record.role));
 assert.ok(![preserved.mail,preserved.proxy].includes(record.id));
 const argv=[...recipe.argv],target=namespace+'-'+record.role,index=argv.indexOf(target);
 assert.ok(index>0&&argv.indexOf(target,index+1)===-1);argv[index]=record.id;return{...recipe,argv};
}
export function requireStage(stage,s){
 assert.ok(s&&typeof s==='object');
 if(stage==='start-probe')assert.ok(s.mainRunning===false&&s.mainEvidenceCaptured===true);
 else if(stage==='start-auth-storage')assert.ok(s.nativeSecrecyAdmitted===true&&s.probeRunning===false&&s.mainRunning===true);
 else if(stage==='migrate')assert.ok(s.nativeSecrecyAdmitted===true&&s.probeRunning===false&&s.mainRunning===true&&s.authReady===true&&s.storageReady===true&&s.applicationLedgerEmpty===true);
 else if(stage==='start-application')assert.ok(s.nativeSecrecyAdmitted===true&&s.runtimeGatePassed===true&&s.appliedMigrations===26&&s.privacyScanPassed===true);
 else throw Error('UNRECOGNIZED_PHASE');
 return true;
}
export function completeNativeMarkers(existing,keys){
 const deny=()=>{throw Error('MVP_NATIVE_MARKERS_INCOMPLETE');};
 if(!Array.isArray(existing)||existing.length!==6||new Set(existing).size!==6||existing.some(v=>typeof v!=='string'||v.length<24))deny();
 if(!existing[2].startsWith('sb_publishable_')||!existing[3].startsWith('sb_secret_')||existing[1].length<32)deny();
 for(const [index,role] of [[4,'anon'],[5,'service_role']]){
  try{const parts=existing[index].split('.');if(parts.length!==3)deny();const header=JSON.parse(Buffer.from(parts[0],'base64url')),body=JSON.parse(Buffer.from(parts[1],'base64url'));
   if(header.alg!=='HS256'||body.role!==role||!Number.isSafeInteger(body.exp)||createHmac('sha256',existing[1]).update(parts[0]+'.'+parts[1]).digest('base64url')!==parts[2])deny();
  }catch{deny();}
 }
 if(Object.keys(keys??{}).sort().join()!=='set,unset'||Object.values(keys).some(v=>typeof v!=='string'||!/^[a-f0-9]{64}$/.test(v))||keys.unset===keys.set)deny();
 return [...new Set([...existing,keys.unset,keys.set])];
}
export function normalizeNativeDump(text){
 assert.equal(typeof text,'string');
 const lines=text.split('\n');for(const line of lines)if(/^\\(?:un)?restrict\b/.test(line))assert.match(line,/^\\(?:un)?restrict [A-Za-z0-9]+$/);
 return lines.filter(line=>!/^\\(?:un)?restrict [A-Za-z0-9]+$/.test(line)).join('\n');
}
export function verifyProtectedInputSet(admission,current){
 assert.ok(Array.isArray(admission)&&admission.length>0&&Array.isArray(current));
 const check=items=>{const paths=new Set();for(const x of items){assert.ok(typeof x.path==='string'&&/^(?:inputs\/[A-Za-z0-9_.-]+|app-env.private.json)$/.test(x.path)&&/^[a-f0-9]{64}$/.test(x.sha256)&&!paths.has(x.path));paths.add(x.path);}return items.map(x=>({path:x.path,sha256:x.sha256})).sort((a,b)=>a.path.localeCompare(b.path));};
 assert.deepEqual(check(admission),check(current));return true;
}
