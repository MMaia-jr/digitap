import 'server-only';
import { ActivityError } from '../activities/domain';
import { uuid } from '../activities/publication';
import { withTransaction } from '../database.server';
import { collaborationUser, ownedProject, type collaborationRoles } from '../queries/collaboration.server';
import { ownedProfile } from '../queries/profiles.server';
import { canActInGroup } from './hylo-group-policy';
import { privateCommunityEnabled } from './config.server';
import type { CommunityEntry } from '../../components/CommunityWorkspace';

export async function privateCommunityDirectory() {
 if(!privateCommunityEnabled())throw new ActivityError(404,'Comunidade indisponível.');
 const user=await collaborationUser();
 return withTransaction(async sql=>{
  const {rows:[presence]}=await sql.query<{id:string}>(`
   select s.id from public.contas_acesso a
   join public.pessoas_fisicas pf on pf.conta_id=a.id
   join public.sujeitos_publicadores s on s.id=pf.sujeito_id and s.criado_por_conta_id=a.id
   join public.vinculos_publicadores v on v.sujeito_id=s.id and v.conta_id=a.id
   where a.auth_user_id=$1 and a.papel in ('publicador','editor') and a.situacao='ativa'
   and a.organizacao_id is null and s.tipo='pessoa_fisica' and s.estado in ('pendente','ativo')
   and v.atual and v.situacao='ativo' and v.papel_vinculo='titular' and 'ler_privado'=any(v.escopos)
   for share of a,pf,s,v`,[user.id]);
  if(!presence)throw new ActivityError(404,'Comunidade indisponível.');
  const owner=await ownedProfile(sql,user.id,presence.id);
  const {rows}=await sql.query<CommunityEntry>(`
   select p.id as "projectId",p.titulo as "projectName",g.id as "groupId",g.nome as "groupName",
          c.id as "communityId",c.nome as "communityName",(p.sujeito_id=$1 and $2::boolean) as "canManage"
   from public.projetos p join public.sujeitos_publicadores t on t.id=p.sujeito_id
   left join public.grupos_privados g on g.projeto_id=p.id
   left join public.comunidades_privadas c on c.id=g.comunidade_id
   left join lateral (
    select v.id from public.vinculos_colaboracao v
    where v.projeto_id=p.id and v.sujeito_id=$1 and v.status='ativo' and v.grupo_privado_id=g.id
    for share of v
   ) membro on true
   where t.estado in ('pendente','ativo') and (
    (p.sujeito_id=$1 and (g.id is not null or $2::boolean)) or membro.id is not null
   )
   order by g.id is null, c.nome, g.nome, p.titulo, p.id`,[presence.id,Boolean(owner)]);
  return rows;
 });
}

type Group = {id:string;nome:string;comunidade:string};
type Change = {kind:'create';communityName:string;groupName:string;communityId?:string}
 | {kind:'add'|'remove';membershipId:string;groupId:string};

function validatedName(value:string) {
 const name=value.trim().normalize('NFC');
 if(name.length<3||name.length>120)throw new ActivityError(422,'Informe um nome de 3 a 120 caracteres.');
 return name;
}

export function createPrivateCommunity({transaction=withTransaction,actor=collaborationUser,
 projectOwner=ownedProject,profileOwner=ownedProfile}={}) {
 return async (projectId:string,change?:Change)=>{
  if(!privateCommunityEnabled()||!uuid(projectId))throw new ActivityError(404,'Grupo indisponível.');
  const user=await actor();
  return transaction(async sql=>{
   const {project,owner}=await projectOwner(sql,user.id,projectId);
   // Use the existing PF authority and keep it valid through the group operation.
   const current=await profileOwner(sql,user.id,owner.id,true);
   if(current?.tipo!=='pessoa_fisica'||current.conta_id!==owner.conta_id){
    throw new ActivityError(404,'Grupo indisponível.');
   }
   const {rows:[group]}=await sql.query<Group>(`
    select g.id,g.nome,c.nome as comunidade
    from public.grupos_privados g join public.comunidades_privadas c on c.id=g.comunidade_id
    where g.projeto_id=$1 and g.titular_id=$2 for share of g,c`,[project.id,owner.id]);
   const communityRecord=!group&&(change?.kind==='create'||!change)
    ?(await sql.query<{id:string;nome:string}>('select id,nome from public.comunidades_privadas where titular_id=$1 for share',[owner.id])).rows[0]
    :undefined;
   const existingCommunity=communityRecord?.nome;
   if(change?.kind==='create'){
    if(group)throw new ActivityError(409,'O projeto já tem um grupo privado.');
    if(change.communityId!==undefined&&(!uuid(change.communityId)||communityRecord?.id!==change.communityId)){
     throw new ActivityError(404,'Comunidade indisponível.');
    }
    const community=existingCommunity??validatedName(change.communityName);
    if(existingCommunity&&change.communityName&&validatedName(change.communityName)!==existingCommunity){
     throw new ActivityError(409,'Já existe uma comunidade. Reabra a página para usar o nome atual.');
    }
    const name=validatedName(change.groupName);
    await sql.query(`insert into public.comunidades_privadas(titular_id,nome)
     values($1,$2) on conflict(titular_id) do nothing`,[owner.id,community]);
    const inserted=await sql.query(`insert into public.grupos_privados(comunidade_id,titular_id,projeto_id,nome)
     select id,titular_id,$2,$3 from public.comunidades_privadas where titular_id=$1 and nome=$4
     on conflict(projeto_id) do nothing returning id`,[owner.id,project.id,name,community]);
    if(!inserted.rowCount)throw new ActivityError(409,'A comunidade ou o grupo mudou. Reabra a página.');
   }else if(change){
    // Administration is the explicit responsibility of the current project owner.
    if(!group||!canActInGroup({groupId:group.id,active:true,responsibilities:['administrar']},change.groupId,'administrar')){
     throw new ActivityError(404,'Grupo indisponível.');
    }
    if(!uuid(change.membershipId))throw new ActivityError(422,'Vínculo inválido.');
    const changed=await sql.query(`update public.vinculos_colaboracao
     set grupo_privado_id=case when $4::boolean then $3::uuid else null end
     where id=$1 and projeto_id=$2 and status='ativo'
     and (($4 and grupo_privado_id is null) or (not $4 and grupo_privado_id=$3))
     returning id`,[change.membershipId,project.id,group.id,change.kind==='add']);
    if(!changed.rowCount)throw new ActivityError(409,'O vínculo mudou. Atualize a página.');
   }
   if(change)return {project,group,existingCommunity,members:[],ownerName:current.nome_publico};
   const members=group?(await sql.query<{id:string;nome_publico:string;papel:keyof typeof collaborationRoles;participa:boolean}>(`
    select v.id,s.nome_publico,v.papel,(v.grupo_privado_id is not distinct from $2::uuid) as participa
    from public.vinculos_colaboracao v join public.sujeitos_publicadores s on s.id=v.sujeito_id
    where v.projeto_id=$1 and v.status='ativo' order by s.nome_publico,v.id`,[project.id,group.id])).rows:[];
   return {project,group,existingCommunity,members,ownerName:current.nome_publico};
  });
 };
}

export const privateCommunity=createPrivateCommunity();

type CreatedGroup = {id:string;projectId:string};

export function createCommunityProjectGroup({transaction=withTransaction,actor=collaborationUser,
 profileOwner=ownedProfile}={}) {
 return async (communityId:string,groupName:string,requestId:string)=>{
  if(!privateCommunityEnabled()||!uuid(communityId)||!uuid(requestId)){
   throw new ActivityError(404,'Comunidade indisponível.');
  }
  const user=await actor();
  return transaction(async sql=>{
   const {rows:[community]}=await sql.query<{titular_id:string}>(`
    select titular_id from public.comunidades_privadas where id=$1`,[communityId]);
   const owner=community&&await profileOwner(sql,user.id,community.titular_id,true);
   if(owner?.tipo!=='pessoa_fisica')throw new ActivityError(404,'Comunidade indisponível.');
   const name=validatedName(groupName);
   const {rows:[locked]}=await sql.query(`
    select id from public.comunidades_privadas where id=$1 and titular_id=$2 for update`,[communityId,owner.id]);
   if(!locked)throw new ActivityError(404,'Comunidade indisponível.');
   const {rows:[previous]}=await sql.query<CreatedGroup & {nome:string}>(`
    select id,projeto_id as "projectId",nome from public.grupos_privados
    where comunidade_id=$1 and (id=$2 or lower(nome)=lower($3))
    order by (id=$2) desc,id limit 1`,[communityId,requestId,name]);
   if(previous){
    if(previous.id===requestId.toLowerCase()&&previous.nome===name)return {id:previous.id,projectId:previous.projectId};
    throw new ActivityError(409,'Já existe um grupo com este nome. Use outro nome ou abra o grupo existente.');
   }
   // New groups get an ordinary background project, with no activities or members
   // copied from the community. Both records are committed in the same statement.
   const {rows:[created]}=await sql.query<CreatedGroup>(`
    with projeto as (
     insert into public.projetos(sujeito_id,titulo,ano)
     values ($2,$3,extract(year from current_date)::integer) returning id
    )
    insert into public.grupos_privados(id,comunidade_id,titular_id,projeto_id,nome)
    select $4,$1,$2,id,$3 from projeto returning id,projeto_id as "projectId"`,
   [communityId,owner.id,name,requestId]);
   return created;
  });
 };
}

export const communityProjectGroup=createCommunityProjectGroup();
