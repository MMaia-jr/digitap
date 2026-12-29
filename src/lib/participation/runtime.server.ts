import 'server-only';
import {createParticipationService} from './service';
import type {ConfirmationCommand,OwnConfirmation,ConfirmationCounts,PublicParticipationSummary} from './types';
import {userClient} from '../supabase/server';
import {adminClient} from '../supabase/admin.server';
import {ActivityError} from '../activities/domain';
import {queryPersonState} from '../auth/person-access.server';
import {withTransaction,type Sql} from '../database.server';
import {createPublicQueries,publicActivities} from '../queries/public.server';
import {FlowError} from '../auth/flow.server';
import {handleMutation,privateHeaders} from '../auth/http.server';
import {appOrigin} from '../supabase/config.server';

async function requireVisibleActivity(id:string,sql?:Sql){
 try{
  const queries=sql?createPublicQueries({transaction:operation=>operation(sql)}):publicActivities;
  await queries.get(id);
 }
 catch(error){
  if(error instanceof ActivityError&&error.status===404)throw new FlowError(404,'Atividade não encontrada.');
  throw error;
 }
}

export async function participationService(){
 const client=await userClient();
 // Mutations and owner counts use session-derived identity, rechecked in SQL.
 // The public summary RPC exposes only counts and explicitly consented names.
 const rpc=async<T>(name:string,args:Record<string,unknown>):Promise<T>=>{
  const {data,error}=await adminClient().rpc(name,args);
  if(error)throw error;
  return data as T;
 };
 return createParticipationService({
  async verifyUser(){
   const {data,error}=await client.auth.getUser();
   if(error){if([400,401,403].includes(error.status??0))return null;throw new Error('Auth indisponível');}
   return data.user;
  },
  repository:{
   async register(id:string,userId:string,command:ConfirmationCommand){
    if(process.env.DIGITAP_BETA_PERIMETER==='closed'){
     return withTransaction(async sql=>{
      const access=await queryPersonState(sql,userId,'ler_privado');
      if(access.kind!=='ready')throw new FlowError(403,'Acesso indisponível para esta conta.');
      const result=await sql.query<{organizacao_id:string|null;sujeito_id:string|null}>(
       'select organizacao_id,sujeito_id from public.atividades where id=$1 for share',[id]);
      const activity=result.rows[0];
      if(!activity)throw new FlowError(404,'Atividade não encontrada.');
      if(activity.organizacao_id)await sql.query('select id from public.organizacoes where id=$1 for share',[activity.organizacao_id]);
      if(activity.sujeito_id)await sql.query('select id from public.sujeitos_publicadores where id=$1 for share',[activity.sujeito_id]);
      await requireVisibleActivity(id,sql);
      const {rows}=await sql.query<{confirmation:OwnConfirmation}>(
       'select public.registrar_confirmacao($1,$2,$3,$4,$5,$6) as confirmation',
       [userId,id,command.tipo,command.whatsapp,command.acompanhantes,command.mostrar_nome]);
      return rows[0].confirmation;
     });
    }
    await requireVisibleActivity(id);
    return rpc<OwnConfirmation>('registrar_confirmacao',{p_auth_user_id:userId,p_atividade_id:id,p_tipo:command.tipo,p_whatsapp:command.whatsapp,p_acompanhantes:command.acompanhantes,p_mostrar_nome:command.mostrar_nome});
   },
   async summary(id:string){await requireVisibleActivity(id);return rpc<PublicParticipationSummary>('resumo_publico_confirmacoes',{p_atividade_id:id});},
   async own(id:string){
    // Carry the caller's JWT: RLS allows only the caller's own confirmation.
    const {data,error}=await client.from('confirmacoes').select('tipo,acompanhantes,mostrar_nome').eq('atividade_id',id).maybeSingle();
    if(error)throw error;
    return data as OwnConfirmation|null;
   },
   counts(id:string,userId:string){return rpc<ConfirmationCounts>('contadores_confirmacoes_organizador',{p_auth_user_id:userId,p_atividade_id:id});},
  },
 });
}
export async function participationResponse(operation:()=>Promise<unknown>){
 try{return Response.json(await operation(),{headers:privateHeaders});}
 catch(error){const known=error instanceof FlowError;return Response.json({message:known?error.message:'Serviço indisponível. Tente novamente.'},{status:known?error.status:503,headers:privateHeaders});}
}
export async function participationMutation(request:Request,id:string){
 try{return await handleMutation(request,appOrigin(),async input=>{
  const service=await participationService();
  const confirmacao=await service.confirm(id,input);
  return {message:confirmacao.tipo==='apoio'?'Apoio registrado.':'Intenção registrada. Isso não confirma presença.',confirmacao};
 });}catch{return Response.json({message:'Serviço indisponível. Tente novamente.'},{status:503,headers:privateHeaders});}
}
