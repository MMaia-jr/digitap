// Retain existing native synthetic actors for QA; never create/reset an identity here.
import {existsSync,lstatSync,readFileSync} from 'node:fs';
import {writePrivate} from '../execution/ingress-recovery/gate.mjs';
const directory='/private/tmp/digitap-mvp01-homolog-20261210-run01/evidence/remaining01/';
const file=directory+'actors.private.json';
const system={exists:existsSync,stat:lstatSync,read:p=>readFileSync(p,'utf8'),write:writePrivate};
const deny=()=>{throw Error('MVP_SYNTHETIC_ACTOR_REGISTRY');};
function checked(actor){
 if(!actor||Object.keys(actor).sort().join()!=='email,password,subjectId'||!/^convergencia01-[a-f0-9-]{36}@example\.invalid$/.test(actor.email??'')||typeof actor.password!=='string'||actor.password.length<16||! /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/.test(actor.subjectId??''))deny();
 return actor;
}
export function captureSyntheticActor(root,actor,io=system){
 if(root!=='/private/tmp/digitap-mvp01-homolog-20261210-run01/')deny();checked(actor);
 const dir=io.stat(directory);if(!dir.isDirectory()||dir.isSymbolicLink()||(dir.mode&0o777)!==0o700)deny();
 let actors=[];
 if(io.exists(file)){
  const stat=io.stat(file);if(!stat.isFile()||stat.isSymbolicLink()||(stat.mode&0o777)!==0o600||stat.nlink!==1)deny();
  let saved;try{saved=JSON.parse(io.read(file));}catch{deny();}
  if(saved.version!==1||!Array.isArray(saved.actors))deny();actors=saved.actors.map(checked);
 }
 if(actors.length>=4||actors.some(a=>a.email===actor.email||a.subjectId===actor.subjectId))deny();
 io.write(file,JSON.stringify({version:1,purpose:'native synthetic QA and supervised human evaluation; not founder identity',actors:[...actors,actor]})+'\n');
}
