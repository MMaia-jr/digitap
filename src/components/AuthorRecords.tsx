'use client';
import Link from 'next/link';
import {useState,type FormEvent} from 'react';
import type {AuthorRecord} from '../lib/activities/author-records.server';

type Presence={id:string;name:string;type:string;canPublishAuthorRecord:boolean};
export function AuthorRecords({activityId,initialRecords,presences}:{
 activityId:string;initialRecords:AuthorRecord[];presences:Presence[];
}) {
 const [records,setRecords]=useState(initialRecords);
 const [selected,setSelected]=useState('');
 const [text,setText]=useState('');
 const [published,setPublished]=useState(false);
 const [version,setVersion]=useState(0);
 const [pending,setPending]=useState(false);
 const [message,setMessage]=useState('');
 const [error,setError]=useState('');
 const canPublish=presences.some(presence=>presence.id===selected&&presence.canPublishAuthorRecord);
 function select(subjectId:string) {
  const own=records.find(row=>row.sujeito_id===subjectId&&row.pode_editar);
  setSelected(subjectId);setText(own?.texto??'');
  setPublished(Boolean(own?.publica&&presences.some(presence=>presence.id===subjectId&&presence.canPublishAuthorRecord)));
  setVersion(own?.versao??0);
  setMessage('');setError('');
 }
 async function save(event:FormEvent<HTMLFormElement>) {
  event.preventDefault();
  if(pending)return;
  setPending(true);setError('');setMessage('');
  try {
   const url='/api/atividades/'+activityId+'/relatos-autorais';
   const response=await fetch(url,{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json'},
    body:JSON.stringify({sujeito_id:selected,texto:text,publica:published,versao:version})});
   const body=await response.json();
   if(!response.ok)throw new Error(body.message??'Não foi possível salvar.');
   const listed=await fetch(url,{credentials:'same-origin',cache:'no-store'});
   if(!listed.ok)throw new Error('O registro foi salvo. Recarregue para conferir a versão atual.');
   const next=(await listed.json()).registros as AuthorRecord[];
   setRecords(next);setVersion(next.find(row=>row.sujeito_id===selected)?.versao??0);
   setMessage('Registro autoral salvo. '+(published?'Está público nesta atividade.':'Somente sua presença pode consultá-lo.'));
  } catch(cause) {
   setError(cause instanceof Error?cause.message:'Não foi possível salvar.');
  } finally {setPending(false);}
 }
 return <section className="record-section" aria-labelledby="registros-autorais-titulo">
  <h2 id="registros-autorais-titulo">Perspectivas de quem participou</h2>
  <p>Relatos autorais vinculados a esta mesma atividade. Cada pessoa decide o que compartilhar. O relato registra sua perspectiva e pode incluir críticas ou próximos passos.</p>
  {records.length?<ul>{records.map(record=><li key={record.id}>
   <article><h3>{record.publica?<Link prefetch={false} href={'/perfil/'+record.sujeito_id}>{record.nome_publico}</Link>:record.nome_publico}</h3><p>{record.publica?'Relato público':'Seu relato privado'}</p>
    <p className="preserve-lines">{record.texto}</p>
    {record.pode_editar&&<button type="button" onClick={()=>select(record.sujeito_id)}>Editar meu relato</button>}
   </article>
  </li>)}</ul>:<p>Ainda não há relatos públicos desta atividade.</p>}
  {presences.length>0?<form onSubmit={save} aria-label="Seu relato da atividade">
   <p>Use somente a presença pela qual você pode falar. Registrar um relato não concede representação ou acesso aos anexos privados da atividade.</p>
   <div className="field"><label htmlFor="relato-presenca">Presença autora</label><select id="relato-presenca" value={selected} onChange={event=>select(event.target.value)} required disabled={pending}>
    <option value="">Escolha sua presença</option>{presences.map(item=><option key={item.id} value={item.id}>{item.name}</option>)}
   </select></div>
   <div className="field"><label htmlFor="relato-texto">Sua experiência e próximos passos</label><textarea id="relato-texto" value={text} onChange={event=>setText(event.target.value)} minLength={20} maxLength={5000} required disabled={pending}/></div>
   <label><input type="checkbox" checked={published} onChange={event=>setPublished(event.target.checked)} disabled={pending||!canPublish}/>Publicar este relato nesta atividade</label>
   <p>{selected&&!canPublish?'Você pode salvar este relato como privado.':'Desmarque para manter o texto privado. Você pode voltar aqui para revisar ou ocultar.'}</p>
   <button type="submit" disabled={pending||!selected}>{pending?'Salvando…':'Salvar meu relato'}</button>
   {message&&<p role="status">{message}</p>}{error&&<p role="alert">{error}</p>}
  </form>:<p><Link href={'/login?atividade='+activityId}>Entrar para registrar minha experiência</Link></p>}
 </section>;
}
