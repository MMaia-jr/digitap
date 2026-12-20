'use client';
import {useRef,useState,useSyncExternalStore,type FormEvent} from 'react';
import Link from 'next/link';
import {useRouter} from 'next/navigation';
import {ActivityError} from '../lib/activities/domain';
import {parseTabRequest,storedRequest,subscribeHydration,subscribeTabRequest,writeTabRequest} from '../lib/activities/tab-request';

type Command={operationId:string;kind:'comentario'|'decisao';text:string;activityId?:string};
type Activity={id:string;title:string};

export function ProjectDiscussionComposer({projectId,viewerScope,canWrite,activities}:{projectId:string;viewerScope:string;canWrite:boolean;activities:Activity[]}){
 const router=useRouter();
 const requestKey='digitap:discussion:'+JSON.stringify([viewerScope,projectId]);
 const ready=useSyncExternalStore(subscribeHydration,()=>true,()=>false);
 const stored=useSyncExternalStore(subscribeTabRequest,()=>storedRequest(requestKey),()=>null);
 const previous=parseTabRequest(stored);
 const sending=useRef(false);
 const [text,setText]=useState('');
 const [kind,setKind]=useState<Command['kind']>('comentario');
 const [activityId,setActivityId]=useState('');
 const [busy,setBusy]=useState(false);
 const [message,setMessage]=useState('');
 const [confirmed,setConfirmed]=useState<string|null>(null);
 const endpoint='/api/projetos/'+projectId+'/conversa';

 async function resolve(mode:'send'|'recover'){
  if(sending.current)return;
  sending.current=true;
  setBusy(true);
  setMessage('');
  setConfirmed(null);
  try{
   const prior=parseTabRequest(storedRequest(requestKey,true));
   if(mode==='recover'&&!prior)return;
   const operationId=prior?.id??crypto.randomUUID();
   const headers={'x-digitap-discussion-scope':viewerScope};
   let response:Response;
   if(mode==='recover'){
    const query=new URLSearchParams({pedido_id:operationId});
    response=await fetch(endpoint+'?'+query,{method:'GET',credentials:'same-origin',cache:'no-store',headers});
   }else{
    // Same opaque request across reloads. Re-send content only after a deliberate submit.
    writeTabRequest(requestKey,JSON.stringify({id:operationId}));
    const command:Command={operationId,kind,text,...(kind==='decisao'&&activityId?{activityId}:{})};
    response=await fetch(endpoint,{method:'POST',credentials:'same-origin',
     headers:{...headers,'Content-Type':'application/json'},body:JSON.stringify(command)});
   }
   const result=await response.json();
   if(!response.ok){
    setMessage(mode==='recover'&&response.status===404
     ?'O envio ainda não pôde ser confirmado. Confira novamente ou informe os mesmos dados para repetir o mesmo pedido.'
     :result.message??'Não foi possível registrar.');
    return;
   }
   const entryId=mode==='recover'&&result.recovered===true?result.id:result.entry?.id;
   if(typeof entryId!=='string'||! /^[a-f0-9-]{36}$/i.test(entryId))throw new Error('Resposta incompleta.');
   if(parseTabRequest(storedRequest(requestKey,true))?.id===operationId)writeTabRequest(requestKey,null);
   setText('');
   setActivityId('');
   setMessage(mode==='recover'?'Registro recuperado.':result.message);
   setConfirmed(entryId);
   router.refresh();
  }catch(error){
   setMessage(error instanceof ActivityError?error.message:'Não foi possível confirmar o envio. Verifique o pedido anterior nesta aba antes de repetir.');
  }finally{
   sending.current=false;
   setBusy(false);
  }
 }

 function submit(event:FormEvent<HTMLFormElement>){
  event.preventDefault();
  if(ready&&canWrite&&text.trim())void resolve('send');
 }

 return <form onSubmit={submit} aria-busy={busy}>
  {previous&&<div>
   <p>O envio anterior pode já ter sido gravado. Verificar não envia de novo. Você pode verificar enquanto esta mesma aba estiver aberta.{canWrite?' Para repeti-lo, informe os mesmos dados.':''}</p>
   <button type="button" disabled={!ready||busy} onClick={()=>void resolve('recover')}>Verificar se já foi gravado</button>
  </div>}
  {canWrite?<><p>As pessoas com acesso ao projeto verão seu nome junto ao registro.</p>
  <fieldset disabled={!ready||busy}>
   <label htmlFor="tipo-conversa">Tipo de registro</label>
   <select id="tipo-conversa" value={kind} onChange={event=>setKind(event.target.value as Command['kind'])}>
    <option value="comentario">Comentário</option><option value="decisao">Registro de decisão por participante</option>
   </select>
   <label htmlFor="texto-conversa">{kind==='decisao'?'Decisão e próximo passo':'Comentário'}</label>
   <textarea id="texto-conversa" value={text} onChange={event=>setText(event.target.value)} required maxLength={4000} rows={4}/>
   {kind==='decisao'&&<p>Este registro tem sua autoria. A aprovação institucional segue o fluxo de governança.</p>}
   {kind==='decisao'&&activities.length>0&&<>
    <label htmlFor="atividade-conversa">Vincular atividade deste projeto</label>
    <select id="atividade-conversa" value={activityId} onChange={event=>setActivityId(event.target.value)}>
     <option value="">Escolher depois</option>
     {activities.map(activity=><option key={activity.id} value={activity.id}>{activity.title}</option>)}
    </select>
   </>}
  </fieldset>
  <button type="submit" disabled={!ready||busy||!text.trim()}>{previous?'Repetir o mesmo envio':'Registrar no fio'}</button></>:<p>Sua permissão neste projeto é de leitura.</p>}
  {message&&<p aria-live="polite">{message}</p>}
  {confirmed&&<Link href={`/dashboard/projetos/${projectId}/conversa?registro=${confirmed}#registro-${confirmed}`}>Abrir o registro confirmado</Link>}
 </form>;
}
