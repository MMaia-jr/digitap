import type {Sql} from '../database.server';

type Mandate={id:string;agent:string;purpose:string;participant:unknown};
type Source={id:string;text:string;created:Date};
export function isResponseExecutor(value:unknown):value is string {
  return typeof value==='string'&&(value==='llama-uds'||/^response:[a-z0-9][a-z0-9-]{0,47}$/.test(value));
}
type Grant={id:string;source_id:string;attempt_id:string|null;executor:string};
export function answerCommand(value:unknown){
  if(!value||typeof value!=='object'||Array.isArray(value))return null;
  const x=value as Record<string,unknown>;
  if(x.action!=='aleList'&&x.action!=='aleReserve'&&x.action!=='aleCheck')return null;
  const listing=x.action==='aleList';
  const executor=x.executor===undefined?'llama-uds':x.executor;
  if(!isResponseExecutor(executor)||Object.keys(x).filter(key=>key!=='executor').sort().join(',')!==(listing?'action,commit':'action,attempt,commit,hash')||
    typeof x.commit!=='string'||!/^[a-f0-9]{40}$/.test(x.commit))return null;
  if(listing)return {action:'aleList' as const,commit:x.commit,executor};
  if(typeof x.attempt!=='string'||!/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(x.attempt)||
    typeof x.hash!=='string'||!/^[a-f0-9]{64}$/.test(x.hash))return null;
  return {action:x.action as 'aleReserve'|'aleCheck',attempt:x.attempt,hash:x.hash,commit:x.commit,executor};
}

export async function localResponse(db:Sql, mandate:Mandate,sources:Source[],
  cmd:NonNullable<ReturnType<typeof answerCommand>>,hash:(text:string)=>string){
  const participant=(mandate.participant as {id?:string}|null)?.id;
  if(!participant||mandate.agent!=='declarado'||mandate.purpose!=='responder')return null;
  const params=[mandate.id,participant,cmd.commit];
  if(cmd.action==='aleList'){
    const {rows}=await db.query<Grant & {source_sha:string}>(`select id,source_id,attempt_id,source_sha,executor
      from digitap_beta.ale_local_response where mandate_id=$1 and participant_id=$2 and base_commit=$3
      and executor=$4 and revoked_at is null
      and expires_at>clock_timestamp() + case when attempt_id is null
        then interval '125 seconds' else interval '0 seconds' end`,[...params,cmd.executor]);
    const grants=new Map(rows.map(r=>[r.source_id,r]));
    return {executor:cmd.executor,tasks:sources.flatMap(s=>{
      const g=grants.get(s.id);
      return g&&g.source_sha===hash(s.text)?[{id:s.id,createdAt:s.created.toISOString(),
        grantId:g.id,reserved:g.attempt_id!==null}]:[];
    })};
  }
  if(sources.length!==1||hash(sources[0].text)!==cmd.hash)return null;
  const source=sources[0].id;
  await db.query('select pg_advisory_xact_lock(hashtextextended($1,0))',
    ['coop-daily-result:'+mandate.id+':'+source]);
  const values=[...params,source,cmd.hash,cmd.attempt,cmd.executor];
  const criteria=`mandate_id=$1 and participant_id=$2 and base_commit=$3 and source_id=$4
    and source_sha=$5 and executor=$7 and revoked_at is null
    and expires_at>clock_timestamp() and exists(select 1 from digitap_beta.daily_scope() s where s.id=$1)
    and not exists(select 1 from public.comentarios_grupo_privado c
      where c.mandato_codex_id=$1 and c.coop_source_id=$4)`;
  const {rows}=cmd.action==='aleReserve'
    ?await db.query<Grant>(`update digitap_beta.ale_local_response set attempt_id=$6,reserved_at=clock_timestamp()
       where ${criteria} and attempt_id is null and expires_at>clock_timestamp()+interval '125 seconds'
       returning id,source_id,attempt_id,executor`,values)
    :await db.query<Grant>(`select id,source_id,attempt_id,executor from digitap_beta.ale_local_response
       where ${criteria} and attempt_id=$6`,values);
  if(rows.length!==1)return null;
  return {executor:rows[0].executor,grantId:rows[0].id,source,attempt:rows[0].attempt_id,
    status:cmd.action==='aleReserve'?'RESERVED':'CURRENT'};
}
