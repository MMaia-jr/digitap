'use client';

import { useRef, useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import type { AdmissionStatus } from '../../../../lib/beta-admissions/issue';

const labels: Record<AdmissionStatus,string> = {
  reserved:'Vaga reservada',
  sending:'Envio iniciado',
  provider_accepted:'Envio aceito, entrega não confirmada',
  uncertain:'Envio inconclusivo',
  active:'Acesso ativo',
  revoked:'Acesso revogado',
};

type Invitation = {id:string;email:string;status:AdmissionStatus;updatedAt:string;inviteAccepted:boolean};

export function BetaAdmissionsPanel({invitations,canSend}: {invitations:Invitation[];canSend:boolean}) {
  const router=useRouter();
  const busy=useRef(false);
  const operation=useRef<{id:string;email:string} | null>(null);
  const [pending,setPending]=useState(false);
  const [feedback,setFeedback]=useState<{text:string;error:boolean}>();
  const [confirm,setConfirm]=useState<Invitation|null>(null);
  const seats=1+invitations.filter(i=>i.status!=='revoked').length;

  async function run(action:'invite'|'revoke',id:string,email?:string) {
    if (busy.current) return;
    busy.current=true;
    setPending(true);
    setFeedback(undefined);
    try {
      const response=await fetch('/api/beta/participantes',{
        method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json'},
        body:JSON.stringify({action,id,...(email===undefined?{}:{email})}),
      });
      const result=await response.json() as {message?:string};
      setFeedback({text:result.message??'Consulte o estado da operação.',error:!response.ok});
      if(response.ok||response.status===422||response.status===409)operation.current=null;
      if(response.ok&&action==='revoke')setConfirm(null);
    } catch {
      setFeedback({text:'A resposta não chegou. Atualize a lista e confira o estado antes de enviar outro convite.',error:true});
    } finally {
      busy.current=false;
      setPending(false);
      router.refresh();
    }
  }

  async function submit(event:FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const address=String(new FormData(event.currentTarget).get('email')??'').trim().toLowerCase();
    if (operation.current?.email!==address)operation.current={id:crypto.randomUUID(),email:address};
    await run('invite',operation.current.id,address);
  }

  return <main className="workspace-page">
    <h1>Participantes da Beta</h1>
    <p>{seats} de 5 vagas ocupadas ou reservadas, incluindo o proprietário.</p>
    <section className="workspace-panel" aria-labelledby="beta-invitation">
      <h2 id="beta-invitation">Convidar para a Beta</h2>
      <p>Este convite permite entrar na Beta. Os papéis em cada projeto são definidos separadamente.</p>
      {canSend?<form onSubmit={submit}>
        <label htmlFor="beta-email">E-mail da pessoa</label>
        <input id="beta-email" name="email" type="email" autoComplete="off" maxLength={254} required />
        <button type="submit" disabled={pending||seats>=5}>Enviar convite oficial</button>
      </form>:<p>O envio está fechado neste Preview até confirmar o acesso externo e o destino do convite.</p>}
    </section>
    {feedback&&<p role={feedback.error?'alert':'status'}>{feedback.text}</p>}
    <section className="workspace-panel" aria-labelledby="beta-participant-list">
      <h2 id="beta-participant-list">Convites e acessos</h2>
      {!invitations.length?<p>Nenhum convite registrado.</p>:<ul>
        {invitations.map(invitation=><li key={invitation.id}>
          <strong>{invitation.email}</strong>
          <p>{invitation.inviteAccepted&&['sending','provider_accepted','uncertain'].includes(invitation.status)?'Convite aceito pela pessoa. Primeiro login pendente.':labels[invitation.status]}</p>
          <p>Atualizado em <time dateTime={invitation.updatedAt}>{new Intl.DateTimeFormat('pt-BR',{timeZone:'America/Sao_Paulo',dateStyle:'short',timeStyle:'short'}).format(new Date(invitation.updatedAt))}</time></p>
          {invitation.status==='uncertain'&&<p>A vaga segue reservada. Um novo envio não será feito automaticamente.</p>}
          {invitation.status!=='revoked'&&<button type="button" className="button-outline" disabled={pending} onClick={()=>setConfirm(invitation)}>Revogar acesso</button>}
        </li>)}
      </ul>}
    </section>
    {confirm&&<section className="workspace-panel" aria-labelledby="beta-revoke-title">
      <h2 id="beta-revoke-title">Revogar o acesso de {confirm.email}?</h2>
      <p>O convite e as sessões deixam de dar acesso à Beta. Links privados de arquivos já emitidos podem funcionar até expirar. Uma mensagem já enviada ainda pode chegar. O histórico é preservado.</p>
      <button type="button" disabled={pending} onClick={()=>void run('revoke',confirm.id)}>Confirmar revogação</button>
      <button type="button" className="button-outline" disabled={pending} onClick={()=>setConfirm(null)}>Cancelar</button>
    </section>}
  </main>;
}
