import Image from 'next/image';
import { redirect } from 'next/navigation';
import { ActivityError } from '../../../lib/activities/domain';
import { logoProposalAuthority, requestLogoProposal, reviewLogoProposal } from '../../../lib/discussions/coop-browser-admission.server';

async function submit(form: FormData) {
  'use server';
  let status = 'received';
  try { await requestLogoProposal(form); }
  catch (error) { status = error instanceof ActivityError && error.status===422 ? 'invalid' : 'unavailable'; }
  redirect('/admin/atividades?logo='+status);
}

async function authorize(form: FormData) {
  'use server';
  let status = 'authorized';
  try { await logoProposalAuthority(String(form.get('source'))); }
  catch (error) { status = error instanceof ActivityError && error.status===503 ? 'dispatch-uncertain' : 'authorization-unavailable'; }
  redirect('/admin/atividades?logo='+status);
}

async function review(form: FormData) {
  'use server';
  const decision=form.get('decision');
  let status='review-unavailable';
  if(decision==='approved'||decision==='rejected'){
    try {
      await reviewLogoProposal(String(form.get('source')),String(form.get('commit')),decision);
      status='reviewed';
    } catch { /* The current receipt must be reloaded before deciding again. */ }
  }
  redirect('/admin/atividades?logo='+status);
}

export async function LogoRequest({status}:{status?:string}) {
  if(process.env.DIGITAP_ALE_LOGO!=='enabled')return null;
  let rows;
  try { rows=await logoProposalAuthority(); }
  catch { return <p>Solicitações de logo indisponíveis neste ambiente.</p>; }
  return <section>
    <h2>Propor uma troca de logo</h2>
    {status==='received'&&<p role="status">Solicitação e imagem guardadas na atividade. A execução depende da autorização da operação.</p>}
    {status==='invalid'&&<p role="alert">Confira a solicitação e anexe um PNG válido de até 768 KiB.</p>}
    {status==='unavailable'&&<p role="alert">Não foi possível guardar a solicitação neste ambiente.</p>}
    <form action={submit}>
      <label>Solicitação<textarea name="intent" required maxLength={500} placeholder="Troque o logo do DigItap por esta imagem" /></label>
      <label>Imagem PNG<input type="file" name="png" accept="image/png" required /></label>
      <button type="submit">Registrar solicitação</button>
    </form>
    {status==='authorized'&&<p role="status">Execução PNG autorizada para o participante elegível.</p>}
    {status==='dispatch-uncertain'&&<p role="alert">A autorização foi registrada. A entrega do evento precisa ser conferida antes de outra tentativa.</p>}
    {status==='authorization-unavailable'&&<p role="alert">Não há um executor PNG com mandato vigente ou a solicitação já recebeu uma decisão.</p>}
    {status==='reviewed'&&<p role="status">Decisão registrada para esta proposta.</p>}
    {status==='review-unavailable'&&<p role="alert">Não foi possível decidir. Confira o resultado atual.</p>}
    {rows.map(row=><article key={row.source}>
      <p>{row.intent}</p>
      {row.commit ? <>
        <figure><Image src="/branding/digitap-horizontal-approved.png" alt="Logo atual" width={240} height={92} unoptimized /><figcaption>Logo atual</figcaption></figure>
        <figure><Image src={'/api/admin/atividades/logo-proposta?source='+row.source} alt="Logo proposto" width={240} height={92}
          style={{objectFit:'contain'}} unoptimized /><figcaption>Logo proposto</figcaption></figure>
        <p>Build informado pelo executor como aprovado. Commit <code>{row.commit}</code>.</p>
        {row.review ? <p>{row.review==='approved'?'Proposta aprovada':'Proposta rejeitada'}</p> :
          <form action={review}>
            <input type="hidden" name="source" value={row.source}/>
            <input type="hidden" name="commit" value={row.commit}/>
            <button name="decision" value="approved">Aprovar proposta</button>
            <button name="decision" value="rejected">Rejeitar proposta</button>
          </form>}
      </> : <form action={authorize}>
        <input type="hidden" name="source" value={row.source}/>
        {row.authorized?<p>Autorização registrada</p>:<button type="submit">Autorizar preparação do logo</button>}
      </form>}
    </article>)}
  </section>;
}
