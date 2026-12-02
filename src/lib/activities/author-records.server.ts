import 'server-only';
import {withTransaction,type Transaction} from '../database.server';
import {profileUser,ownedProfile} from '../queries/profiles.server';
import {publicActivities} from '../queries/public.server';
import {ActivityError} from './domain';
import {uuid} from './publication';

export type AuthorRecord = {id:string;atividade_id:string;sujeito_id:string;nome_publico:string;texto:string;publica:boolean;versao:number;atualizado_em:string;pode_editar:boolean};
type Dependencies = {
 transaction:Transaction;
 actor:typeof profileUser;
 owner:typeof ownedProfile;
 published:typeof publicActivities.get;
};
const publiclyEligibleAuthor = `(s.tipo='pessoa_fisica' or (
 s.estado='ativo' and (s.tipo<>'organizacao' or o.estado_validacao='validada')
))`;
export function createAuthorRecords(deps:Dependencies) {
 async function publicActivity(id:string) {
  if (!uuid(id)) throw new ActivityError(404,'Atividade não encontrada.');
  await deps.published(id);
 }
 return {
  async bySubject(subjectId:string,privateView=false) {
   if(!uuid(subjectId))throw new ActivityError(404,'Presença não encontrada.');
   const actor=privateView?await deps.actor():null;
   const rows=await deps.transaction(async sql=>{
    if(privateView) {
     if(!actor?.email_confirmed_at || !await deps.owner(sql,actor.id,subjectId))
      throw new ActivityError(403,'Presença indisponível para este acesso.');
    }
    return (await sql.query<AuthorRecord>(`select r.id,r.atividade_id,r.sujeito_id,s.nome_publico,r.texto,
      (r.publica and ${publiclyEligibleAuthor}) as publica,r.versao,r.atualizado_em
      from public.registros_autorais r join public.sujeitos_publicadores s on s.id=r.sujeito_id
      left join public.organizacoes o on o.id=s.organizacao_legada_id
      where r.sujeito_id=$1 and s.estado in ('pendente','ativo') and ((r.publica and ${publiclyEligibleAuthor}) or $2)
      order by r.atualizado_em desc,r.id`,[subjectId,privateView])).rows;
   });
   const visible:Array<AuthorRecord&{atividade_titulo:string}>=[];
   for(const row of rows) {
    try {
     const activity=await deps.published(row.atividade_id);
     visible.push({...row,atividade_titulo:activity.titulo});
    } catch(error) {
     if(!(error instanceof ActivityError&&error.status===404))throw error;
    }
   }
   return visible;
  },
  async list(activityId:string) {
   await publicActivity(activityId);
   const actor=await deps.actor().catch(()=>null);
   return deps.transaction(async sql=>{const rows=(await sql.query<AuthorRecord>(`select r.id,r.atividade_id,r.sujeito_id,s.nome_publico,r.texto,
     (r.publica and ${publiclyEligibleAuthor}) as publica,r.versao,r.atualizado_em,
     exists(select 1 from public.vinculos_publicadores v join public.contas_acesso c on c.id=v.conta_id
       where v.sujeito_id=r.sujeito_id and c.auth_user_id=$2 and c.situacao='ativa'
       and v.atual and v.situacao='ativo' and v.papel_vinculo='titular' and 'editar'=any(v.escopos)) as pode_editar
     from public.registros_autorais r join public.sujeitos_publicadores s on s.id=r.sujeito_id
     left join public.organizacoes o on o.id=s.organizacao_legada_id
     where r.atividade_id=$1 and s.estado in ('pendente','ativo') and ((r.publica and ${publiclyEligibleAuthor}) or
       exists(select 1 from public.vinculos_publicadores v join public.contas_acesso c on c.id=v.conta_id
        where v.sujeito_id=r.sujeito_id and c.auth_user_id=$2 and c.situacao='ativa'
        and v.atual and v.situacao='ativo' and v.papel_vinculo='titular' and 'editar'=any(v.escopos)))
     order by r.criado_em,r.id`,[activityId,actor?.email_confirmed_at?actor.id:null])).rows;
    const visible:AuthorRecord[]=[];
    for(const row of rows) {
     const owner=actor?.email_confirmed_at?await deps.owner(sql,actor.id,row.sujeito_id):null;
     if(row.publica||owner)visible.push({...row,pode_editar:Boolean(owner)});
    }
    return visible;
   });
  },
  async save(activityId:string,input:unknown) {
   if (!input || typeof input!=='object' || Array.isArray(input)) throw new ActivityError(422,'Confira os campos.');
   const data=input as Record<string,unknown>;
   if (Object.keys(data).some(key=>!['sujeito_id','texto','publica','versao'].includes(key)) ||
       !uuid(data.sujeito_id) || typeof data.texto!=='string' || typeof data.publica!=='boolean' ||
       !Number.isSafeInteger(data.versao) || Number(data.versao)<0 || Number(data.versao)>=2147483646) throw new ActivityError(422,'Confira os campos.');
   const text=data.texto.trim().normalize('NFC');
   if (text.length<20 || text.length>5000 || /[<>\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(text)) throw new ActivityError(422,'Escreva de 20 a 5000 caracteres sem HTML.');
   const actor=await deps.actor();
   if (!actor?.email_confirmed_at) throw new ActivityError(401,'Entre com uma conta confirmada.');
   await publicActivity(activityId);
   return deps.transaction(async sql=>{
    const subject=await deps.owner(sql,actor.id,String(data.sujeito_id),true);
    if (!subject) throw new ActivityError(403,'Você não pode escrever por esta presença.');
    if(data.publica&&!subject.pode_publicar_relato)throw new ActivityError(403,'Esta presença não tem autorização para publicar relatos.');
    if (data.versao===0) {
     const result=await sql.query(`insert into public.registros_autorais(atividade_id,sujeito_id,criado_por_conta_id,texto,publica)
       values($1,$2,$3,$4,$5) on conflict(atividade_id,sujeito_id) do nothing returning id,versao`,
      [activityId,data.sujeito_id,subject.conta_id,text,data.publica]);
     if (!result.rows[0]) throw new ActivityError(409,'Já existe um registro desta presença. Recarregue antes de editar.');
     return result.rows[0];
    }
    const result=await sql.query(`update public.registros_autorais set texto=$3,publica=$4,versao=versao+1,atualizado_em=clock_timestamp()
      where atividade_id=$1 and sujeito_id=$2 and versao=$5 returning id,versao`,[activityId,data.sujeito_id,text,data.publica,data.versao]);
    if (!result.rows[0]) throw new ActivityError(409,'Este registro mudou. Recarregue antes de editar.');
    return result.rows[0];
   });
  },
 };
}
export const authorRecords=createAuthorRecords({transaction:withTransaction,actor:profileUser,owner:ownedProfile,published:id=>publicActivities.get(id)});
