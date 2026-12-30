import 'server-only';
import { requireBetaParticipant } from '../beta-admissions/admission.server';
import {ActivityError} from '../activities/domain';
import {uuid} from '../activities/publication';
import {withTransaction,type Sql,type Transaction} from '../database.server';
import {profileUser} from '../queries/profiles.server';
import {createMemoryImporter} from '../memory/import.server';
import {privateCommunityEnabled} from '../communities/config.server';
import {canActInGroup} from '../communities/hylo-group-policy';
import {codexPilotEnabled,cooperationMcpEnabled} from './codex-config';
import type { TechnologyDeclaration } from './participant-presentation';
import {admitCooperation,cooperationWindow,mayRequestCooperation} from './coop-admission.server';

type Actor = {id:string;email_confirmed_at?:string|null};
type Access = {conta_id:string;sujeito_id:string;titulo:string;nome_publico:string;pode_editar:boolean;titular_projeto:boolean};
type Kind='comentario'|'decisao';
export type DiscussionEntry={
 id:string;
 ordem:string;
 tipo:Kind;
 texto:string;
 autor:string;
 criado_em:string;
 atividade_id:string|null;
};
type DiscussionReadEntry = DiscussionEntry & {minha_autoria:boolean; commit_codex?:string|null; solicitacao_codex?:string|null;
 participant?:{id:string;declared:Omit<TechnologyDeclaration,'environment'>|null}|null};
const entryColumns='id,ordem::text as ordem,tipo,texto,autor_nome as autor,criado_em::text as criado_em,atividade_id';

export function discussionEnabled(){
 return process.env.DIGITAP_BETA_PROJECT_DISCUSSION==='enabled'
   && process.env.DIGITAP_BETA_PERIMETER==='closed'
   && process.env.DIGITAP_ACCESS_MODE==='invite-only';
}

function missing(){return new ActivityError(404,'Conversa indisponível.');}
function parseEntry(value:unknown){
 if(!value||typeof value!=='object'||Array.isArray(value))throw new ActivityError(422,'Revise o texto e tente novamente.');
 const input=value as Record<string,unknown>;
 const text=typeof input.text==='string'?input.text.trim().normalize('NFC'):'';
 if(Object.keys(input).some(key=>!['operationId','kind','text','activityId','requestAgents'].includes(key))||
    !uuid(input.operationId)||(input.kind!=='comentario'&&input.kind!=='decisao')||
    !text||text.length>4000||/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(text)||
    (input.activityId!==undefined&&!uuid(input.activityId))||
    (input.requestAgents!==undefined&&(input.requestAgents!==true||input.kind!=='comentario'))){
  throw new ActivityError(422,'Revise o texto e tente novamente.');
 }
 return {key:String(input.operationId),kind:input.kind,text,activityId:input.activityId?String(input.activityId):null,
  requestAgents:input.requestAgents===true};
}

// Hylo HYLO-03/04 scopedCommentPolicy: authorize actor, target and audience
// within the writer transaction. This adaptation uses the existing DigItap membership.
export async function access(sql:Sql,actor:string,project:string,write:boolean,lockMemoryOwner=false){
 await requireBetaParticipant(sql,actor);
 const {rows:[row]}=await sql.query<Access>(`
  select c.id as conta_id,p.sujeito_id,pr.titulo,s.nome_publico,'editar'=any(v.escopos) as pode_editar,pr.sujeito_id=s.id as titular_projeto
  from public.contas_acesso c join public.pessoas_fisicas p on p.conta_id=c.id
  join public.sujeitos_publicadores s on s.id=p.sujeito_id and s.criado_por_conta_id=c.id
  join public.vinculos_publicadores v on v.sujeito_id=s.id and v.conta_id=c.id
  join public.projetos pr on pr.id=$2
  join public.sujeitos_publicadores titular on titular.id=pr.sujeito_id
  left join lateral (
   select id from public.vinculos_colaboracao
   where projeto_id=pr.id and sujeito_id=s.id and status='ativo' for share
  ) membro on pr.sujeito_id<>s.id
  where c.auth_user_id=$1 and c.papel in ('publicador','editor') and c.situacao='ativa' and c.organizacao_id is null
  and s.tipo='pessoa_fisica' and s.estado in ('pendente','ativo') and titular.estado in ('pendente','ativo')
  and v.atual and v.situacao='ativo' and v.papel_vinculo='titular' and 'ler_privado'=any(v.escopos)
  and (not $3::boolean or 'editar'=any(v.escopos))
  and (pr.sujeito_id=s.id or membro.id is not null)
  ${lockMemoryOwner?'for update of c,s,v for share of p,pr,titular':'for share of c,p,s,v,pr,titular'}`,[actor,project,write]);
 if(!row)throw missing();
 return row;
}

export async function permittedGroup(sql:Sql,viewer:Access,project:string,groupId?:string){
 const {rows:[group]}=await sql.query<{id:string;nome:string;membro:boolean}>(`
  select g.id,g.nome,membro.id is not null as membro from public.grupos_privados g
  left join lateral (
   select id from public.vinculos_colaboracao
   where projeto_id=g.projeto_id and sujeito_id=$2 and status='ativo' and grupo_privado_id=g.id
   for share
  ) membro on true
  where g.projeto_id=$1 and ($3::uuid is null or g.id=$3) for share of g`,
 [project,viewer.sujeito_id,groupId??null]);
 if(!group||!canActInGroup({
  groupId:group.id,active:viewer.titular_projeto||group.membro,responsibilities:['participar'],
 },groupId??group.id,'participar'))return null;
 return group;
}

export function createProjectDiscussion({transaction=withTransaction,actor=profileUser,groupId}:{
 transaction?:Transaction; actor?:()=>Promise<Actor|null>; groupId?:string;
}={}){
 const grouped=groupId!==undefined;
 // These are fixed server-side identifiers. The historical reader only queries the project table.
 const table=grouped?'public.comentarios_grupo_privado':'public.comentarios_projeto';
 const audience=grouped?'grupo_id':'projeto_id';
 const audienceId=(project:string)=>groupId??project;
 const codexEnabled=()=>grouped&&(codexPilotEnabled()||cooperationMcpEnabled());
 const viewerScope=(viewer:Access)=>[viewer.conta_id,viewer.sujeito_id,...(grouped?[groupId]:[])].join(':');
 function checkScope(viewer:Access,expected?:string){
  if(expected!==undefined&&viewerScope(viewer)!==expected)throw missing();
 }
 async function run<T>(project:string,operation:(sql:Sql,viewer:Access,user:Actor)=>Promise<T>,write=false,lockMemoryOwner=false){
  if(!uuid(project)||(grouped&&(!uuid(groupId)||!privateCommunityEnabled())))throw missing();
  const user=await actor();
  if(!user?.id||!user.email_confirmed_at)throw new ActivityError(401,'Entre para acessar a conversa.');
  return transaction(async sql=>{
   const viewer=await access(sql,user.id,project,write,lockMemoryOwner);
   if(!grouped)return operation(sql,viewer,user);
   const group=await permittedGroup(sql,viewer,project,groupId);
   if(!group)throw missing();
   return operation(sql,{...viewer,titulo:group.nome},user);
  });
 }
 return {
  async availableGroup(project:string){
   if(grouped||!privateCommunityEnabled())return null;
   return run(project,(sql,viewer)=>permittedGroup(sql,viewer,project));
  },
  async read(project:string,before?:string,reference?:string,activityId?:string){
   if(reference!==undefined&&(before!==undefined||!uuid(reference)))throw missing();
   if(before!==undefined&&(!/^[1-9][0-9]{0,18}$/.test(before)||(before.length===19&&before>'9223372036854775807')))throw missing();
   if(activityId!==undefined&&!uuid(activityId))throw missing();
   return run(project,async(sql,viewer,user)=>{
    // Daily roots are tasks in their own right. Never label their consent as the
    // task they answered. Only the owner sees the private admission attribution.
    const daily=grouped&&cooperationMcpEnabled()&&Boolean(process.env.DIGITAP_COOP_BROWSER_SCOPE);
    const provenance=daily?`, evidencia_commit as commit_codex,
      coalesce(coop_source_id,(select m.solicitacao_id from public.mandatos_codex_grupo m
        where m.id=mandato_codex_id and not exists(select 1 from digitap_beta.coop_browser_requests r
          where r.mandate_id=m.id and r.approved_minutes=1440))) as solicitacao_codex,
      case when $6::boolean then (select jsonb_build_object('id',r.participant_id,'declared',r.declaration-'environment')
        from digitap_beta.coop_browser_requests r where r.mandate_id=mandato_codex_id
          and r.group_id=grupo_id and r.activity_id=atividade_id and r.agent=autor_nome
          and r.claimed_at is not null and r.participant_id is not null) end as participant`:
      codexEnabled()?', evidencia_commit as commit_codex, (select solicitacao_id from public.mandatos_codex_grupo where id=mandato_codex_id) as solicitacao_codex':'';
    const {rows}=await sql.query<DiscussionReadEntry>(
     `select id,ordem::text as ordem,tipo,texto,autor_nome as autor,criado_em::text as criado_em,
        coalesce(autor_conta_id=$4 and autor_sujeito_id=$5,false) as minha_autoria,
        case when $6::boolean or (autor_conta_id=$4 and autor_sujeito_id=$5) then atividade_id end as atividade_id
        ${provenance}
      from ${table}
      where ${audience}=$1 and ($2::bigint is null or ordem < $2) and ($3::uuid is null or id=$3)
        and ($7::uuid is null or atividade_id=$7)
      order by ${table}.ordem desc limit 51`,[audienceId(project),before??null,reference??null,viewer.conta_id,viewer.sujeito_id,
       viewer.titular_projeto,activityId??null]);
    if(reference&&!rows.length)throw missing();
    const entries=rows.slice(0,50);
    return {title:viewer.titulo,subjectId:viewer.sujeito_id,viewerScope:viewerScope(viewer),canWrite:viewer.pode_editar,canSaveMemory:viewer.titular_projeto&&viewer.pode_editar,
     canRequestAgents:viewer.titular_projeto&&viewer.pode_editar&&mayRequestCooperation(cooperationWindow(),user.id,project,groupId),
     entries:entries.reverse(),older:rows.length>50?entries[0].ordem:null};
   });
  },
  async latestOwnActivityDecision(project:string,activityId:string){
   if(!grouped||!uuid(activityId))throw missing();
   return run(project,async(sql,viewer)=>{
    if(!viewer.titular_projeto)throw missing();
    const {rows:[entry]}=await sql.query<DiscussionEntry>(`
     select ${entryColumns} from ${table}
     where ${audience}=$1 and atividade_id=$2 and tipo='decisao'
       and autor_conta_id=$3 and autor_sujeito_id=$4
     order by ${table}.ordem desc limit 1`,
    [audienceId(project),activityId,viewer.conta_id,viewer.sujeito_id]);
    return entry??null;
   });
  },
  async saveMemory(project:string,value:unknown,expectedScope:string,origin:string){
   if(!value||typeof value!=='object'||Array.isArray(value))throw new ActivityError(422,'Confira a síntese da conversa.');
   const input=value as Record<string,unknown>;
   const {entryId,title,summary}=input;
   const direct=Object.keys(input).length===1;
   if(Object.keys(input).some(key=>!['entryId','title','summary'].includes(key))||
      typeof entryId!=='string'||!uuid(entryId)||(!direct&&(typeof title!=='string'||typeof summary!=='string'))){
    throw new ActivityError(422,'Confira a síntese da conversa.');
   }
   return run(project,async(sql,viewer,user)=>{
    checkScope(viewer,expectedScope);
    if(!viewer.titular_projeto)throw missing();
    const {rows:[entry]}=await sql.query<{tipo:Kind;autor:string;data:string;texto:string}>(`
      select tipo,texto,autor_nome as autor,to_char(criado_em at time zone 'America/Sao_Paulo','YYYY-MM-DD') as data
      from ${table}
      where ${audience}=$1 and id=$2 and ((autor_conta_id=$3 and autor_sujeito_id=$4)
       ${codexEnabled()?'or mandato_codex_id is not null':''})`,
    [audienceId(project),entryId,viewer.conta_id,viewer.sujeito_id]);
    if(!entry)throw missing();
    if(direct&&grouped){
     const {rows:[saved]}=await sql.query<{id:string}>(`
      select m.memoria_id as id from public.memorias_grupo_privado m
      join public.registros_memoria v on v.id=m.memoria_id and v.versao=m.versao_inicial
      where m.grupo_id=$1 and m.registro_id=$2 and v.sujeito_id=$3
      order by m.memoria_id limit 1`,[groupId,entryId,viewer.sujeito_id]);
     if(saved)return {id:saved.id,repeated:true};
    }
    const reference=new URL(`/dashboard/projetos/${project.toLowerCase()}/conversa`,origin);
    const sourceId=entryId.toLowerCase();
    if(grouped)reference.searchParams.set('grupo',groupId.toLowerCase());
    reference.searchParams.set('registro',sourceId);
    reference.hash=`registro-${sourceId}`;
    const sourceKey=grouped?`conversa-grupo:${groupId.toLowerCase()}:${sourceId}`:`conversa:${sourceId}`;
    const canCopy=direct&&!/[<>]/.test(entry.texto);
    const original=canCopy
     ?(entry.texto.length>=20?entry.texto:'Mensagem original: '+entry.texto)
     :'Abra a fonte para ler a mensagem original.';
    const importer=createMemoryImporter({transaction:async fn=>fn(sql),actor:async()=>user});
    const {results:[result]}=await importer.import({
     agent:{id:'conversa-digitap',name:'Conversa DigItap'},operationId:sourceKey,subjectId:viewer.sujeito_id,
     purpose:'ativacao_documental_privada',records:[{sourceKey,classification:'documentada',content:{
      title:direct?(entry.tipo==='decisao'?'Decisão da conversa':'Mensagem da conversa')+' · '+entry.data:title,
      text:direct?original:summary,kind:entry.tipo==='decisao'?'decisao_historica':'memoria',
      qualification:direct?'Mensagem guardada pelo titular':'Síntese revisada pelo titular',
      start:entry.data,end:null,precision:'Dia do registro na conversa',public:false,projectIds:[project],
      sources:[{title:`Registro da conversa ${sourceId}`,author:entry.autor,nature:grouped?'Conversa privada do grupo':'Conversa privada do projeto',date:entry.data,url:reference.href,license:null,pages:null}],
      limits:direct?'A fonte original exige acesso vigente à conversa.':'Síntese de um registro. A fonte original exige acesso vigente à conversa.',
     }}],
    });
    if(grouped)await sql.query(`
     insert into public.memorias_grupo_privado(memoria_id,grupo_id,registro_id)
     values($1,$2,$3) on conflict(memoria_id) do nothing`,[result.record.id,groupId,sourceId]);
    return {id:result.record.id,repeated:result.status==='repeated'};
   },true,true);
  },
  async recover(project:string,operationId:string,expectedScope?:string){
   if(!uuid(operationId))throw missing();
   return run(project,async(sql,viewer)=>{
    checkScope(viewer,expectedScope);
    const {rows:[receipt]}=await sql.query<{id:string}>(`
     select id from ${table}
     where ${audience}=$1 and autor_conta_id=$2 and autor_sujeito_id=$3 and pedido_id=$4`,
    [audienceId(project),viewer.conta_id,viewer.sujeito_id,operationId]);
    if(!receipt)throw missing();
    return {recovered:true as const,id:receipt.id};
   });
  },
  async send(project:string,value:unknown,expectedScope?:string){
   const command=parseEntry(value);
   return run(project,async(sql,viewer,user)=>{
    checkScope(viewer,expectedScope);
    const window=command.requestAgents?cooperationWindow():undefined;
    if(command.requestAgents&&(!viewer.titular_projeto||!mayRequestCooperation(window,user.id,project,groupId))){
     throw new ActivityError(422,'A cooperação está indisponível nesta conversa.');
    }
    if(command.activityId){
     const linked=await sql.query(`select id from public.atividades
        where id=$1 and projeto_id=$2 and criada_por_conta_id=$3 and criado_por_sujeito_id=$4
        for share`,[command.activityId,project,viewer.conta_id,viewer.sujeito_id]);
     if(!linked.rowCount)throw missing();
    }
    // A0: bind a stable operation to its original payload; a lost response
    // can recover that operation after a fresh authorization and never rewrites history.
    const {rows:[created]}=await sql.query<DiscussionEntry>(`
     insert into ${table}(${audience},autor_conta_id,autor_sujeito_id,autor_nome,pedido_id,tipo,texto,atividade_id)
     values($1,$2,$3,$4,$5,$6,$7,$8)
     on conflict(${audience},autor_conta_id,pedido_id) do nothing returning ${entryColumns}`,
     [audienceId(project),viewer.conta_id,viewer.sujeito_id,viewer.nome_publico,command.key,command.kind,command.text,command.activityId]);
    if(created){
     if(window)await admitCooperation(sql,window,created.id,command.key);
     return {entry:created,repeated:false,...(window?{agentsRequested:true}:{})};
    }
    const {rows:[prior]}=await sql.query<DiscussionEntry&{command_matches:boolean}>(`
     select ${entryColumns}, (tipo=$4 and texto=$5 and atividade_id is not distinct from $6::uuid
      and autor_sujeito_id=$7) as command_matches
     from ${table} where ${audience}=$1 and autor_conta_id=$2 and pedido_id=$3`,
     [audienceId(project),viewer.conta_id,command.key,command.kind,command.text,command.activityId,viewer.sujeito_id]);
    if(!prior?.command_matches)throw new ActivityError(409,'Este pedido já foi usado com outro conteúdo.');
    const {command_matches:_,...entry}=prior;
    void _;
    if(window){
     const {rowCount}=await sql.query(`select 1 from public.mandatos_codex_grupo
      where grupo_id=$1 and solicitacao_id=$2 and id=any($3::uuid[])`,
     [groupId,entry.id,window.slots.map(slot=>slot.codexMandateId)]);
     if(!rowCount)throw new ActivityError(409,'Esta mensagem já foi enviada sem solicitar as IAs.');
    }
    return {entry,repeated:true,...(window?{agentsRequested:true}:{})};
   },true);
  },
 };
}
export const projectDiscussion=createProjectDiscussion();
