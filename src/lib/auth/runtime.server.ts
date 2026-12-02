import 'server-only';
import { userClient, clearAuthCookies } from '../supabase/server';
import { adminClient } from '../supabase/admin.server';
import { createGateway } from './gateway.server';
import { executeAuth, validateAuthInput, FlowError, type AuthAction } from './flow.server';
import { handleMutation, privateHeaders } from './http.server';
import { appOrigin } from '../supabase/config.server';
import { controlledAccess } from './controlled-access';
export async function mutation(action:AuthAction,request:Request){
  let origin: string;
  try {
    origin = appOrigin();
  } catch {
    return Response.json({message:'Serviço indisponível. Tente novamente.'},{status:503,headers:privateHeaders});
  }
  return handleMutation(request,origin,async input=>{
    validateAuthInput(action,input);
    if (controlledAccess() && (action === 'signup' || action === 'signup_pf')) {
      throw new FlowError(403,'A criação de contas está disponível somente por convite.');
    }
    const clear = await clearAuthCookies();
    let cleared = false;
    const clearOnce = () => {
      if (!cleared) {
        clear();
        cleared = true;
      }
    };
    try {
      const client=await userClient();
      const gateway=createGateway(client,adminClient,clearOnce,request.headers.get('origin')??origin);
      return await executeAuth(action,input,gateway);
    } finally {
      // Only after origin and payload validation; never clear on a cross-site POST.
      if (action === 'signout') clearOnce();
    }
  });
}
