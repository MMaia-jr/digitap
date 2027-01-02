import type {Sql} from '../database.server';

const uuid=/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;
const phases=['RECEIVED','PREPARATION_REQUESTED','PREPARED','BLOCKED','FINISHED'] as const;
type Phase=typeof phases[number];
type Command={action:'aleObserve'}|{action:'aleReport';attempt:string;sequence:number;phase:Phase};
type Scope={id:string;group_id:string;activity_id:string;purpose:string;participant:unknown};
export function observationCommand(input:unknown):Command|null {
  if(!input||typeof input!=='object'||Array.isArray(input))return null;
  const x=input as Record<string,unknown>;
  if(x.action==='aleObserve'&&Object.keys(x).length===1)return {action:'aleObserve'};
  if(x.action!=='aleReport'||Object.keys(x).sort().join(',')!=='action,attempt,phase,sequence'||
     typeof x.attempt!=='string'||!uuid.test(x.attempt)||!Number.isSafeInteger(x.sequence)||
     Number(x.sequence)<1||Number(x.sequence)>64||!phases.includes(x.phase as Phase))return null;
  return {action:'aleReport',attempt:x.attempt,phase:x.phase as Phase,sequence:Number(x.sequence)};
}
export async function dailyObservation(db:Sql,mandate:Scope,source:string,cmd:Command){
  const participant=(mandate.participant as {id?:string}|null)?.id;
  if(!participant||!uuid.test(participant)||!uuid.test(source))return null;
  if(cmd.action==='aleReport'){
    if(!['responder','cooperar'].includes(mandate.purpose))return null;
    // The existing authenticated read is a prerequisite; no new authority.
    const {rowCount}=await db.query('select 1 from digitap_beta.coop_daily_reads where mandate_id=$1 and source_id=$2',[mandate.id,source]);
    if(!rowCount)return null;
    await db.query('select pg_advisory_xact_lock(hashtextextended($1,0))',['ale-observation:'+mandate.id+':'+source]);
    const {rows:[prior]}=await db.query<{attempt_id:string;sequence:number;phase:Phase;fresh:boolean}>(`
      select attempt_id,sequence,phase,reported_at>clock_timestamp()-interval '180 seconds' as fresh
      from digitap_beta.ale_execution_observations where mandate_id=$1 and source_id=$2`,[mandate.id,source]);
    if(prior){
      if(prior.attempt_id===cmd.attempt&&prior.sequence===cmd.sequence&&prior.phase===cmd.phase)
        return {status:'REPORTED',repeated:true};
      if(prior.attempt_id===cmd.attempt&&(cmd.sequence<=prior.sequence||cmd.phase==='RECEIVED'||['FINISHED','BLOCKED'].includes(prior.phase)||phases.indexOf(cmd.phase)<phases.indexOf(prior.phase)))return null;
      if(prior.attempt_id!==cmd.attempt&&(cmd.sequence!==1||cmd.phase!=='RECEIVED'||prior.fresh&&!['FINISHED','BLOCKED'].includes(prior.phase)))return null;
    }else if(cmd.sequence!==1||cmd.phase!=='RECEIVED')return null;
    const {rowCount:written}=await db.query(`
      insert into digitap_beta.ale_execution_observations
        (mandate_id,participant_id,group_id,activity_id,source_id,attempt_id,sequence,phase)
      values($1,$2,$3,$4,$5,$6,$7,$8)
      on conflict(mandate_id,source_id) do update set attempt_id=excluded.attempt_id,
        sequence=excluded.sequence,phase=excluded.phase`,
      [mandate.id,participant,mandate.group_id,mandate.activity_id,source,cmd.attempt,cmd.sequence,cmd.phase]);
    return written===1?{status:'REPORTED',repeated:false}:null;
  }
  // The caller has already passed the native activity/source visibility check.
  // Reported progress never authorizes dispatch or proves a live process.
  const {rows}=await db.query(`
    select participant_id as "participantId",attempt_id as "attemptId",sequence,phase,
      reported_at as "reportedAt",
      case when reported_at>clock_timestamp()-interval '180 seconds' then 'RECENT' else 'STALE' end as freshness
    from digitap_beta.ale_execution_observations
    where group_id=$1 and activity_id=$2 and source_id=$3
    order by reported_at desc limit 50`,[mandate.group_id,mandate.activity_id,source]);
  return {status:'OBSERVATIONS',provenance:'AUTHENTICATED_CLIENT_REPORTED',observations:rows};
}
