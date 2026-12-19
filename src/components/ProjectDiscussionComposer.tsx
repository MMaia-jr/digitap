'use client';
import {useRef,useState,type FormEvent} from 'react';
import {useRouter} from 'next/navigation';

type Command={operationId:string;kind:'comentario'|'decisao';text:string;activityId?:string};
type Activity={id:string;title:string};

export function ProjectDiscussionComposer({projectId,activities}:{projectId:string;activities:Activity[]}){
 const router=useRouter();
 const pending=useRef<Command|null>(null);
 const sending=useRef(false);
 const [text,setText]=useState('');
 const [kind,setKind]=useState<Command['kind']>('comentario');
 const [activityId,setActivityId]=useState('');
 const [locked,setLocked]=useState(false);
 const [busy,setBusy]=useState(false);
 const [message,setMessage]=useState('');

 async function submit(event:FormEvent<HTMLFormElement>){
  event.preventDefault();
  if(sending.current)return;
  sending.current=true;
  setBusy(true);
  setMessage('');
  const command=pending.current??{
   operationId:crypto.randomUUID(),kind,text,...(kind==='decisao'&&activityId?{activityId}:{}),
  };
  pending.current=command;
  setLocked(true);
  try{
   const response=await fetch('/api/projetos/'+projectId+'/conversa',{
    method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(command),
   });
   const result=await response.json();
   if(!response.ok){
    if(response.status<500){pending.current=null;setLocked(false);}
    setMessage(result.message??'Não foi possível registrar.');
    return;
   }
   pending.current=null;
   setLocked(false);
   setText('');
   setActivityId('');
   setMessage(result.message);
   router.refresh();
  }catch{
   setMessage('A resposta não chegou. Confira a conversa ou tente recuperar o mesmo envio.');
  }finally{
   sending.current=false;
   setBusy(false);
  }
 }

 return <form onSubmit={submit}>
  <fieldset disabled={busy||locked}>
   <label htmlFor="tipo-conversa">Tipo de registro</label>
   <select id="tipo-conversa" value={kind} onChange={event=>setKind(event.target.value as Command['kind'])}>
    <option value="comentario">Comentário</option><option value="decisao">Decisão registrada</option>
   </select>
   <label htmlFor="texto-conversa">{kind==='decisao'?'Decisão e próximo passo':'Comentário'}</label>
   <textarea id="texto-conversa" value={text} onChange={event=>setText(event.target.value)} required maxLength={4000} rows={4}/>
   {kind==='decisao'&&activities.length>0&&<>
    <label htmlFor="atividade-conversa">Vincular atividade deste projeto</label>
    <select id="atividade-conversa" value={activityId} onChange={event=>setActivityId(event.target.value)}>
     <option value="">Escolher depois</option>
     {activities.map(activity=><option key={activity.id} value={activity.id}>{activity.title}</option>)}
    </select>
   </>}
  </fieldset>
  <button type="submit" disabled={busy||!text.trim()}>{locked?'Recuperar envio':'Registrar no fio'}</button>
  {message&&<p aria-live="polite">{message}</p>}
 </form>;
}
