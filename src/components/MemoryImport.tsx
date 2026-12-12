'use client';
import {useMemo,useRef,useState,type ChangeEvent} from 'react';
import type {MemoryView} from '../lib/memory/read.server';
import {preparePrivateMemoryFile} from '../lib/memory/import-file';
import {connectInstructions,connectPurposes} from '../lib/memory/connect-instructions';
export function MemoryImport({subjectId,onImported,context=[]}:{subjectId:string;onImported:(records:MemoryView[])=>void;context?:MemoryView[]}){
 const [text,setText]=useState(''),[busy,setBusy]=useState(false),[message,setMessage]=useState('');
 const [purpose,setPurpose]=useState('conhecimento'),[prompt,setPrompt]=useState(''),[correction,setCorrection]=useState('');
 const [selected,setSelected]=useState<string[]>([]),[exporting,setExporting]=useState(false);
 const available=context.filter(record=>typeof record.subjectId==='string'&&record.subjectId.toLowerCase()===subjectId.toLowerCase());
 const chosen=available.filter(record=>selected.includes(record.id));
 const running=useRef(false);
 const prepared=useMemo(()=>{
  if(!text.trim())return {value:null,error:''};
  try{return {value:preparePrivateMemoryFile(text,subjectId),error:''};}
  catch(error){return {value:null,error:error instanceof Error?error.message:'Não foi possível conferir a resposta.'};}
 },[text,subjectId]);
 async function exportContext(){
  if(exporting||!chosen.length)return;
  setExporting(true);setMessage('');
  try{
   const response=await fetch('/api/memorias?presenca='+encodeURIComponent(subjectId),{cache:'no-store'});
   if(!response.ok)throw Error('Não foi possível confirmar o acesso ao contexto. Nada foi exportado.');
   const body=await response.json();
   if(!Array.isArray(body.records))throw Error('Não foi possível confirmar o acesso ao contexto. Nada foi exportado.');
   const current:MemoryView[]=chosen.map(old=>body.records.find((record:MemoryView)=>record.id===old.id&&record.subjectId===subjectId&&record.version===old.version));
   if(current.some(record=>!record)){setMessage('O contexto mudou. Reabra a presença e revise a seleção antes de exportar.');return;}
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
  <div className="field"><label htmlFor="connect-purpose">O que você quer preparar?</label><select id="connect-purpose" value={purpose} onChange={e=>{setPurpose(e.target.value);setPrompt('');setCorrection('');}}>{connectPurposes.map(p=><option key={p.id} value={p.id}>{p.label}</option>)}</select></div>
  <button type="button" onClick={()=>setPrompt(connectInstructions(purpose))}>Preparar instruções</button>
  {prompt&&<div className="field"><label htmlFor="connect-prompt">Instruções para sua IA</label><textarea id="connect-prompt" rows={7} readOnly value={prompt}/><p>Copie estas instruções para sua conversa e acrescente apenas o material que autoriza compartilhar. Não é necessário contratar uma API ou instalar ferramentas.</p><button type="button" onClick={async()=>{try{await navigator.clipboard.writeText(prompt);setMessage('Instruções copiadas.');}catch{setMessage('Selecione as instruções acima e copie.');}}}>Copiar instruções</button></div>}
  {available.length>0&&<fieldset><legend>Escolha conhecimento para levar à sua IA</legend><p>Nada é selecionado ou enviado automaticamente. Um arquivo já compartilhado fora do DigItap não pode ser recolhido por revogação posterior.</p>{available.map(record=><label key={record.id}><input type="checkbox" checked={selected.includes(record.id)} onChange={e=>setSelected(ids=>e.target.checked?[...ids,record.id]:ids.filter(id=>id!==record.id))}/>{record.title} · versão {record.version}</label>)}<button type="button" onClick={exportContext} disabled={exporting||!chosen.length}>{exporting?'Conferindo acesso…':'Baixar contexto selecionado'}</button></fieldset>}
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
