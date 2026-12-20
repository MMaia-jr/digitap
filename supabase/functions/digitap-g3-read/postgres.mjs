import {digest} from './handler.mjs';

export function createG3Postgres(transaction){
 const active=`g3_hosted.active_grant($1,$2,$3,$4)`;
 const tuple=state=>[state.grant,state.holder,state.clientId,state.resource];
 const live=async(sql,state)=>{
  const {rows:[row]}=await sql.query(`select ${active} and ($5::text is null or exists (
    select 1 from g3_hosted.oauth_state where key=$5 and payload->>'stage'='family' and payload->>'grant'=$1::uuid::text
    and expires_at>clock_timestamp())) as allowed`,[...tuple(state),state.family??null]);
  return row?.allowed===true;
 };
 const liveGrant=state=>transaction(sql=>live(sql,state));
 const checkAccess=key=>transaction(async sql=>{
  const {rows:[row]}=await sql.query(`with decision as materialized (select clock_timestamp() as checked_at)
   select payload, checked_at, a.expires_at > checked_at as access_live,
    a.payload->>'family' is null or exists (
     select 1 from g3_hosted.oauth_state f where f.key=a.payload->>'family'
     and f.payload->>'stage'='family' and f.payload->>'grant'=a.payload->>'grant' and f.expires_at>checked_at
    ) as family_live,
    g3_hosted.active_grant((a.payload->>'grant')::uuid,(a.payload->>'holder')::uuid,
     (a.payload->>'clientId')::uuid,a.payload->>'resource') as authority_live
   from g3_hosted.oauth_state a cross join decision where a.key=$1 and a.payload->>'stage'='access'`,[key]);
  if(!row)return {state:null,cause:'unknown'};
  const failed=[
   ...(!row.access_live?['expired']:[]),
   ...(!row.family_live?['family']:[]),
   ...(!row.authority_live?['authority']:[]),
  ];
  return {state:row.payload,checkedAt:row.checked_at.toISOString(),
   cause:failed.length>1?'multiple':failed[0]??null};
 });
 const lockGrant=async(sql,state)=>{
  const {rows:[row]}=await sql.query('select g3_hosted.lock_live_grant($1,$2,$3,$4) as deadline',tuple(state));
  return row?.deadline??null;
 };
 const reserveAssertion=async(sql,assertion,grant)=>{
  const mark=await sql.query(`insert into g3_hosted.oauth_state values ($1,$2,clock_timestamp()+interval '2 minutes')
   on conflict do nothing`,[assertion,{stage:'assertion',grant}]);
  return mark.rowCount===1;
 };
 const cleanupExpired=(sql,grant)=>sql.query(`delete from g3_hosted.oauth_state where key in (
  select key from g3_hosted.oauth_state where expires_at<=clock_timestamp() and payload->>'grant'=$1
   order by expires_at limit 32 for update skip locked)`,[grant]);
 const accessBinding=({client,holder,clientId,grant,resource,redirect})=>({client,holder,clientId,grant,resource,redirect});
 const issuePair=async(sql,state,keys,deadline)=>{
  const {family,oauthScope}=state;
  const {rows:[issued]}=await sql.query(`with timing as materialized (select clock_timestamp() as issued_at),
   ttl as (select issued_at, least(60,floor(extract(epoch from $1::timestamptz-issued_at)))::int as seconds from timing)
   insert into g3_hosted.oauth_state(key,payload,expires_at)
   select token.key, token.payload, case when token.is_refresh then $1::timestamptz
     else ttl.issued_at+ttl.seconds*interval '1 second' end
   from ttl cross join (values ($2::text,$3::jsonb,false),($4::text,$5::jsonb,true)) as token(key,payload,is_refresh)
   where ttl.seconds>0 returning (select seconds from ttl) as seconds`,[
   deadline,keys.access,{...accessBinding(state),family,receipt:keys.receipt,stage:'access'},
   keys.refresh,{...accessBinding(state),family,oauthScope,stage:'refresh'},
  ]);
  return issued?{expiresIn:issued.seconds,oauthScope,receipt:keys.receipt}:false;
 };
 const read=(state,{id,version})=>transaction(async sql=>{
  const {rows:[row]}=await sql.query('select g3_hosted.read_memory($1,$2,$3,$4,$5,$6) as memory',[...tuple(state),id,version]);
  const memory=row?.memory;
  if(!memory)throw Error('G3_DENIED');
  const sources=memory.fontes.map(({title,author,nature,date,url,license,pages})=>({title,author,nature,date,url,license,pages}));
  const content={title:memory.titulo,text:memory.texto,kind:memory.natureza,qualification:memory.qualificacao,
   start:memory.inicio,end:memory.fim,precision:memory.precisao,sources,limits:memory.limites,public:false,projectIds:memory.project_ids};
  if(digest(JSON.stringify(content))!==memory.conteudo_sha256)throw Error('G3_INTEGRITY');
  if(!await live(sql,state))throw Error('G3_DENIED');
  return {...content,id,version,subjectId:memory.sujeito_id,
   provenance:{authorAccountId:memory.conta_id,operationId:memory.pedido_id,digest:memory.conteudo_sha256}};
 });
 const storage={
  reserveMail:(key,grant)=>transaction(async sql=>{
   const result=await sql.query(`insert into g3_hosted.oauth_state values ($1,$2,clock_timestamp()+interval '30 minutes')
    on conflict (key) do update set payload=excluded.payload,expires_at=excluded.expires_at
    where g3_hosted.oauth_state.expires_at<=clock_timestamp()`,[key,{stage:'mail',grant}]);
   return result.rowCount===1;
  }),
  create:(key,state)=>transaction(async sql=>{
   await cleanupExpired(sql,state.grant);
   await sql.query(`insert into g3_hosted.oauth_state(key,payload,expires_at) values ($1,$2,clock_timestamp()+interval '5 minutes')`,[key,state]);
  }),
  approve:(key,holder)=>transaction(async sql=>{
   const result=await sql.query(`update g3_hosted.oauth_state set payload=jsonb_set(payload,'{stage}','"approved"')
     where key=$1 and payload->>'holder'=$2 and payload->>'stage'='pending' and expires_at>clock_timestamp()`,[key,holder]);
   return result.rowCount===1;
  }),
  issueCode:(key,code)=>transaction(async sql=>{
   const {rows:[row]}=await sql.query(`delete from g3_hosted.oauth_state where key=$1 and payload->>'stage'='approved'
      and expires_at>clock_timestamp() returning payload`,[key]);
   if(!row)return null;
   await sql.query(`insert into g3_hosted.oauth_state values ($1,$2,clock_timestamp()+interval '60 seconds')`,[code,{...row.payload,stage:'code'}]);
   return row.payload;
  }),
  exchange:(code,expected,assertion,token,rotation=null)=>transaction(async sql=>{
   const deadline=rotation?await lockGrant(sql,expected):null;
   if(rotation&&!deadline)return false;
   const {rows:[row]}=await sql.query(`select payload from g3_hosted.oauth_state
      where key=$1 and payload @> $2::jsonb and expires_at>clock_timestamp() for update`,[code,expected]);
   if(!row)return false;
   if(!await reserveAssertion(sql,assertion,expected.grant))return false;
   if(rotation){
    const until=new Date(Math.min(+new Date(deadline),rotation.until));
    const issued=await issuePair(sql,{...expected,family:rotation.family,oauthScope:rotation.oauthScope},
     {access:token,refresh:rotation.refresh,receipt:rotation.receipt},until);
    if(!issued)return false;
    await sql.query('insert into g3_hosted.oauth_state values ($1,$2,$3)',
     [rotation.family,{grant:expected.grant,stage:'family'},until]);
    await sql.query('delete from g3_hosted.oauth_state where key=$1',[code]);
    return issued;
   }
   await sql.query('delete from g3_hosted.oauth_state where key=$1',[code]);
   await sql.query(`insert into g3_hosted.oauth_state values ($1,$2,clock_timestamp()+interval '60 seconds')`,
    [token,{...accessBinding(expected),stage:'access'}]);
   return true;
  }),
  rotate:(parent,expected,assertion,keys)=>transaction(async sql=>{
   const deadline=await lockGrant(sql,expected);
   if(!deadline)return false;
   const {rows:[old]}=await sql.query(`select payload, expires_at from g3_hosted.oauth_state
    where key=$1 and payload @> $2::jsonb and payload->>'stage' in ('refresh','spent')
    and expires_at>clock_timestamp() for update`,[parent,expected]);
   if(!old)return false;
   const {family,oauthScope,stage}=old.payload;
   if(keys.requestedScope&&keys.requestedScope!==oauthScope)return false;
   if(!await reserveAssertion(sql,assertion,expected.grant))return false;
   const {rows:[session]}=await sql.query(`select expires_at from g3_hosted.oauth_state
    where key=$1 and payload->>'stage'='family' and payload->>'grant'=$2
    and expires_at>clock_timestamp() for update`,[family,expected.grant]);
   if(!session)return false;
   if(stage==='spent'){
    await sql.query(`update g3_hosted.oauth_state set payload=jsonb_set(payload,'{stage}','"family_revoked"') where key=$1`,[family]);
    // A result, not an exception: commit the invalidation before emitting invalid_grant.
    return false;
   }
   const until=new Date(Math.min(+new Date(deadline),+old.expires_at,+session.expires_at,keys.until));
   const issued=await issuePair(sql,{...expected,family,oauthScope},keys,until);
   if(!issued)return false;
   await sql.query(`update g3_hosted.oauth_state set payload=jsonb_set(payload,'{stage}','"spent"') where key=$1`,[parent]);
   await cleanupExpired(sql,expected.grant);
   return issued;
  }),
  lookup:key=>transaction(async sql=>{
   const {rows:[row]}=await sql.query('select payload from g3_hosted.oauth_state where key=$1 and expires_at>clock_timestamp()',[key]);
   return row?.payload??null;
  }),
 };
 return {storage,liveGrant,checkAccess,read};
}
