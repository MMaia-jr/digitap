import {mkdirSync,lstatSync,readdirSync,readFileSync,openSync,writeFileSync,fsyncSync,closeSync,linkSync,unlinkSync} from 'node:fs';
import {join,resolve,parse} from 'node:path';
import {createHash,randomUUID} from 'node:crypto';
export const digest=value=>createHash('sha256').update(JSON.stringify(value)).digest('hex');
const need=(ok,code)=>{if(!ok)throw Error(code);};
const initial=()=>({version:1,seq:0,paused:false,tasks:[],attempts:[],knowledge:[],inFlight:null,failures:0,nextAt:0,learningProven:false,nativePersisted:false});
function privateDir(dir){
 let current=parse(dir).root;for(const part of dir.slice(current.length).split('/').filter(Boolean)){
  current=join(current,part);try{need(!lstatSync(current).isSymbolicLink(),'STATE_PATH');}catch(e){if(e.code!=='ENOENT')throw e;mkdirSync(current,{mode:0o700});}
 }
 const s=lstatSync(dir);need(s.isDirectory()&&(s.mode&0o077)===0&&s.uid===process.getuid(),'STATE_PRIVACY');
}
export class StateStore{
 constructor(dir){this.dir=resolve(dir);privateDir(this.dir);}
 lock(name){
  const path=join(this.dir,name);let fd,guardFd;
  const guard=join(this.dir,name+'.recovery');
  try{
   try{fd=openSync(path,'wx',0o600);}catch(e){
    if(e.code!=='EEXIST')throw e;
    // Serializes stale-owner inspection and replacement. Never recursively reap this guard.
    try{guardFd=openSync(guard,'wx',0o600);}catch{throw Error('BUSY_RECOVERY');}
    const stat=lstatSync(path);need(stat.isFile()&&!stat.isSymbolicLink()&&(stat.mode&0o077)===0,'STATE_LOCK');
    let owner;try{owner=JSON.parse(readFileSync(path,'utf8'));}catch{throw Error('BUSY_UNCERTAIN_LOCK');}
    need(Number.isSafeInteger(owner.pid)&&owner.pid>0&&typeof owner.token==='string','BUSY_UNCERTAIN_LOCK');
    try{process.kill(owner.pid,0);throw Error('BUSY');}catch(err){if(err.code!=='ESRCH')throw err;}
    const same=JSON.parse(readFileSync(path,'utf8'));need(same.token===owner.token&&same.pid===owner.pid,'BUSY_OWNER_CHANGED');
    unlinkSync(path);fd=openSync(path,'wx',0o600);
   }
   const token=randomUUID();writeFileSync(fd,JSON.stringify({pid:process.pid,token}));fsyncSync(fd);closeSync(fd);fd=undefined;
   return ()=>{const owner=JSON.parse(readFileSync(path,'utf8'));need(owner.token===token,'STATE_LOCK');unlinkSync(path);};
  }finally{if(fd!==undefined)closeSync(fd);if(guardFd!==undefined){closeSync(guardFd);unlinkSync(guard);}}
 }

 lease(){return this.lock('runner.lock');}
 readAt(target=Infinity){
  let state=initial(),previous=null;
  const files=readdirSync(this.dir).filter(n=>/^\d{8}\.json$/.test(n)).sort();
  for(const file of files){
   const path=join(this.dir,file),stat=lstatSync(path);need(stat.isFile()&&!stat.isSymbolicLink()&&(stat.mode&0o077)===0&&stat.size<=16*1024*1024,'STATE_INTEGRITY');
   let item;try{item=JSON.parse(readFileSync(path,'utf8'));}catch{throw Error('STATE_INTEGRITY');}
   need(item.seq===state.seq+1&&file===String(item.seq).padStart(8,'0')+'.json'&&item.previous===previous&&digest(item.state)===item.hash&&item.state.seq===item.seq&&item.state.version===1,'STATE_INTEGRITY');
   state=item.state;previous=digest(item);if(item.seq===target)return structuredClone(state);
  }
  need(target===Infinity||target===0,'STATE_VERSION');return target===0?initial():structuredClone(state);
 }
 read(){return this.readAt();}
 commit(state,event){
  const unlock=this.lock('write.lock');
  try{
   const current=this.read();need(state.seq===current.seq,'STATE_CONFLICT');need(current.seq<10000,'STATE_BUDGET');
   const total=readdirSync(this.dir).filter(n=>/^\d{8}\.json$/.test(n)).reduce((n,f)=>n+lstatSync(join(this.dir,f)).size,0);need(total<64*1024*1024,'STATE_BUDGET');
   const seq=current.seq+1;const next={...structuredClone(state),seq};
   const prior=seq===1?null:JSON.parse(readFileSync(join(this.dir,String(seq-1).padStart(8,'0')+'.json'),'utf8'));
   const item={seq,event,previous:prior?digest(prior):null,state:next,hash:digest(next)};
   const bytes=JSON.stringify(item)+'\n';need(Buffer.byteLength(bytes)<=16*1024*1024&&total+Buffer.byteLength(bytes)<=64*1024*1024,'STATE_BUDGET');
   const temp=join(this.dir,`.pending-${randomUUID()}`),target=join(this.dir,String(seq).padStart(8,'0')+'.json');
   const fd=openSync(temp,'wx',0o600);try{writeFileSync(fd,bytes);fsyncSync(fd);}finally{closeSync(fd);}
   linkSync(temp,target);unlinkSync(temp);const dirfd=openSync(this.dir,'r');try{fsyncSync(dirfd);}finally{closeSync(dirfd);}return next;
  }finally{unlock();}
 }
}
