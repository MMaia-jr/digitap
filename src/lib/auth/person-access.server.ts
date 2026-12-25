import 'server-only';
import { requireBetaParticipant } from '../beta-admissions/admission.server';
import {withTransaction,type Sql} from '../database.server';
import {userClient} from '../supabase/server';
import {adminClient} from '../supabase/admin.server';
import {createGateway} from './gateway.server';
export async function personState(){
 try{
  const user=await createGateway(await userClient(),adminClient,()=>{}).currentUser();
  if(!user?.id)return {kind:'login' as const};
  if(!user.email_confirmed_at)return {kind:'forbidden' as const};
  return await personStateForUser(user.id);
 }catch{return {kind:'unavailable' as const};}
}

// The caller supplies a verified Auth identity, never one received from the client payload.
export async function personStateForUser(userId:string){
 return withTransaction(sql=>queryPersonState(sql,userId));
}

export type PilotPersonScope='ler_privado'|'editar';

// Supplying a pilot scope holds the account and presence authority until the caller's transaction ends.
export async function queryPersonState(sql:Sql,userId:string,pilotScope?:PilotPersonScope){
 await requireBetaParticipant(sql,userId);
 const person=(await sql.query<{sujeito_id:string;nome_publico:string;estado:string}>(`select s.id as sujeito_id,s.nome_publico,s.estado
  from public.contas_acesso c join public.pessoas_fisicas p on p.conta_id=c.id
  join public.sujeitos_publicadores s on s.id=p.sujeito_id
  join public.vinculos_publicadores v on v.conta_id=c.id and v.sujeito_id=s.id
  where c.auth_user_id=$1 and c.papel in ('publicador','editor','administrador') and c.situacao='ativa' and c.organizacao_id is null
    and s.tipo='pessoa_fisica' and s.estado in ('pendente','ativo') and s.criado_por_conta_id=c.id
    and v.atual and v.situacao='ativo' and v.papel_vinculo='titular' and 'ler_privado'=any(v.escopos)
    ${pilotScope?"and c.papel='publicador' and $2=any(v.escopos) for share of c,p,s,v":''}`,
  pilotScope?[userId,pilotScope]:[userId])).rows[0];
 return person?{kind:'ready' as const,person}:{kind:'forbidden' as const};
}
