import 'server-only';
import type { SupabaseClient } from '@supabase/supabase-js';
import { createAccessDependencies } from './supabase-access.server';
import { FlowError, type AuthGateway } from './flow.server';
import { appOrigin, mutationOrigins } from '../supabase/config.server';
import { withTransaction } from '../database.server';
import { admitBetaSignIn, betaInvitationCurrent, betaRecoveryAllowed, dynamicBetaAdmissions, dynamicBetaParticipant, recordAcceptedBetaInvite, requireBetaParticipant } from '../beta-admissions/admission.server';
import { BetaAdmissionError } from '../beta-admissions/issue';

export function createGateway(user: SupabaseClient, admin: () => SupabaseClient, clearCookies: () => void, redirectOrigin?: string): AuthGateway {
  const result=(response: {data: {user?: unknown;session?: unknown};error: unknown}) => ({
    user: response.data?.user as Awaited<ReturnType<AuthGateway['currentUser']>>,
    session: Boolean(response.data?.session), error: response.error as {status?:number;code?:string}|null,
  });
  const confirmationUrl=()=>{
    const canonical=appOrigin();
    if(redirectOrigin!==undefined&&!mutationOrigins(canonical).includes(redirectOrigin))throw new FlowError(403,'Origem não permitida.');
    return `${redirectOrigin??canonical}/auth/confirm`;
  };
  const dynamicAdmissions=dynamicBetaAdmissions();
  async function verifyAdmission(action:()=>Promise<void>){
    try{await action();}catch(error){
      if(error instanceof BetaAdmissionError&&error.status===403)throw new FlowError(403,'Acesso indisponível para esta conta.');
      throw error;
    }
  }
  return {
    ...(dynamicAdmissions?{
      async admitLogin(identity: NonNullable<Awaited<ReturnType<AuthGateway['currentUser']>>>) {
        await verifyAdmission(()=>admitBetaSignIn(identity.id,identity.app_metadata?.digitap_beta_generation));
      },
      async recordBetaInvite(identity: NonNullable<Awaited<ReturnType<AuthGateway['currentUser']>>>) {
        await verifyAdmission(()=>recordAcceptedBetaInvite(identity.id,identity.app_metadata?.digitap_beta_generation));
      },
      async validateBetaReset(identity: NonNullable<Awaited<ReturnType<AuthGateway['currentUser']>>>) {
        if(!await dynamicBetaParticipant(identity.id))throw new FlowError(403,'Acesso indisponível para esta conta.');
      },
      async validateBetaInvite(identity: NonNullable<Awaited<ReturnType<AuthGateway['currentUser']>>>) {
        if (!await betaInvitationCurrent(identity.id,identity.app_metadata?.digitap_beta_generation)) {
          throw new FlowError(403,'Este convite da Beta não está vigente.');
        }
      },
    }:{}),
    async signUp(email,password){return result(await user.auth.signUp({email,password,options:{emailRedirectTo:confirmationUrl()}}));},
    async signUpPF(email,password,name){return result(await user.auth.signUp({email,password,options:{emailRedirectTo:confirmationUrl(),data:{tipo:'pessoa_fisica',...(name!==undefined?{nome_publico:name}:{})}}}));},
    async signIn(email,password){return result(await user.auth.signInWithPassword({email,password}));},
    async recover(email){
      if(dynamicAdmissions&&!await betaRecoveryAllowed(email))return {};
      return {error:(await user.auth.resetPasswordForEmail(email,{redirectTo:confirmationUrl()})).error};
    },
    async verify(token_hash,type){return result(await user.auth.verifyOtp({token_hash,type}));},
    async changePassword(password){return result(await user.auth.updateUser({password}));},
    async logout(){try{return {error:(await user.auth.signOut({scope:'local'})).error};}finally{clearCookies();}},
    async currentUser(){
      const {data,error}=await user.auth.getUser();
      if(error){if([400,401,403].includes(error.status??0))return null;throw new FlowError(503,'Serviço indisponível. Tente novamente.');}
      if(dynamicAdmissions&&data.user?.id&&!await dynamicBetaParticipant(data.user.id))return null;
      return data.user;
    },
    async account(userId){return createAccessDependencies(user,admin()).findAccount(userId);},
    async registerOrganization(userId,name,channel){
      const {data,error}=await admin().rpc('criar_organizacao_com_sujeito',{p_auth_user_id:userId,p_nome_publico:name,p_canal_publico:channel??null});
      if(error)throw new FlowError(error.code==='42501'?403:503,error.code==='42501'?'Acesso indisponível para esta conta.':'Serviço indisponível. Tente novamente.');
      if(typeof data!=='string')throw new FlowError(503,'Serviço indisponível. Tente novamente.');
      return {organizacao_id:data};
    },
    async registerPerson(userId,name){
      if(dynamicAdmissions){
        let subject: string | undefined;
        await verifyAdmission(()=>withTransaction(async sql=>{
          await requireBetaParticipant(sql,userId);
          const result=await sql.query<{id:string}>('select public.criar_pf_com_sujeito($1,$2) id',[userId,name]);
          subject=result.rows[0]?.id;
        }));
        if(!subject)throw new FlowError(503,'Serviço indisponível. Tente novamente.');
        return {sujeito_id:subject};
      }
      const {data,error}=await admin().rpc('criar_pf_com_sujeito',{p_auth_user_id:userId,p_nome_publico:name});
      if(error)throw new FlowError(error.code==='42501'?403:503,error.code==='42501'?'Acesso indisponível para esta conta.':'Serviço indisponível. Tente novamente.');
      if(typeof data!=='string')throw new FlowError(503,'Serviço indisponível. Tente novamente.');
      return {sujeito_id:data};
    },
  };
}
