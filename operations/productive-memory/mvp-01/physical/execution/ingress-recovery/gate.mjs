import {openSync,closeSync,writeFileSync,fstatSync,ftruncateSync,constants} from 'node:fs';
const events=new Set(['READY','SERVICE_NOT_READY','DNS_FAILED','DNS_TIMEOUT','DNS_REJECTED','UPSTREAM_UNAVAILABLE']);
export async function waitReady(probe,{pause=()=>new Promise(resolve=>setTimeout(resolve,500)),timeoutMs=8000}={}){
 if(!Number.isInteger(timeoutMs)||timeoutMs<1||timeoutMs>8000)throw Error("PROBE_BUDGET");
 const attempts=[];
 for(let i=0;i<4;i++){
  let r,timer;try{r=await Promise.race([Promise.resolve().then(probe),new Promise(resolve=>{timer=setTimeout(()=>resolve({event:'PROBE_TIMEOUT'}),timeoutMs);})]);}catch{return{ready:false,attempts:[...attempts,{event:'PROBE_FAILED'}]};}finally{clearTimeout(timer);}
  if(r?.event==='PROBE_TIMEOUT')return{ready:false,attempts:[...attempts,{event:'PROBE_TIMEOUT'}]};
  if(!events.has(r?.event))return{ready:false,attempts:[...attempts,{event:'PROBE_FAILED'}]};
  attempts.push({event:r.event});
  if(r.event==='READY')return{ready:true,attempts};
  if(r.event!=='SERVICE_NOT_READY')break;
  if(i<3)await pause();
 }
 return{ready:false,attempts};
}
export function writePrivate(path,body){
 const fd=openSync(path,constants.O_WRONLY|constants.O_CREAT|constants.O_NOFOLLOW,0o600);
 try{const st=fstatSync(fd);if(!st.isFile()||(st.mode&0o777)!==0o600||st.nlink!==1)throw Error('PRIVATE_OUTPUT_MODE');ftruncateSync(fd,0);writeFileSync(fd,body);}
 finally{closeSync(fd);}
}
