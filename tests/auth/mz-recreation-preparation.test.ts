import {expect,it,vi} from 'vitest';
import * as supervisor from '../../scripts/e2e-server.mjs';

// No Docker transport: injected failures exercise only the stopped preparation
// transaction. Payload sentinels are synthetic and must never escape errors.
const roles=['db','auth','rest','kong','storage','inbucket'];
const secret='synthetic-private-payload-do-not-log';
function fixture(failure=''){
 const events:string[]=[];
 const originals=roles.map((role,i)=>({role,id:String(i+1).repeat(64),state:'exited'}));
 const specs=roles.map((role,i)=>({role,originalId:originals[i].id,secretFiles:role==='kong'?[{ref:secret}]:[],preStartArchives:role==='db'?[{ref:'archive-one'},{ref:'archive-two'}]:[]}));
 let serial=0;
 const step=async(name:string)=>{events.push(name);if(name===failure){failure='';throw Error(secret);}};
 const io={
  verifyRollbackReadiness:vi.fn(async()=>{await step('rollback-ready');return true;}),
  verifyOriginals:vi.fn(async()=>{await step('originals-unchanged');return true;}),
  reconcileCreated:vi.fn(async()=>[] as string[]),
  createStopped:vi.fn(async(spec:{role:string})=>{await step('create-'+spec.role);return {id:(10+serial++).toString(16).repeat(64)};}),
  verifyStopped:vi.fn(async(id:string)=>{await step('stopped-'+id[0]);return true;}),
  copySecretFiles:vi.fn(async(id:string,files:unknown[])=>{await step('secrets');return id.length===64&&Array.isArray(files);}),
  copyPreStartArchive:vi.fn(async(_id:string,archive:{ref:string})=>{await step(archive.ref);return true;}),
  beforeStart:vi.fn(async()=>{await step('before-start');return true;}),
  verifyPrepared:vi.fn(async()=>{await step('prepared');return true;}),
  removeCreatedPreservingVolumes:vi.fn(async(id:string)=>{await step('remove-'+id[0]);return true;}),
 };
 return {events,originals,specs,io};
}
it('prepares all six while stopped, preserving secret/archive order and never starting',async()=>{
 const x=fixture();const result=await supervisor.prepareMegazordReplacements(x);
 expect(result.state).toBe('PREPARED_STOPPED_NOT_HOMOLOGATED');
 expect(result.ids).toHaveLength(6);expect(x.io.beforeStart).toHaveBeenCalledTimes(6);
 expect(x.events.slice(0,9)).toEqual(['rollback-ready','originals-unchanged','create-db','stopped-a','secrets','archive-one','archive-two','before-start','prepared']);
 expect(x.events).not.toContain('start');expect(JSON.stringify(result)).not.toContain(secret);
 expect(x.originals.every(o=>o.state==='exited')).toBe(true);
});
it.each(['create-db','stopped-a','secrets','archive-one','archive-two','before-start','prepared','create-auth'])(
 'fails closed and recovers known candidates after %s',async(failure)=>{
  const x=fixture(failure);
  await expect(supervisor.prepareMegazordReplacements(x)).rejects.toThrow('MZ_PREPARATION_FAILED');
  expect(x.io.verifyOriginals).toHaveBeenCalled();expect(x.events).not.toContain('start');
  if(failure!=='create-db')expect(x.io.removeCreatedPreservingVolumes).toHaveBeenCalledWith('a'.repeat(64));
 });
it('removes candidates in reverse order while preserving originals and volumes',async()=>{
 const x=fixture();let calls=0;x.io.beforeStart.mockImplementation(async()=>{if(++calls===3)throw Error(secret);return true;});
 await expect(supervisor.prepareMegazordReplacements(x)).rejects.toThrow('MZ_PREPARATION_FAILED');
 expect(x.io.removeCreatedPreservingVolumes.mock.calls.map(([id])=>id)).toEqual(['c','b','a'].map(c=>c.repeat(64)));
 expect(x.io.verifyOriginals).toHaveBeenCalledTimes(2);
});
it('does nothing physical without rollback readiness',async()=>{
 const x=fixture();x.io.verifyRollbackReadiness.mockResolvedValue(false);
 await expect(supervisor.prepareMegazordReplacements(x)).rejects.toThrow('MZ_ROLLBACK_NOT_READY');
 expect(x.io.createStopped).not.toHaveBeenCalled();expect(x.io.copySecretFiles).not.toHaveBeenCalled();
});
it('reports recovery failure distinctly and never leaks original errors',async()=>{
 const x=fixture('secrets');x.io.removeCreatedPreservingVolumes.mockRejectedValue(Error(secret));
 await expect(supervisor.prepareMegazordReplacements(x)).rejects.toThrow('MZ_ROLLBACK_FAILED');
});
it('never removes an original ID returned by an invalid create adapter',async()=>{
 const x=fixture();x.io.createStopped.mockResolvedValue({id:x.originals[0].id});
 await expect(supervisor.prepareMegazordReplacements(x)).rejects.toThrow('MZ_PREPARATION_FAILED');
 expect(x.io.removeCreatedPreservingVolumes).not.toHaveBeenCalled();
});
it('rejects incomplete or duplicate service preparation before create',async()=>{
 for(const kind of ['missing','duplicate']){
  const x=fixture();if(kind==='missing')x.specs.pop();else x.specs[1]=x.specs[0];
  await expect(supervisor.prepareMegazordReplacements(x)).rejects.toThrow('MZ_PREPARATION_SCOPE');
  expect(x.io.createStopped).not.toHaveBeenCalled();
 }
});
it('reconciles an ambiguous creation response before rollback',async()=>{
 const x=fixture();x.io.createStopped.mockRejectedValue(Error(secret));
 x.io.reconcileCreated.mockResolvedValue(['a'.repeat(64)]);
 await expect(supervisor.prepareMegazordReplacements(x)).rejects.toThrow('MZ_PREPARATION_FAILED');
 expect(x.io.removeCreatedPreservingVolumes).toHaveBeenCalledWith('a'.repeat(64));
});
it('never guesses cleanup identities when reconciliation is unavailable',async()=>{
 const x=fixture();x.io.createStopped.mockRejectedValue(Error(secret));
 x.io.reconcileCreated.mockRejectedValue(Error(secret));
 await expect(supervisor.prepareMegazordReplacements(x)).rejects.toThrow('MZ_ROLLBACK_FAILED');
 expect(x.io.removeCreatedPreservingVolumes).not.toHaveBeenCalled();
});
it('refuses an ambiguous non-throwing verification result',async()=>{
 const x=fixture();x.io.verifyPrepared.mockResolvedValue(false);
 await expect(supervisor.prepareMegazordReplacements(x)).rejects.toThrow('MZ_PREPARATION_FAILED');
 expect(x.io.removeCreatedPreservingVolumes).toHaveBeenCalledWith('a'.repeat(64));
});
it('cannot remove a candidate whose stopped ownership check fails',async()=>{
 const x=fixture();x.io.verifyStopped.mockResolvedValue(false);
 await expect(supervisor.prepareMegazordReplacements(x)).rejects.toThrow('MZ_ROLLBACK_FAILED');
 expect(x.io.removeCreatedPreservingVolumes).not.toHaveBeenCalled();
});
it('forwards opaque file bytes and archive metadata without reordering or serialization',async()=>{
 const x=fixture();
 const files=[{ref:'opaque-config',uid:0,gid:0,mode:0o644},{ref:'opaque-cert',uid:0,gid:0,mode:0o644},{ref:'opaque-key',uid:0,gid:0,mode:0o644}];
 Object.assign(x.specs[3],{secretFiles:files});
 Object.assign(x.specs[0].preStartArchives[0],{uid:999,gid:999,mode:0o700});
 await supervisor.prepareMegazordReplacements(x);
 expect(x.io.copySecretFiles.mock.calls[3][1]).toBe(files);
 expect(x.io.copyPreStartArchive.mock.calls.map(([,archive])=>archive)).toEqual(x.specs[0].preStartArchives);
 expect(x.io.copyPreStartArchive.mock.calls[0][1]).toBe(x.specs[0].preStartArchives[0]);
});
it.each(['copySecretFiles','copyPreStartArchive','beforeStart'] as const)('requires explicit positive completion of %s',async(method)=>{
 const x=fixture();x.io[method].mockResolvedValue(false);
 await expect(supervisor.prepareMegazordReplacements(x)).rejects.toThrow('MZ_PREPARATION_FAILED');
 expect(x.io.verifyOriginals).toHaveBeenCalledTimes(2);
});
