'use client';

import Link from 'next/link';
import {CommunityIcon} from './CommunityIcons';
import {useRef,useState,type FormEvent} from 'react';
import {discussionQuery} from '../lib/discussions/location';

export function DiscussionMemoryForm({projectId,groupId,entryId,subjectId,viewerScope}:{
 projectId:string;groupId?:string;entryId:string;subjectId:string;viewerScope:string;
}){
 const pending=useRef(false);
 const [busy,setBusy]=useState(false);
 const [error,setError]=useState('');
 const [saved,setSaved]=useState<{id:string;message:string}|null>(null);

 async function save(details?:{title:FormDataEntryValue|null;summary:FormDataEntryValue|null}){
  if(pending.current)return;
  pending.current=true;
  setBusy(true);
  setError('');
  try{
   const url=`/api/projetos/${projectId}/conversa/memoria${discussionQuery(groupId)}`;
   const options={method:'POST',headers:{'Content-Type':'application/json','X-DigItap-Discussion-Scope':viewerScope},
    body:JSON.stringify({entryId,...details})};
   let response:Response;
   try{
    response=await fetch(url,options);
   }catch{
    // The direct save is idempotent by source. An explicit HTTP refusal is never retried.
    if(details)throw new Error('Não foi possível confirmar o salvamento. Confira a Memória Viva.');
    try{response=await fetch(url,options);}
    catch{throw new Error('Não foi possível confirmar o salvamento. Confira a Memória Viva.');}
   }
   const body=await response.json();
   if(!response.ok)throw new Error(body.message??'Não foi possível salvar a memória.');
   setSaved({id:body.id,message:body.message});
  }catch(failure){
   setError(failure instanceof Error?failure.message:'Não foi possível salvar a memória.');
  }finally{
   pending.current=false;
   setBusy(false);
  }
 }

 function submit(event:FormEvent<HTMLFormElement>){
  event.preventDefault();
  const form=new FormData(event.currentTarget);
  void save({title:form.get('title'),summary:form.get('summary')});
 }

 return <div className="dt-memory-action">
  {saved?<p role="status">{saved.message}{' '}<Link href={`/meu-espaco/memoria/${subjectId}#memoria-${saved.id}`}>Abrir memória</Link></p>:<>
   <button type="button" className="dt-memory-save" disabled={busy} onClick={()=>void save()}>
    <CommunityIcon name="leaf"/> {busy?'Guardando…':'Guardar na Memória Viva'}
   </button>
   <details>
    <summary>Editar antes de guardar</summary>
    <form onSubmit={submit}>
     <p>Escreva um resumo. A memória fica privada e mantém o link da mensagem.</p>
     <div className="field"><label>Título <input name="title" minLength={3} maxLength={180} required/></label></div>
     <div className="field"><label>Síntese <textarea name="summary" rows={4} minLength={20} maxLength={12000} required/></label></div>
     <button type="submit" disabled={busy}>{busy?'Salvando…':'Salvar memória privada'}</button>
    </form>
   </details>
   {error&&<p role="alert">{error}</p>}
  </>}
 </div>;
}
