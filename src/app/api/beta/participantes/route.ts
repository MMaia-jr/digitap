import { FlowError } from '../../../../lib/auth/flow.server';
import { handleMutation } from '../../../../lib/auth/http.server';
import { betaInvitationDeliveryEnabled } from '../../../../lib/beta-admissions/admission.server';
import { BetaAdmissionError } from '../../../../lib/beta-admissions/issue';
import { inviteBetaParticipant, revokeBetaParticipant } from '../../../../lib/beta-admissions/owner.server';
import { appOrigin } from '../../../../lib/supabase/config.server';

export const runtime = 'nodejs';

export async function POST(request: Request) {
  return handleMutation(request, appOrigin(), async input => {
    if (!input || typeof input !== 'object' || Array.isArray(input)) throw new FlowError(400,'Pedido inválido.');
    const {action,id,email,...other} = input as Record<string,unknown>;
    if (Object.keys(other).length || typeof id !== 'string') throw new FlowError(400,'Pedido inválido.');
    try {
      if(action==='invite'&&typeof email==='string'){
        if(!betaInvitationDeliveryEnabled())throw new FlowError(403,'O envio de convites está fechado neste ambiente.');
        const result=await inviteBetaParticipant(id,email);
        return {message:result.status==='provider_accepted'?'Envio aceito. A entrega ainda não foi confirmada.':'Consulte o estado registrado. O envio não será repetido automaticamente.'};
      }
      if(action==='revoke'&&email===undefined){
        await revokeBetaParticipant(id);
        return {message:'Acesso revogado.'};
      }
    } catch(error) {
      if (error instanceof BetaAdmissionError) throw new FlowError(error.status,error.message);
      throw error;
    }
    throw new FlowError(400,'Pedido inválido.');
  });
}
