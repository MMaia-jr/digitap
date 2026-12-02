'use client';
import {useRef,useState,type ChangeEvent} from 'react';
import type {MemoryView} from '../lib/memory/read.server';
export function MemoryImport({subjectId,onImported}:{subjectId:string;onImported:(records:MemoryView[])=>void}){
 const [text,setText]=useState(''),[busy,setBusy]=useState(false),[message,setMessage]=useState('');
 const running=useRef(false);
 async function load(event:ChangeEvent<HTMLInputElement>){
  const file=event.target.files?.[0];if(!file)return;
  if(file.size>262144){setMessage('O lote é muito grande. Peça à IA para separá-lo em lotes menores.');return;}
  try{setText(await file.text());setMessage('Arquivo recebido. Confira a presença e importe o conjunto.');}catch{setMessage('Não foi possível ler o arquivo.');}
 }
 async function submit(){
  if(running.current)return;running.current=true;setBusy(true);setMessage('');
  try{
   const value=JSON.parse(text);
   if(!value||typeof value!=='object'||Array.isArray(value))throw Error('Confira o arquivo preparado pela IA.');
   if(value.subjectId!==undefined&&(typeof value.subjectId!=='string'||value.subjectId.toLowerCase()!==subjectId.toLowerCase()))throw Error('Este lote foi preparado para outra presença. Abra a presença correta.');
   const response=await fetch('/api/memorias/importar',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...value,subjectId})});
   const result=await response.json();if(!response.ok)throw Error(result.message??'Não foi possível importar.');
   onImported(result.results.map((item:{record:MemoryView})=>item.record));setMessage(result.message);
  }catch(error){setMessage(error instanceof SyntaxError?'O arquivo não contém um lote válido.':error instanceof Error?error.message:'Não foi possível importar.');}
  finally{running.current=false;setBusy(false);}
 }
 return <details className="memory-import"><summary>Importar documentação organizada por IA</summary>
  <p>Receba um lote preparado por sua IA e autorize o conjunto para esta presença. Os registros ficam privados e continuam disponíveis para correção manual.</p>
  <p>A identidade da IA e as classificações são informadas no lote; não são uma verificação dos fatos nem uma autorização permanente para agir.</p>
  <div className="field"><label htmlFor="memory-import-file">Arquivo preparado pela IA</label><input id="memory-import-file" type="file" accept="application/json,.json" onChange={load} disabled={busy}/></div>
  <details><summary>Colar ou conferir o lote</summary><div className="field"><label htmlFor="memory-import-text">Lote documental preparado pelo agente</label><textarea id="memory-import-text" rows={8} value={text} onChange={e=>setText(e.target.value)} maxLength={262144} disabled={busy}/></div></details>
  <button type="button" onClick={submit} disabled={busy||!text.trim()}>{busy?'Importando…':'Importar lote privado'}</button>
  {message&&<p role="status">{message}</p>}
 </details>;
}
