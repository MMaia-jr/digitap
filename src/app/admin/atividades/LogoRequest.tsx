import { redirect } from 'next/navigation';
import { ActivityError } from '../../../lib/activities/domain';
import { logoProposalAuthority, requestLogoProposal } from '../../../lib/discussions/coop-browser-admission.server';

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
  catch { status = 'authorization-unavailable'; }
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
    {status==='authorization-unavailable'&&<p role="alert">Não há um executor PNG com mandato vigente ou a solicitação já recebeu uma decisão.</p>}
    {rows.map(row=><form key={row.source} action={authorize}>
      <p>{row.intent}</p>
      <input type="hidden" name="source" value={row.source}/>
      {row.authorized?<p>Autorização registrada</p>:<button type="submit">Autorizar preparação do logo</button>}
    </form>)}
  </section>;
}
