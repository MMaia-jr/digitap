'use client';
import {useRef,useState,useSyncExternalStore,type FormEvent} from 'react';
import Link from 'next/link';
import {CommunityIcon} from './CommunityIcons';
import {GroupSymbol} from './GroupSymbol';
import {useRouter} from 'next/navigation';
import {ActivityError} from '../lib/activities/domain';
import {parseTabRequest,storedRequest,subscribeHydration,subscribeTabRequest,writeTabRequest} from '../lib/activities/tab-request';
import {discussionQuery} from '../lib/discussions/location';

type Command={operationId:string;kind:'comentario'|'decisao';text:string;activityId?:string;requestAgents?:true};
type Activity={id:string;title:string};

export function ProjectDiscussionComposer({projectId,groupId,groupName,viewerScope,canWrite,canRequestAgents,activities,initialActivityId}:{projectId:string;groupId?:string;groupName?:string;viewerScope:string;canWrite:boolean;canRequestAgents?:boolean;activities:Activity[];initialActivityId?:string}){
 const router=useRouter();
 const requestKey='digitap:discussion:'+JSON.stringify([viewerScope,projectId]);
 const receiptKey=requestKey+':confirmed';
 const ready=useSyncExternalStore(subscribeHydration,()=>true,()=>false);
 const stored=useSyncExternalStore(subscribeTabRequest,()=>storedRequest(requestKey),()=>null);
 const previous=parseTabRequest(stored);
 const previousAgents=Boolean(previous&&'requestAgents' in previous&&previous.requestAgents===true);
 const savedReceipt=useSyncExternalStore(subscribeTabRequest,()=>storedRequest(receiptKey),()=>null);
 const confirmedReceipt=parseTabRequest(savedReceipt);
 const confirmedInTab=confirmedReceipt?.id;
 const sending=useRef(false);
 const [text,setText]=useState('');
 const [kind,setKind]=useState<Command['kind']>('comentario');
 const [activityId,setActivityId]=useState(initialActivityId??'');
 const selectedActivity=previous&&'activityId' in previous&&typeof previous.activityId==='string'
  ?previous.activityId:activityId;
 const [requestAgents,setRequestAgents]=useState(false);
 const [busy,setBusy]=useState(false);
 const [message,setMessage]=useState('');
 const [confirmed,setConfirmed]=useState<string|null>(null);
 const [confirmedActivity,setConfirmedActivity]=useState<string|null>(null);
 const latestConfirmed=confirmed??confirmedInTab;
 const receiptActivity=confirmedReceipt&&'activityId' in confirmedReceipt&&typeof confirmedReceipt.activityId==='string'?confirmedReceipt.activityId:null;
 const linkActivity=confirmed?confirmedActivity:receiptActivity;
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
   let linkedActivityForReceipt:string|undefined;
   const headers={'x-digitap-discussion-scope':viewerScope};
   let response:Response;
   if(mode==='recover'){
    if(prior&&'activityId' in prior&&typeof prior.activityId==='string')linkedActivityForReceipt=prior.activityId;
    response=await fetch(endpoint+discussionQuery(groupId,{pedido_id:operationId}),{method:'GET',credentials:'same-origin',cache:'no-store',headers});
   }else{
    // Same opaque request across reloads. Re-send content only after a deliberate submit.
    const requested=prior
     ?'requestAgents' in prior&&prior.requestAgents===true
     :kind==='comentario'&&Boolean(canRequestAgents)&&requestAgents;
    const linkedActivity=prior&&'activityId' in prior&&typeof prior.activityId==='string'
     ?prior.activityId:activityId;
    linkedActivityForReceipt=linkedActivity;
    writeTabRequest(requestKey,JSON.stringify({id:operationId,...(requested?{requestAgents:true}:{}),
     ...(linkedActivity?{activityId:linkedActivity}:{})}));
    const command:Command={operationId,kind,text,...(linkedActivity?{activityId:linkedActivity}:{}),
     ...(requested?{requestAgents:true}:{})};
    response=await fetch(endpoint+discussionQuery(groupId),{method:'POST',credentials:'same-origin',
     headers:{...headers,'Content-Type':'application/json'},body:JSON.stringify(command)});
   }
   const result=await response.json();
   if(!response.ok){
    // A first, explicitly rejected request never reached the writer. A prior
    // request with an uncertain result keeps its original recovery key.
    if(mode==='send'&&!prior&&[400,413,415,422].includes(response.status)){
     setMessage(result.message??'Revise a mensagem antes de enviar.');
     if(parseTabRequest(storedRequest(requestKey))?.id===operationId)writeTabRequest(requestKey,null);
     return;
    }
    setMessage(mode==='recover'&&response.status===404
     ?'O envio ainda não pôde ser confirmado. Confira novamente ou informe os mesmos dados para repetir o mesmo pedido.'
     :result.message??'Não foi possível registrar.');
    return;
   }
   const entryId=mode==='recover'&&result.recovered===true?result.id:result.entry?.id;
   if(typeof entryId!=='string'||! /^[a-f0-9-]{36}$/i.test(entryId))throw new Error('Resposta incompleta.');
   setConfirmed(entryId);
   setConfirmedActivity(linkedActivityForReceipt??null);
   setMessage(mode==='recover'?'Registro recuperado.':result.message);
   if(mode==='send'){
    setText('');
    setActivityId(initialActivityId??'');
    setRequestAgents(false);
   }
   // A storage failure after the server returned a receipt must not turn an
   // acknowledged send into an error or trigger another write.
   try{
    writeTabRequest(receiptKey,JSON.stringify({id:entryId,...(linkedActivityForReceipt?{activityId:linkedActivityForReceipt}:{})}));
    if(parseTabRequest(storedRequest(requestKey))?.id===operationId)writeTabRequest(requestKey,null);
   }catch{/* The server receipt remains visible in this render. */}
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

 return <form className="dt-composer" onSubmit={submit} aria-busy={busy}>
  {previous&&<div className="dt-composer-recovery">
   <p>O envio anterior pode já ter sido gravado. Verificar não envia de novo. Você pode verificar enquanto esta mesma aba estiver aberta.{canWrite?' Para repetir, informe os mesmos dados.':''}</p>
   <button type="button" disabled={!ready||busy} onClick={()=>void resolve('recover')}>Verificar se já foi gravado</button>
  </div>}
  {canWrite?<fieldset className="dt-composer-fieldset" disabled={!ready||busy}>
   {groupId&&groupName&&<p className="dt-composer-destination" id="conversa-destino"><GroupSymbol groupId={groupId}/> Para <strong>{groupName}</strong></p>}
   <label className="dt-visually-hidden" htmlFor="texto-conversa">{kind==='decisao'?'Decisão e próximo passo':'Comentário'}</label>
   <textarea id="texto-conversa" value={text} onChange={event=>setText(event.target.value)} required maxLength={4000} rows={2}
    aria-describedby={groupId&&groupName?"conversa-destino conversa-audiencia":"conversa-audiencia"} placeholder={kind==='decisao'?'Qual foi a decisão?':'Escreva uma mensagem…'}/>
   {activities.length>0&&<div className="dt-composer-decision">
    <p>Este registro tem sua autoria. A aprovação institucional segue o fluxo de governança.</p>
     <label htmlFor="atividade-conversa">Vincular atividade deste projeto</label>
     <select id="atividade-conversa" value={selectedActivity} disabled={Boolean(previous)} onChange={event=>setActivityId(event.target.value)}>
      <option value="">Escolher depois</option>
      {activities.map(activity=><option key={activity.id} value={activity.id}>{activity.title}</option>)}
     </select>
   </div>}
   {kind==='comentario'&&canRequestAgents&&<label>
    <input type="checkbox" checked={previous?previousAgents:requestAgents}
     disabled={Boolean(previous)} onChange={event=>setRequestAgents(event.target.checked)}/>
    {' Pedir uma contribuição ao Codex e ao Muse'}
   </label>}
   <div className="dt-composer-toolbar">
    <button className="dt-composer-mode" type="button" onClick={()=>setKind(kind==='decisao'?'comentario':'decisao')}>
     <CommunityIcon name={kind==='decisao'?'chat':'edit'}/>{kind==='decisao'?'Voltar à mensagem':'Escrever uma decisão'}
    </button>
    <button type="submit" disabled={!ready||busy||!text.trim()}><CommunityIcon name="send"/>{previous?'Repetir o mesmo envio':kind==='decisao'?'Registrar decisão':'Enviar mensagem'}</button>
   </div>
   <p className="dt-composer-audience" id="conversa-audiencia">Seu nome acompanha a mensagem neste {groupId?'grupo':'projeto'}.</p>
  </fieldset>:<p>Sua permissão nesta conversa é de leitura.</p>}
  {message&&<p className="dt-composer-feedback" role={confirmed?'status':'alert'}><strong>{confirmed?'Enviado. ':'Confira o envio. '}</strong>{message}</p>}
  {latestConfirmed&&!previous&&<p className="dt-composer-feedback"><Link href={`/dashboard/projetos/${projectId}/conversa${discussionQuery(groupId,{registro:latestConfirmed,...(linkActivity?{atividade:linkActivity}:{})})}#registro-${latestConfirmed}`}>Abrir o registro confirmado</Link></p>}
 </form>;
}
