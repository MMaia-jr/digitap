import {test} from 'node:test';
import assert from 'node:assert/strict';
import {summarizeHumanEvents} from '../../scripts/sitrep-human-events.mjs';
const event=(extra={})=>({id:'approval-1',category:'security_authorization',outcome:'requested',at:'2026-11-30T16:00:00Z',evidence:'operations/eng-04/README.md',...extra});
const ledger=events=>({version:1,mission:'ENG-04',events});
test('missing ledger and empty partial observations are unknown, not zero',()=>{
 assert.equal(summarizeHumanEvents(null,'ENG-04'),null);
 const s=summarizeHumanEvents(ledger([]),'ENG-04');assert.equal(s.counts,null);assert.equal(s.seconds,null);
});
test('request is not granted; distinct categories and outcomes remain separate',()=>{
 const s=summarizeHumanEvents(ledger([event(),event({id:'auth-1',category:'tool_authentication'})]),'ENG-04');
 assert.equal(s.counts.requested,2);assert.equal(s.counts.granted,0);assert.equal(s.categories.tool_authentication.requested,1);
 assert.equal(s.coverage,'recorded_events_only');assert.equal(s.seconds,null);
});
test('deduplicate identical replay, preserve observed transitions',()=>{
 const e=event();const s=summarizeHumanEvents(ledger([e,e,event({outcome:'granted'})]),'ENG-04');
 assert.equal(s.uniqueInteractions,1);assert.equal(s.counts.requested,1);assert.equal(s.counts.granted,1);assert.equal(s.duplicates,1);
});
test('conflicting identity and invalid schemas fail closed',()=>{
 for(const events of [[event(),event({category:'strategic_decision'})],[event({category:'other'})],[event({outcome:'assumed'})],[event({at:{secret:'PRIVATE'}})],[event({seconds:7})]])
 assert.throws(()=>summarizeHumanEvents(ledger(events),'ENG-04'));
 assert.throws(()=>summarizeHumanEvents(ledger([event()]),'OTHER'));
});
test('reject unneeded content, absolute references and path traversal',()=>{
 for(const extra of [{prompt:'PRIVATE'},{evidence:'/private/secret'},{evidence:'operations/../private'},{id:'PRIVATE SECRET'},{evidence:'https://external.test'}])
 assert.throws(()=>summarizeHumanEvents(ledger([event(extra)]),'ENG-04'));
});
test('all eight categories support declined and cancelled observations',()=>{
 const categories=['strategic_decision','security_authorization','tool_authentication','technical_manual','agent_error_correction','operational_unblock','insufficient_information','inadequate_procedure'];
 const s=summarizeHumanEvents(ledger(categories.map((category,i)=>event({id:`e-${i}`,category,outcome:i%2?'cancelled':'denied'}))),'ENG-04');
 assert.equal(s.counts.denied,4);assert.equal(s.counts.cancelled,4);assert.equal(Object.keys(s.categories).length,8);
});

test('CLI integrates ledger without changing legacy totals; invalid ledger blocks writes',async()=>{
 const {mkdtemp,writeFile,readFile,rm}=await import('node:fs/promises');
 const {tmpdir}=await import('node:os');const {join,resolve}=await import('node:path');
 const {spawnSync}=await import('node:child_process');
 const dir=await mkdtemp(join(tmpdir(),'digitap-eng04-test-'));
 try {
  const source=join(dir,'source.jsonl'),spec=join(dir,'spec.json'),human=join(dir,'human.json'),output=join(dir,'metrics.json'),sitrep=join(dir,'sitrep.json');
  await writeFile(source,JSON.stringify({type:'session_meta',payload:{id:'session',cwd:dir}})+'\n');
  await writeFile(spec,JSON.stringify({mission:'ENG-04',repo:dir,sources:[{agent:'test',path:source,turn:'turn'}]}));
  await writeFile(human,JSON.stringify(ledger([event()])));await writeFile(sitrep,JSON.stringify({sessions:[{id:1}],total_tokens:null}));
  const args=['scripts/sitrep-observability.mjs','--spec',spec,'--output',output,'--sitrep',sitrep,'--human-events',human];
  let run=spawnSync(process.execPath,args,{cwd:resolve('.'),encoding:'utf8'});assert.equal(run.status,0,run.stderr);
  const report=JSON.parse(await readFile(output));assert.equal(report.human.interventions.counts.requested,1);assert.equal(report.human.approvals,null);
  const oldOutput=await readFile(output,'utf8'),oldSitrep=await readFile(sitrep,'utf8');assert.equal(JSON.parse(oldSitrep).total_tokens,null);
  await writeFile(human,JSON.stringify(ledger([event({outcome:'assumed'})])));
  run=spawnSync(process.execPath,args,{cwd:resolve('.'),encoding:'utf8'});assert.equal(run.status,1);
  assert.equal(await readFile(output,'utf8'),oldOutput);assert.equal(await readFile(sitrep,'utf8'),oldSitrep);
 } finally {await rm(dir,{recursive:true,force:true});}
});
