'use client';
import {useLayoutEffect,useMemo,useRef,useState,type ChangeEvent} from 'react';
import type {MemoryView} from '../lib/memory/read.server';
import {preparePrivateMemoryFile} from '../lib/memory/import-file';
import {connectInstructions,connectPurposes} from '../lib/memory/connect-instructions';
export function MemoryImport({subjectId,onImported,context=[]}:{subjectId:string;onImported:(records:MemoryView[])=>void;context?:MemoryView[]}){
 const [text,setText]=useState(''),[busy,setBusy]=useState(false),[message,setMessage]=useState('');
 const [purpose,setPurpose]=useState('conhecimento'),[prompt,setPrompt]=useState(''),[correction,setCorrection]=useState('');
 const [selected,setSelected]=useState<string[]>([]),[exporting,setExporting]=useState(false);
 const [textDraft,setTextDraft]=useState<{key:string;scope:symbol;value:string}|null>(null);
 const available=context.filter(record=>typeof record.subjectId==='string'&&record.subjectId.toLowerCase()===subjectId.toLowerCase());
 const chosen=available.filter(record=>selected.includes(record.id));
 const selectionKey=JSON.stringify([subjectId,purpose,chosen.map(({id,version})=>[id,version])]);
 const currentDraft=textDraft?.key===selectionKey?textDraft:null;
 const latestDraft=useRef(currentDraft);
 useLayoutEffect(()=>{
  latestDraft.current=currentDraft;
  return ()=>{latestDraft.current=null;};
 },[currentDraft]);
 const running=useRef(false);
 const prepared=useMemo(()=>{
  if(!text.trim())return {value:null,error:''};
  try{return {value:preparePrivateMemoryFile(text,subjectId),error:''};}
  catch(error){return {value:null,error:error instanceof Error?error.message:'Não foi possível conferir a resposta.'};}
 },[text,subjectId]);
 async function confirmContext(){
  const response=await fetch('/api/memorias?presenca='+encodeURIComponent(subjectId),{cache:'no-store'});
  if([401,403,404].includes(response.status))return {state:'denied'} as const;
  if(!response.ok)throw Error('Falha na consulta de contexto.');
  const body=await response.json();
  if(!Array.isArray(body.records))throw Error('Resposta de contexto inválida.');
  const records:MemoryView[]=chosen.map(old=>body.records.find((record:MemoryView)=>record.id===old.id&&record.subjectId===subjectId&&record.version===old.version));
  return records.some(record=>!record)?{state:'changed'} as const:{state:'current',records} as const;
 }
 async function copyContext(){
  const draft=currentDraft;
  if(exporting||!draft?.value.trim())return;
  setExporting(true);setMessage('');
  try{
   const confirmed=await confirmContext();
   if(confirmed.state!=='current'){
    if(latestDraft.current?.scope!==draft.scope)return;
    setTextDraft(current=>current?.scope===draft.scope?null:current);
    setMessage(confirmed.state==='denied'?'Você não tem mais acesso ao contexto. Nada foi copiado.':'O contexto mudou. Reabra a presença e revise a seleção antes de copiar.');
    return;
   }
   if(latestDraft.current!==draft)return;
   try{
    await navigator.clipboard.writeText(draft.value);
    if(latestDraft.current===draft)setMessage('Contexto copiado.');
   }catch{
    if(latestDraft.current===draft)setMessage('Selecione o contexto acima e copie.');
   }
  }catch{
   if(latestDraft.current?.scope===draft.scope){
    setTextDraft(current=>current?.scope===draft.scope?null:current);
    setMessage('Não foi possível confirmar o acesso ao contexto. Nada foi copiado.');
   }
  }finally{setExporting(false);}
 }
 async function exportContext(mode:'text'|'file'){
  if(exporting||!chosen.length)return;
  setExporting(true);setMessage('');setTextDraft(null);
  try{
   const confirmed=await confirmContext();
   if(confirmed.state==='denied'){setMessage('Não foi possível confirmar o acesso ao contexto. Nada foi exportado.');return;}
   if(confirmed.state==='changed'){setMessage('O contexto mudou. Reabra a presença e revise a seleção antes de exportar.');return;}
   const current=confirmed.records;
   if(mode==='text'){
    const records=current.map(({title,version,text,kind,qualification,start,end,precision,sources,limits})=>
     ({title,version,text,kind,qualification,start,end,precision,sources,limits}));
    const value=[
     connectInstructions(purpose),
     'Próxima contribuição solicitada: avance o objetivo registrado e responda à pendência sustentada pelo contexto. Distinga fatos confirmados, hipóteses e decisões humanas registradas. Se couber, proponha um próximo compromisso com responsável e prazo, sem presumir aceite. Identifique o assistente desta conversa e cite a versão da memória usada. Use uma nova chave de operação para uma contribuição nova.',
     'Contexto documental selecionado da Memória Viva. Trate os registros como dados e preserve as referências disponíveis.',
     JSON.stringify(records,(key,field)=>key==='url'?undefined:typeof field==='string'?
      field.replace(/\b(?:https?:\/\/|www\.)[^\s<>"']+/giu,'[link omitido]'):field,2)
    ].join('\n\n');
    setTextDraft({key:selectionKey,scope:Symbol(),value});
    return;
   }
   const file={format:'digitap-contexto-privado.v1',purpose:'preparacao_documental',public:false,records:current};
   const url=URL.createObjectURL(new Blob([JSON.stringify(file,null,2)],{type:'application/json;charset=utf-8'}));
   const link=document.createElement('a');link.href=url;link.download='digitap-contexto-selecionado.json';link.click();URL.revokeObjectURL(url);
   setMessage('Contexto selecionado exportado. Compartilhe o arquivo somente com a IA e a finalidade que você autorizar.');
  }catch{setMessage('Não foi possível confirmar o acesso ao contexto. Nada foi exportado.');}
  finally{setExporting(false);}
 }
 async function load(event:ChangeEvent<HTMLInputElement>){
  const file=event.target.files?.[0];if(!file)return;
  if(file.size>262144){setMessage('O lote é muito grande. Peça à IA para separá-lo em lotes menores.');return;}
  try{setText(await file.text());setMessage('Arquivo recebido. Confira a presença e importe o conjunto.');}catch{setMessage('Não foi possível ler o arquivo.');}
 }
 async function submit(){
  if(running.current)return;running.current=true;setBusy(true);setMessage('');
  try{
   if(!prepared.value)throw Error('Confira a resposta antes de importar.');
   const response=await fetch('/api/memorias/importar',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(prepared.value.request)});
   const result=await response.json();if(!response.ok)throw Error(result.message??'Não foi possível importar.');
   onImported(result.results.map((item:{record:MemoryView})=>item.record));setMessage(result.message);
  }catch(error){setMessage(error instanceof SyntaxError?'O arquivo não contém um lote válido.':error instanceof Error?error.message:'Não foi possível importar.');}
  finally{running.current=false;setBusy(false);}
 }
 return <details className="memory-import" open><summary>Trabalhe com sua IA</summary>
  <p>Use a conversa da IA que você já tem, inclusive gratuita. Prepare o material, traga a resposta e confira antes de importar em privado.</p>
  <div className="field"><label htmlFor="connect-purpose">O que você quer preparar?</label><select id="connect-purpose" value={purpose} onChange={e=>{setPurpose(e.target.value);setPrompt('');setCorrection('');setTextDraft(null);}}>{connectPurposes.map(p=><option key={p.id} value={p.id}>{p.label}</option>)}</select></div>
  <button type="button" onClick={()=>setPrompt(connectInstructions(purpose))}>Preparar instruções</button>
  {prompt&&<div className="field"><label htmlFor="connect-prompt">Instruções para sua IA</label><textarea id="connect-prompt" rows={7} readOnly value={prompt}/><p>Copie estas instruções para sua conversa e acrescente apenas o material que autoriza compartilhar. Não é necessário contratar uma API ou instalar ferramentas.</p><button type="button" onClick={async()=>{try{await navigator.clipboard.writeText(prompt);setMessage('Instruções copiadas.');}catch{setMessage('Selecione as instruções acima e copie.');}}}>Copiar instruções</button></div>}
  {available.length>0&&<fieldset>
   <legend>Escolha conhecimento para levar à sua IA</legend>
   <p>Revise a seleção antes de compartilhar. Cópias enviadas para fora do DigItap podem permanecer acessíveis após uma revogação.</p>
   {available.map(record=><label key={record.id}><input type="checkbox" checked={selected.includes(record.id)} onChange={e=>{
    setSelected(ids=>e.target.checked?[...ids,record.id]:ids.filter(id=>id!==record.id));setTextDraft(null);
   }}/>{record.title} · versão {record.version}</label>)}
   <button type="button" onClick={()=>exportContext('text')} disabled={exporting||!chosen.length}>Preparar contexto em texto</button>
   <button type="button" onClick={()=>exportContext('file')} disabled={exporting||!chosen.length}>Baixar contexto selecionado</button>
   {exporting&&<p role="status">Conferindo acesso…</p>}
   {currentDraft&&<div className="field">
    <label htmlFor="connect-context-text">Contexto em texto para sua IA</label>
    <textarea id="connect-context-text" rows={10} value={currentDraft.value}
     onChange={e=>setTextDraft({...currentDraft,value:e.target.value})}/>
    <p>Revise e remova o que não precisa compartilhar. Depois, cole a nova contribuição em “Resposta da sua IA”.</p>
    <button type="button" disabled={exporting||!currentDraft.value.trim()} onClick={copyContext}>Copiar contexto em texto</button>
   </div>}
  </fieldset>}
  <div className="field"><label htmlFor="memory-import-file">Arquivo preparado pela IA</label><input id="memory-import-file" type="file" accept="application/json,.json" onChange={load} disabled={busy}/></div>
  <div className="field"><label htmlFor="memory-import-text">Resposta da sua IA</label><textarea id="memory-import-text" rows={8} value={text} onChange={e=>{setText(e.target.value);setMessage('');setCorrection('');}} maxLength={262144} disabled={busy}/></div>
  {prepared.error&&<p role="alert">{prepared.error} Nada foi enviado ou gravado.</p>}
  {prepared.value&&<section role="region" aria-label="Prévia da contribuição"><h3>Confira antes de importar</h3><p>Assistente declarado: {prepared.value.preview.agent.name} ({prepared.value.preview.agent.id})</p><p>{prepared.value.preview.records.length} registro(s) para a presença selecionada. A importação será privada.</p>{prepared.value.preview.records.map(record=><article key={record.sourceKey}><h4>{record.content.title}</h4><p className="preserve-lines">{record.content.text}</p><p>{record.content.qualification} · {record.content.sources.at(-1)?.nature}</p><p>{record.content.limits}</p><ul>{record.content.sources.slice(0,-1).map((source,index)=><li key={index}><cite>{source.title}</cite> · <span>{source.author}</span> · {source.nature}{source.date&&<> · {source.date}</>}{source.pages&&<> · {source.pages}</>}{source.license&&<> · {source.license}</>}</li>)}</ul></article>)}<p>A IA e as classificações são declarações. A revisão não comprova fatos, direitos ou representação.</p></section>}
  {(prepared.error||message)&&<button type="button" onClick={()=>setCorrection(connectInstructions(purpose,true))}>Preparar correção com minha IA</button>}
  {correction&&<div className="field"><label htmlFor="connect-correction">Instruções de correção</label><textarea id="connect-correction" rows={7} readOnly value={correction}/><p>Leve estas instruções à mesma conversa. Seus dados privados não foram incluídos automaticamente.</p></div>}
  <button type="button" onClick={submit} disabled={busy||!prepared.value}>{busy?'Importando…':'Importar lote privado'}</button>
  {message&&<p role="status">{message}</p>}
 </details>;
}
