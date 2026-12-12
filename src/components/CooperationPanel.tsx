'use client';

import {useId,useRef,useState,type FormEvent} from 'react';
import {useRouter} from 'next/navigation';
import Link from 'next/link';
import {formationRepairNeed} from '../lib/cooperation/contexts';
import type {CooperationView} from '../lib/cooperation/service.server';

const labels={
 proposta:'Proposta',aceite:'Aceite',recusa:'Recusa',desistencia:'Desistência',
 realizacao:'Realização declarada',recebimento:'Recebimento manifestado',pagamento:'Pagamento declarado',
 avaliacao:'Avaliação',contestacao:'Contestação',
};
const statusLabels:Record<string,string>={
 'sem proposta':'Aguardando proposta',aberta:'Em negociação',aceita:'Aceite das duas partes registrado',
 recusa:'Proposta recusada',desistencia:'Proposta retirada',expirada:'Proposta expirada',
};
const currency=new Intl.NumberFormat('pt-BR',{style:'currency',currency:'BRL'});
type ContextSelection={activityId:string;needId:string;interestId:string;providerId:string;subjectId:string};
export function StartCooperation({selection}:{selection:ContextSelection}){
 const router=useRouter(),requestId=useRef(''),inFlight=useRef(false);
 const [pending,setPending]=useState(false),[message,setMessage]=useState('');
 async function start(){
  if(inFlight.current)return;inFlight.current=true;setPending(true);setMessage('');
  requestId.current||=crypto.randomUUID();
  try{
   const response=await fetch(`/api/atividades/${selection.activityId}/cooperacao`,{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'start',selection,requestId:requestId.current})});
   const result=await response.json();
   const prefix=`/atividade/${selection.activityId}/cooperacao?negotiation=`;
   const expectedSuffix=`&subject=${selection.subjectId}`;
   if(response.ok&&typeof result.next==='string'&&result.next.startsWith(prefix)&&result.next.endsWith(expectedSuffix)&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(result.next.slice(prefix.length,-expectedSuffix.length))){router.push(result.next);return;}
   setMessage('Não foi possível confirmar o início. Confira o contexto e tente novamente.');
  }catch{setMessage('A resposta não chegou. Você pode repetir o mesmo início para conferir.');}
  finally{inFlight.current=false;setPending(false);}
 }
 return <div><p>Consultar este contexto não registra proposta nem acordo. O início abaixo cria somente uma negociação independente; as condições e os aceites exigem manifestações posteriores.</p><button type="button" disabled={pending} onClick={()=>void start()}>Iniciar negociação independente</button>{message&&<p role="status">{message}</p>}</div>;
}
export function CooperationPanel({activity,initial}:{activity:string;initial:CooperationView[]}){
 return <>{initial.map(item=><Conversation key={item.negotiationId??item.provider} activity={activity} item={item}/>)}</>;
}
function Conversation({activity,item}:{activity:string;item:CooperationView}){
 const router=useRouter();
 const formId=useId();
 const [message,setMessage]=useState('');
 const [pending,setPending]=useState(false);
 const [applied,setApplied]=useState(false);
 const [action,setAction]=useState<keyof typeof labels>('proposta');
 const [modality,setModality]=useState('remunerada');
 const [requestId,setRequestId]=useState('');
 const proposal=item.history.findLast(event=>event.kind==='proposta');
 const version=proposal?.version??0;
 const name=(id:string)=>item.names.find(entry=>entry.id===id)?.nome_publico??'Presença';
 const targets=item.history.filter(event=>event.version===version&&['realizacao','recebimento','pagamento'].includes(event.kind));
 const canPropose=item.history.length>0||item.subject===item.provider;
 const canAccept=item.state==='aberta'&&!item.history.some(event=>event.kind==='aceite'&&event.version===version&&event.subject===item.subject);
 const agreed=item.state==='aceita';
 const options:(keyof typeof labels)[]=agreed
  ? [...(item.subject===item.provider?['realizacao' as const]:[
     ...(targets.some(event=>event.kind==='realizacao')?['recebimento' as const]:[]),
     ...(proposal?.payload.modality==='remunerada'?['pagamento' as const]:[]),
    ]),...(targets.length?['avaliacao' as const,'contestacao' as const]:[])]
  : [...(canPropose?['proposta' as const]:[]),...(canAccept?['aceite' as const]:[]),
   ...(item.state==='aberta'?[proposal?.subject===item.subject?'desistencia' as const:'recusa' as const]:[])];
 const current=options.includes(action)?action:options[0];
 const requiresTarget=['recebimento','avaliacao','contestacao'].includes(current);
 const requiresDate=['realizacao','recebimento','pagamento'].includes(current);
 const monetary=current==='pagamento'||(current==='proposta'&&modality==='remunerada');
 const needsText=current==='proposta'||agreed;
 async function save(event:FormEvent<HTMLFormElement>){
  event.preventDefault();
  if(pending||applied)return;
  const form=new FormData(event.currentTarget);
  const key=requestId||crypto.randomUUID();
  setRequestId(key);
  const price=String(form.get('amount')??'').trim();
  if(monetary&&!/^\d{1,9}([.,]\d{1,2})?$/.test(price)){setMessage('Informe um valor com até duas casas decimais.');return;}
  const [whole,fraction='']=price.split(/[.,]/);
  const command={subject:item.subject,provider:item.provider,...(item.negotiationId?{negotiationId:item.negotiationId}:{}),requestId:key,kind:current,expected:version,
   ...(needsText?{text:form.get('text')}:{}),
   ...(monetary?{amount:Number(whole)*100+Number(fraction.padEnd(2,'0'))}:{}),
   ...(current==='proposta'?{modality,expires:form.get('expires')}:{}),
   ...(requiresDate?{occurred:form.get('occurred')}:{}),
   ...(current==='realizacao'&&form.has('linkRecord')?{authorRecord:item.ownPublicRecord}:{}),
   ...(requiresTarget?{target:Number(form.get('target'))}:{})};
  setPending(true);setMessage('');
  try{
   const response=await fetch('/api/atividades/'+activity+'/cooperacao',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(command)});
   const result=await response.json();
   setMessage(result.message);
   if(response.ok){setApplied(true);window.location.reload();}
   else if(response.status===409){setApplied(true);router.refresh();}
   else if(response.status<500)setRequestId('');
  }catch{setMessage('A resposta não chegou. Você pode repetir o mesmo envio para conferir.');}
  finally{setPending(false);}
 }
 return <section className="record-section" id={item.purpose?'necessidade-'+formationRepairNeed:undefined}>
  <h2>{item.purpose&&<>{item.purpose} · </>}{name(item.requester)} e {name(item.provider)}</h2>
  <p>Você atua como {name(item.subject)}. <strong>{statusLabels[item.state]}</strong>{version>0&&<> · versão {version}</>}</p>
  <ol>{item.history.map(event=><li key={event.sequence} id={event.kind==='realizacao'&&event.subject===item.subject?`realizacao-${event.legacySequence??event.sequence}`:undefined}>
   <strong>{labels[event.kind]} · versão {event.version}</strong>
   <p>Registro {event.sequence} · {name(event.subject)} · <time dateTime={event.created}>{new Date(event.created).toLocaleString('pt-BR',{timeZone:'America/Sao_Paulo'})}</time></p>
   {event.payload.text&&<p className="preserve-lines">{event.payload.text}</p>}
   {event.payload.modality&&<p>Modalidade {event.payload.modality}</p>}
   {event.payload.amount!==undefined&&<p>{currency.format(event.payload.amount/100)}{event.kind==='pagamento'?' · declaração da parte':''}</p>}
   {event.payload.expires&&<p>Validade até <time dateTime={event.payload.expires}>{event.payload.expires}</time></p>}
   {event.payload.occurred&&<p>Ocorrência em <time dateTime={event.payload.occurred}>{event.payload.occurred}</time></p>}
   {event.payload.target&&<p>Sobre o registro {event.payload.target}</p>}
   {event.kind==='realizacao'&&event.subject===item.subject&&<p><Link prefetch={false}
    href={`/meu-espaco/capacidades?presenca=${item.subject}&atividade=${activity}&registro=${event.legacySequence??event.sequence}`}>Relacionar à minha capacidade</Link></p>}
   {event.hasPublicReference&&<p><Link prefetch={false} href={'/atividade/'+activity+'#registros-autorais-titulo'}>Consultar relatos públicos relacionados</Link></p>}
  </li>)}</ol>
  {current&&<form onSubmit={save}>
   <fieldset disabled={pending||applied} onChange={()=>{if(!pending)setRequestId('');}}>
    <legend>Registrar minha manifestação</legend>
    <label htmlFor={formId+'-action'}>Ação</label>
    <select id={formId+'-action'} value={current} onChange={event=>setAction(event.target.value as keyof typeof labels)}>
     {options.map(option=><option key={option} value={option}>{option==='proposta'&&version?'Revisar condições':labels[option]}</option>)}
    </select>
    {current==='aceite'&&<p>Você confirma as condições da versão {version} como {name(item.subject)}. O acordo depende do aceite da outra presença.</p>}
    {current==='proposta'&&<>
     <label htmlFor={formId+'-modality'}>Modalidade</label>
     <select id={formId+'-modality'} value={modality} onChange={event=>setModality(event.target.value)}>
      <option value="remunerada">Remunerada</option><option value="voluntaria">Voluntária</option>
      <option value="cessao">Cessão</option><option value="intercambio">Intercâmbio</option>
     </select>
     <label>Validade da proposta <input name="expires" type="date" required/></label>
    </>}
    {needsText&&<label>{current==='proposta'?'Condições, responsabilidades e prazo':'O que você declara'} <textarea name="text" maxLength={2500} required/></label>}
    {monetary&&<label>Valor em reais <input name="amount" inputMode="decimal" required/></label>}
    {requiresDate&&<label>Data da ocorrência <input name="occurred" type="date" required/></label>}
    {current==='realizacao'&&item.ownPublicRecord&&<label><input type="checkbox" name="linkRecord"/> Referenciar meu relato publicado da atividade</label>}
    {requiresTarget&&<><label htmlFor={formId+'-target'}>Registro a que se refere</label><select id={formId+'-target'} name="target" required>
     {targets.filter(event=>current!=='recebimento'||event.kind==='realizacao').map(event=>
      <option key={event.sequence} value={event.sequence}>{event.sequence} · {labels[event.kind]} · {name(event.subject)}</option>)}
    </select></>}
    <button type="submit">{current==='aceite'?'Aceitar explicitamente esta versão':'Registrar manifestação'}</button>
   </fieldset>
  </form>}
  {message&&<p role="status">{message}{applied&&<button type="button" onClick={()=>window.location.reload()}>Recarregar</button>}</p>}
 </section>;
}
