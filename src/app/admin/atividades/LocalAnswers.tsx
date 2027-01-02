import {revalidatePath} from 'next/cache';
import {localAnswers} from '../../../lib/discussions/coop-browser-admission.server';

async function decide(data:FormData){
  'use server';
  const action=data.get('decision');
  if(action!=='authorize'&&action!=='revoke')throw Error('Invalid decision');
  await localAnswers({action,mandate:String(data.get('mandate')),source:String(data.get('source')),
    hash:String(data.get('hash')),commit:String(data.get('commit')),executor:String(data.get('executor'))});
  revalidatePath('/admin/atividades');
}

export async function LocalAnswers(){
  if(process.env.DIGITAP_ALE_LOCAL_RESPONSE!=='enabled')return null;
  let rows;
  try { rows=await localAnswers(); } catch { return <p>Autorizações locais indisponíveis.</p>; }
  return <section><h2>Respostas locais do ALE</h2>
    <p>Uma resposta por pedido por executor autorizado. R$ 0 adicional. Sem ferramentas, edição ou merge.</p>
    {rows.length===0&&<p>Nenhuma solicitação neste escopo.</p>}
    {rows.map(r=><form action={decide} key={r.mandate+r.source}>
      <p>{r.body}</p><p>Participante {r.participant} · mandato {r.mandate} até {r.expires.toISOString()}</p>
      <input type="hidden" name="mandate" value={r.mandate}/><input type="hidden" name="source" value={r.source}/>
      <input type="hidden" name="hash" value={r.hash}/>
      {r.answered?'Resposta registrada':r.revoked?'Revogada':r.approved?
        <><p>{r.reserved?'Reservada':'Autorizada'} · {r.executor} · {r.commit}</p>
        <button name="decision" value="revoke">Revogar</button></>:
        <><label>Commit base <input name="commit" required pattern="[a-f0-9]{40}"/></label>
        <p>{r.declaration.provider} · {r.declaration.model}</p>
        <label>Identificador do executor qualificado <input name="executor" required
          pattern="llama-uds|response:[a-z0-9][a-z0-9-]{0,47}"/></label>
        <button name="decision" value="authorize">Autorizar uma resposta</button></>}
    </form>)}</section>;
}
