import { betaInvitationDeliveryEnabled } from '../../../../lib/beta-admissions/admission.server';
import { notFound } from 'next/navigation';
import { listBetaInvitations } from '../../../../lib/beta-admissions/owner.server';
import { BetaAdmissionError } from '../../../../lib/beta-admissions/issue';
import { BetaAdmissionsPanel } from './panel';

export const dynamic='force-dynamic';
export const runtime='nodejs';

export default async function BetaParticipantsPage() {
  let invitations;
  try {
    invitations=await listBetaInvitations();
  } catch(error) {
    if (error instanceof BetaAdmissionError && error.status===403) notFound();
    return <section className="card"><h1>Participantes da Beta</h1><p role="alert">A administração da Beta está indisponível.</p></section>;
  }
  return <BetaAdmissionsPanel invitations={invitations} canSend={betaInvitationDeliveryEnabled()}/>;
}
