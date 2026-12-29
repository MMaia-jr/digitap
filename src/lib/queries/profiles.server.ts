import 'server-only';
import { requireBetaParticipant } from '../beta-admissions/admission.server';
import {publicMemory} from '../memory/read.server';
import {hasPublicIdentity} from '../portfolio-media/identity-publication.server';
import {withTransaction,type Sql} from '../database.server';
import {userClient} from '../supabase/server';
import {adminClient} from '../supabase/admin.server';
import {createGateway} from '../auth/gateway.server';
import {ActivityError} from '../activities/domain';
import {uuid,type PublicPublisher} from '../activities/publication';
import {publicActivities} from './public.server';
type Subject=PublicPublisher&{organizacao_legada_id:string|null;bio:string|null;canal_publico:string|null};
type Owner=Subject&{conta_id:string;pode_publicar_relato:boolean};
export async function profileUser(){
 return createGateway(await userClient(),adminClient,()=>{}).currentUser();
}
const ownerSelection = `select s.id,s.nome_publico,s.tipo,s.organizacao_legada_id,s.bio,o.canal_publico,c.id as conta_id,
  (s.tipo='pessoa_fisica' or (
    s.estado='ativo' and 'publicar'=any(v.escopos) and
    (s.tipo<>'organizacao' or o.estado_validacao='validada')
  )) as pode_publicar_relato
  from public.sujeitos_publicadores s join public.vinculos_publicadores v on v.sujeito_id=s.id
  join public.contas_acesso c on c.id=v.conta_id
  left join public.organizacoes o on o.id=s.organizacao_legada_id
  where c.auth_user_id=$1 and c.situacao='ativa'
   and c.papel in ('publicador','organizacao','editor','administrador')
   and s.estado in ('pendente','ativo') and v.atual and v.situacao='ativo'
   and (s.tipo<>'organizacao' or o.estado_validacao<>'suspensa')
   and v.papel_vinculo='titular' and 'editar'=any(v.escopos)
   and (s.tipo<>'pessoa_fisica' or exists(select 1 from public.pessoas_fisicas p where p.sujeito_id=s.id and p.conta_id=c.id))`;
export async function editablePresences(){
 const user=await profileUser();
 if(!user?.email_confirmed_at)return null;
 return withTransaction(async sql => {
  const {rows}=await sql.query<Owner>(ownerSelection+' order by s.nome_publico,s.id',[user.id]);
  return rows.map(({id,nome_publico,tipo,pode_publicar_relato})=>({id,name:nome_publico,type:tipo,canPublishAuthorRecord:pode_publicar_relato}));
 });
}
export async function ownedProfile(sql:Sql,userId:string,subjectId:string,write=false){
 await requireBetaParticipant(sql,userId);
 const query=ownerSelection+' and s.id=$2 limit 1'+(write?' for update of s,c,v':'');
 return (await sql.query<Owner>(query,[userId,subjectId])).rows[0]??null;
}
export async function publicProfile(id:string){
 if(!uuid(id))throw new ActivityError(404,'Perfil não encontrado.');
 const subject=await withTransaction(async sql=>(await sql.query<Subject>(`select s.id,s.nome_publico,s.tipo,s.organizacao_legada_id,s.bio,o.canal_publico
  from public.sujeitos_publicadores s left join public.organizacoes o on o.id=s.organizacao_legada_id
  where s.id=$1 or s.organizacao_legada_id=$1 order by (s.id=$1) desc limit 1`,[id])).rows[0]);
 if(!subject)throw new ActivityError(404,'Perfil não encontrado.');
 const activities=await publicActivities.byPublisher(subject.id);
 const memories=await publicMemory.list({subjectId:subject.id});
 let owner:Owner|null=null;
 try{const user=await profileUser();if(user?.email_confirmed_at)owner=await withTransaction(sql=>ownedProfile(sql,user.id,subject.id));}catch{/* Public content remains readable when the private identity service is unavailable. */}
 if(!activities.length&&!memories.length&&!owner&&!await withTransaction(sql=>hasPublicIdentity(sql,subject.id))){
  const {authorRecords}=await import('../activities/author-records.server');
  if(!(await authorRecords.bySubject(subject.id)).length)throw new ActivityError(404,'Perfil não encontrado.');
 }
 return {subject,activities,memories,canEdit:Boolean(owner)};
}
