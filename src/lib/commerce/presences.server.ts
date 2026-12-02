import 'server-only';
import {withTransaction,type Sql} from '../database.server';
import {profileUser} from '../queries/profiles.server';
import {uuid} from '../activities/publication';
export type CommercialPresence={id:string;nome_publico:string;tipo:string;organizacao_legada_id:string|null;conta_id:string;papel_vinculo:'titular'|'representante';escopos:string[];canEdit:boolean;canSend:boolean};
// Commercial authority only. Memory, public curation and institutional ownership keep their existing contracts.
const selection=`select s.id,s.nome_publico,s.tipo,s.organizacao_legada_id,c.id as conta_id,v.papel_vinculo,v.escopos,
 ('editar'=any(v.escopos)) as "canEdit",
 ('enviar'=any(v.escopos) and (s.tipo='pessoa_fisica' or (s.estado='ativo' and (s.tipo<>'organizacao' or o.estado_validacao='validada')))) as "canSend"
 from public.sujeitos_publicadores s join public.vinculos_publicadores v on v.sujeito_id=s.id
 join public.contas_acesso c on c.id=v.conta_id
 left join public.organizacoes o on o.id=s.organizacao_legada_id
 where c.auth_user_id=$1 and c.situacao='ativa' and c.papel in ('publicador','organizacao','editor','administrador')
 and v.atual and v.situacao='ativo' and s.estado in ('pendente','ativo')
 and 'ler_privado'=any(v.escopos) and $2=any(v.escopos)
 and (s.tipo<>'organizacao' or o.estado_validacao<>'suspensa')
 and (v.papel_vinculo='titular' or (v.papel_vinculo='representante' and s.tipo='organizacao' and s.estado='ativo' and o.estado_validacao='validada'))
 and (s.tipo<>'pessoa_fisica' or exists(select 1 from public.pessoas_fisicas p where p.sujeito_id=s.id and p.conta_id=c.id))`;
export async function commercialPresence(sql:Sql,auth:string,subject:string,operation:'read'|'edit'|'send'='read',lock=false){
 if(!uuid(subject))return null;
 return(await sql.query<CommercialPresence>(selection+' and s.id=$3 limit 1'+(lock?' for update of s,c,v':''),[auth,{read:'ler_privado',edit:'editar',send:'enviar'}[operation],subject])).rows[0]??null;
}
export async function commercialPresences(){const u=await profileUser();if(!u?.email_confirmed_at)return null;return withTransaction(async sql=>(await sql.query<CommercialPresence>(selection+' order by s.nome_publico,s.id',[u.id,'ler_privado'])).rows.map(p=>({id:p.id,name:p.nome_publico,canEdit:p.canEdit,canSend:p.canSend,canManageCapabilities:p.papel_vinculo==='titular'})));}
