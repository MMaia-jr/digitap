import 'server-only';
import {ActivityError} from '../activities/domain';
import {uuid} from '../activities/publication';
import {withTransaction,type Sql,type Transaction} from '../database.server';
import {profileUser} from '../queries/profiles.server';

type Actor = {id:string;email_confirmed_at?:string|null};
type Access = {conta_id:string;sujeito_id:string;titulo:string;nome_publico:string;pode_editar:boolean};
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
const entryColumns='id,ordem::text as ordem,tipo,texto,autor_nome as autor,criado_em::text as criado_em,atividade_id';

export function discussionEnabled(){
 return process.env.DIGITAP_BETA_PROJECT_DISCUSSION==='enabled'
   && process.env.DIGITAP_BETA_PERIMETER==='closed'
   && process.env.DIGITAP_ACCESS_MODE==='invite-only';
}

function viewerScope(viewer:Access){return viewer.conta_id+':'+viewer.sujeito_id;}

function checkScope(viewer:Access,expected?:string){
 if(expected!==undefined&&viewerScope(viewer)!==expected)throw missing();
}

function missing(){return new ActivityError(404,'Conversa indisponível.');}
function parseEntry(value:unknown){
 if(!value||typeof value!=='object'||Array.isArray(value))throw new ActivityError(422,'Revise o texto e tente novamente.');
 const input=value as Record<string,unknown>;
 const text=typeof input.text==='string'?input.text.trim().normalize('NFC'):'';
 if(Object.keys(input).some(key=>!['operationId','kind','text','activityId'].includes(key))||
    !uuid(input.operationId)||(input.kind!=='comentario'&&input.kind!=='decisao')||
    !text||text.length>4000||/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(text)||
    (input.activityId!==undefined&&(!uuid(input.activityId)||input.kind!=='decisao'))){
  throw new ActivityError(422,'Revise o texto e tente novamente.');
 }
 return {key:String(input.operationId),kind:input.kind,text,activityId:input.activityId?String(input.activityId):null};
}

// Hylo HYLO-03/04 scopedCommentPolicy: authorize actor, target and audience
// within the writer transaction. This adaptation uses the existing DigItap membership.
async function access(sql:Sql,actor:string,project:string,write:boolean){
 const {rows:[row]}=await sql.query<Access>(`
  select c.id as conta_id,p.sujeito_id,pr.titulo,s.nome_publico,'editar'=any(v.escopos) as pode_editar
  from public.contas_acesso c join public.pessoas_fisicas p on p.conta_id=c.id
  join public.sujeitos_publicadores s on s.id=p.sujeito_id and s.criado_por_conta_id=c.id
  join public.vinculos_publicadores v on v.sujeito_id=s.id and v.conta_id=c.id
  join public.projetos pr on pr.id=$2
  join public.sujeitos_publicadores titular on titular.id=pr.sujeito_id
  left join lateral (
   select id from public.vinculos_colaboracao
   where projeto_id=pr.id and sujeito_id=s.id and status='ativo' for share
  ) membro on pr.sujeito_id<>s.id
  where c.auth_user_id=$1 and c.papel='publicador' and c.situacao='ativa' and c.organizacao_id is null
  and s.tipo='pessoa_fisica' and s.estado in ('pendente','ativo') and titular.estado in ('pendente','ativo')
  and v.atual and v.situacao='ativo' and v.papel_vinculo='titular' and 'ler_privado'=any(v.escopos)
  and (not $3::boolean or 'editar'=any(v.escopos))
  and (pr.sujeito_id=s.id or membro.id is not null)
  for share of c,p,s,v,pr,titular`,[actor,project,write]);
 if(!row)throw missing();
 return row;
}

export function createProjectDiscussion({transaction=withTransaction,actor=profileUser}:{
 transaction?:Transaction; actor?:()=>Promise<Actor|null>;
}={}){
 async function run<T>(project:string,operation:(sql:Sql,viewer:Access)=>Promise<T>,write=false){
  if(!uuid(project))throw missing();
  const user=await actor();
  if(!user?.id||!user.email_confirmed_at)throw new ActivityError(401,'Entre para acessar a conversa.');
  return transaction(async sql=>operation(sql,await access(sql,user.id,project,write)));
 }
 return {
  async read(project:string,before?:string,reference?:string){
   if(reference!==undefined&&(before!==undefined||!uuid(reference)))throw missing();
   if(before!==undefined&&(!/^[1-9][0-9]{0,18}$/.test(before)||(before.length===19&&before>'9223372036854775807')))throw missing();
   return run(project,async(sql,viewer)=>{
    const {rows}=await sql.query<DiscussionEntry>(
     `select id,ordem::text as ordem,tipo,texto,autor_nome as autor,criado_em::text as criado_em,
        case when autor_conta_id=$4 and autor_sujeito_id=$5 then atividade_id end as atividade_id
      from public.comentarios_projeto
      where projeto_id=$1 and ($2::bigint is null or ordem < $2) and ($3::uuid is null or id=$3)
      order by ordem desc limit 51`,[project,before??null,reference??null,viewer.conta_id,viewer.sujeito_id]);
    if(reference&&!rows.length)throw missing();
    const entries=rows.slice(0,50);
    return {title:viewer.titulo,subjectId:viewer.sujeito_id,viewerScope:viewerScope(viewer),canWrite:viewer.pode_editar,entries:entries.reverse(),older:rows.length>50?entries[0].ordem:null};
   });
  },
  async recover(project:string,operationId:string,expectedScope?:string){
   if(!uuid(operationId))throw missing();
   return run(project,async(sql,viewer)=>{
    checkScope(viewer,expectedScope);
    const {rows:[receipt]}=await sql.query<{id:string}>(`
     select id from public.comentarios_projeto
     where projeto_id=$1 and autor_conta_id=$2 and autor_sujeito_id=$3 and pedido_id=$4`,
    [project,viewer.conta_id,viewer.sujeito_id,operationId]);
    if(!receipt)throw missing();
    return {recovered:true as const,id:receipt.id};
   });
  },
  async send(project:string,value:unknown,expectedScope?:string){
   const command=parseEntry(value);
   return run(project,async(sql,viewer)=>{
    checkScope(viewer,expectedScope);
    if(command.activityId){
     const linked=await sql.query(`select id from public.atividades
        where id=$1 and projeto_id=$2 and criada_por_conta_id=$3 and criado_por_sujeito_id=$4
        for share`,[command.activityId,project,viewer.conta_id,viewer.sujeito_id]);
     if(!linked.rowCount)throw missing();
    }
    // A0: bind a stable operation to its original payload; a lost response
    // can recover that operation after a fresh authorization and never rewrites history.
    const {rows:[created]}=await sql.query<DiscussionEntry>(`
     insert into public.comentarios_projeto(projeto_id,autor_conta_id,autor_sujeito_id,autor_nome,pedido_id,tipo,texto,atividade_id)
     values($1,$2,$3,$4,$5,$6,$7,$8)
     on conflict(projeto_id,autor_conta_id,pedido_id) do nothing returning ${entryColumns}`,
     [project,viewer.conta_id,viewer.sujeito_id,viewer.nome_publico,command.key,command.kind,command.text,command.activityId]);
    if(created)return {entry:created,repeated:false};
    const {rows:[prior]}=await sql.query<DiscussionEntry&{command_matches:boolean}>(`
     select ${entryColumns}, (tipo=$4 and texto=$5 and atividade_id is not distinct from $6::uuid
      and autor_sujeito_id=$7) as command_matches
     from public.comentarios_projeto where projeto_id=$1 and autor_conta_id=$2 and pedido_id=$3`,
     [project,viewer.conta_id,command.key,command.kind,command.text,command.activityId,viewer.sujeito_id]);
    if(!prior?.command_matches)throw new ActivityError(409,'Este pedido já foi usado com outro conteúdo.');
    const {command_matches:_,...entry}=prior;
    void _;
    return {entry,repeated:true};
   },true);
  },
 };
}
export const projectDiscussion=createProjectDiscussion();
