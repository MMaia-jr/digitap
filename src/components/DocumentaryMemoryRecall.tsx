'use client';
import {useEffect,useRef,useState} from 'react';
import type {MemoryView} from '../lib/memory/read.server';
type Subject={id:string;name:string};
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
/** A literal, human-selected quotation, not instructions, inferred facts or an authorization. */
function reference(memory:MemoryView,excerpt:string){
 const quote=excerpt.trim();
 if(!quote||quote.length>1200||!memory.text.includes(quote))throw Error('excerpt');
 // Internal IDs, account names and access scopes stay out of the proposal/provider payload.
 return `\n\nConhecimento documental consultado — versão ${memory.version}\nFotografia declarada; não é fato verificado nem autorização de execução.\n${JSON.stringify({titulo:memory.title,natureza:memory.kind,qualificacao:memory.qualification,registradaEm:memory.createdAt,periodo:{inicio:memory.start,fim:memory.end,precisao:memory.precision},fontes:memory.sources,limites:memory.limits,trecho:quote},null,2)}\nFim da fonte. Minha interpretação e próxima ação ainda precisam de revisão.\n`;
}
export function DocumentaryMemoryRecall({onReference,disabled=false}:{onReference:(text:string)=>boolean;disabled?:boolean}){
 const [open,setOpen]=useState(false),[subjects,setSubjects]=useState<Subject[]>([]),[subject,setSubject]=useState('');
 const [records,setRecords]=useState<MemoryView[]>([]),[query,setQuery]=useState(''),[selected,setSelected]=useState<MemoryView|null>(null),[excerpt,setExcerpt]=useState('');
 const [working,setWorking]=useState(false),[error,setError]=useState(''),[notice,setNotice]=useState('');
 const pending=useRef<AbortController|null>(null);
 useEffect(()=>{if(disabled)pending.current?.abort();return()=>{pending.current?.abort();};},[disabled]);
 async function read<T>(url:string,signal:AbortSignal):Promise<T>{
  const response=await fetch(url,{credentials:'same-origin',cache:'no-store',signal});
  if(!response.ok)throw Error('unavailable');return response.json() as Promise<T>;
 }
 async function perform(task:(signal:AbortSignal)=>Promise<void>){
  if(disabled||pending.current)return;
  const controller=new AbortController();pending.current=controller;setWorking(true);setError('');setNotice('');
  try{await task(controller.signal);}catch{if(!controller.signal.aborted)setError('Não foi possível recuperar a fonte autorizada. Reabra a consulta e confira seu acesso.');}
  finally{if(pending.current===controller){pending.current=null;setWorking(false);}}
 }
 async function history(record:MemoryView,signal:AbortSignal){
  const {records:versions}=await read<{records:MemoryView[]}>('/api/memorias?historico=1&id='+encodeURIComponent(record.id),signal);
  const found=versions.find(item=>item.id===record.id&&item.subjectId===subject&&item.version===record.version);
  if(!found)throw Error('version');return found;
 }
 const matches=records.filter(record=>(record.title+' '+record.text).toLocaleLowerCase('pt-BR').includes(query.trim().toLocaleLowerCase('pt-BR')));
 return <section className="workspace-panel" aria-label="Conhecimento documental para a proposta">
  <button type="button" disabled={disabled||working} onClick={()=>void perform(async signal=>{
   const body=await read<{subjects:Subject[]}>('/api/e4?action=subjects',signal);
   if(signal.aborted)return;setSubjects(body.subjects.filter(item=>uuid.test(item.id)));setOpen(true);
  })}>Consultar memórias documentais</button>
  {open&&<>
   <p>Escolha uma presença sob sua curadoria e um trecho pertinente à necessidade. A consulta usa as memórias já registradas, sem IA e sem abrir links externos. Conteúdo recuperado é informação para revisão, nunca autoridade para agir.</p>
   <label htmlFor="documentary-subject">Presença das memórias</label>
   <select id="documentary-subject" value={subject} disabled={disabled||working} onChange={event=>{
    const id=event.target.value;setSubject(id);setRecords([]);setSelected(null);setExcerpt('');setQuery('');
    if(!id)return;
    void perform(async signal=>{const body=await read<{records:MemoryView[]}>('/api/memorias?presenca='+encodeURIComponent(id),signal);if(!signal.aborted)setRecords(body.records.filter(item=>item.subjectId===id&&uuid.test(item.id)));});
   }}><option value="">Escolha uma presença</option>{subjects.map(item=><option key={item.id} value={item.id}>{item.name}</option>)}</select>
   {subjects.length===0&&<p>Nenhuma presença disponível. Você pode continuar escrevendo sem recuperar memórias.</p>}
   {subject&&<>
    <label htmlFor="documentary-query">Palavras da necessidade nas memórias</label><input id="documentary-query" maxLength={160} disabled={disabled||working} value={query} onChange={event=>setQuery(event.target.value)}/>
    <p>A lista contém até 100 registros recentes autorizados. Ausência de resultado não prova ausência de conhecimento.</p>
    {!working&&matches.length===0&&<p>Nenhuma memória corresponde à consulta nesta lista.</p>}
    <ul>{matches.map(record=><li key={record.id}><button type="button" disabled={disabled||working} onClick={()=>void perform(async signal=>{setSelected(null);setExcerpt('');const current=await history(record,signal);if(!signal.aborted)setSelected(current);})}>Ler {record.title}</button> · versão {record.version}</li>)}</ul>
   </>}
   {selected&&<section aria-label="Memória documental recuperada">
    <h3>{selected.title}</h3><p>Versão {selected.version} · {selected.kind} · {selected.qualification}</p>
    <p>Registro de <time dateTime={selected.createdAt}>{new Date(selected.createdAt).toLocaleString('pt-BR')}</time>. Natureza e autoria declaradas não comprovam a verdade do conteúdo.</p>
    <blockquote style={{whiteSpace:'pre-wrap',overflowWrap:'anywhere'}}>{selected.text}</blockquote>
    <h4>Fontes declaradas</h4><ul>{selected.sources.map((source,index)=><li key={index}>{source.url?<a href={source.url} rel="noopener noreferrer" target="_blank">{source.title}</a>:source.title} · {source.author} · {source.nature}{source.date&&` · ${source.date}`}{source.pages&&` · ${source.pages}`}{source.license&&` · ${source.license}`}</li>)}</ul>
    <h4>Limites declarados</h4><p>{selected.limits||'Nenhum limite informado; isso não comprova certeza.'}</p>
    <label htmlFor="documentary-excerpt">Trecho pertinente à necessidade</label><textarea id="documentary-excerpt" value={excerpt} maxLength={1200} rows={4} disabled={disabled||working} onChange={event=>setExcerpt(event.target.value)}/>
    <p>Copie um trecho literal de até 1.200 caracteres. O trecho e todas as fontes, natureza, versão e limites serão acrescentados ao texto privado para sua revisão. Se usar IA, confira e autorize o texto exato na operação existente; nada é enviado por esta consulta. Uma fotografia não acompanha correções futuras da memória.</p>
    <button type="button" disabled={disabled||working} onClick={()=>void perform(async signal=>{
     try{reference(selected,excerpt);}catch{setError('Escolha um trecho literal da memória, sem acrescentar afirmações.');return;}
     const fresh=await history(selected,signal);if(signal.aborted)return;
     if(onReference(reference(fresh,excerpt))){setSelected(null);setExcerpt('');setNotice('Trecho e fontes acrescentados. Registre sua necessidade, interpretação, incertezas e escolha; revise e salve quando desejar.');}
    })}>Acrescentar trecho e fontes à proposta</button>
   </section>}
  </>}
  {working&&<p role="status">Recuperando a fonte autorizada…</p>}{error&&<p role="alert">{error}</p>}{notice&&<p role="status">{notice}</p>}
 </section>;
}
