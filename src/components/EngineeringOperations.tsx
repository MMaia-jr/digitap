'use client';
import {useEffect,useRef,useState} from 'react';
import type {Scope} from '../lib/activities/engineering';

const url='/api/admin/atividades/operacoes';
const labels={
 atividade_id:'Atividade (UUID)',destino:'Ramo de destino',base:'SHA atual do destino',
 ref:'Ramo candidato',candidato:'SHA candidato',testes:'SHA-256 dos testes',
 revisao:'SHA-256 da revisão',efeitos:'Efeitos previstos',condicoes:'Condições de execução',
 validade:'Validade UTC (AAAA-MM-DDTHH:mm:ssZ)'
};
const actions:Record<string,Record<string,string>>={
 pendente:{aprovar:'Aprovar',recusar:'Recusar'},
 aprovada:{revogar:'Revogar',executar:'Reservar execução'},
 incerta:{concluir:'Confirmar merge observado',falhar:'Confirmar ausência de efeito'}
};
type Entry={id:string;estado:string;escopo:Scope;vigente:boolean;recibos:{pedido_id:string;estado:string;motivo:string;em:string}[]};

export function EngineeringOperations(){
 const [allowed,setAllowed]=useState(false);
 const [rows,setRows]=useState<Entry[]>([]);
 const [status,setStatus]=useState('Carregando operações…');
 const [busy,setBusy]=useState(true);
 const retry=useRef(new Map<string,string>());
 const lock=useRef(false);
 async function refresh(message='',signal?:AbortSignal){
  try{
   const res=await fetch(url,{cache:'no-store',signal});
   if(signal?.aborted)return;
   if(res.status===403||res.status===401){setAllowed(false);setRows([]);setStatus('');return;}
   if(!res.ok)throw Error();
   setAllowed(true);setRows((await res.json()).operacoes);
   setStatus(message);
  }catch{if(!signal?.aborted)setStatus('Consulta indisponível. Atualize para recuperar recibos.');}
  finally{if(!signal?.aborted)setBusy(false);}
 }
 useEffect(()=>{
  const controller=new AbortController();
  const timer=setTimeout(()=>void refresh('',controller.signal),0);
  return ()=>{clearTimeout(timer);controller.abort();};
 },[]);
 async function send(form:HTMLFormElement,id?:string,acao='propor'){
  if(lock.current)return;
  lock.current=true;
  setBusy(true);
  const fields=Object.fromEntries(new FormData(form));
  const body=id?{id,acao,motivo:fields.motivo}:{acao,escopo:{repo:'digitap',...fields}};
  const signature=JSON.stringify(body);
  const pedido_id=retry.current.get(signature)??crypto.randomUUID();
  retry.current.set(signature,pedido_id);
  try{
   const res=await fetch(url,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...body,pedido_id})});
   const result=await res.json();
   if(res.ok){form.reset();retry.current.delete(signature);}
   await refresh(result.message+' Pedido '+pedido_id);
  }catch{await refresh('Resultado desconhecido. Confira o pedido '+pedido_id);}
  finally{lock.current=false;}
 }
 if(!allowed&&!status)return null;
  return <details><summary>Merge local · digitap</summary>
   <p>Somente avanço direto em laboratório. A reserva bloqueia novas tentativas até conferir o destino. O servidor não altera o Git.</p>
   <details><summary>Propor merge</summary>
    <form onSubmit={e=>{e.preventDefault();void send(e.currentTarget);}}>
     {Object.entries(labels).map(([name,label])=><label className="field" key={name}>{label}<input required name={name} maxLength={500}/></label>)}
     <button disabled={busy}>Propor</button>
    </form>
   </details>
   <button disabled={busy} onClick={()=>{setBusy(true);void refresh();}}>Atualizar recibos</button>
   <p role="status">{status}</p>
   {rows.map(r=><article key={r.id} style={{overflowWrap:'anywhere'}}>
    <h3>{r.escopo.ref} → {r.escopo.destino} · {r.estado} {r.vigente?'':'· prazo encerrado'}</h3>
    <p>Operação {r.id}</p>
    {Object.entries(labels).map(([key,label])=><div key={key}>{label} · {r.escopo[key as keyof Scope]}</div>)}
    {r.recibos.map(item=><p key={item.pedido_id}>{item.em} · {item.estado} · {item.motivo} · {item.pedido_id}</p>)}
    {actions[r.estado]&&<form onSubmit={e=>{
     e.preventDefault();
     const button=(e.nativeEvent as SubmitEvent).submitter;
     if(button instanceof HTMLButtonElement)void send(e.currentTarget,r.id,button.value);
    }}>
     <label className="field">Motivo ou evidência da conferência<input name="motivo" required minLength={5} maxLength={500}/></label>
     {Object.entries(actions[r.estado]).map(([key,label])=><button key={key} value={key} disabled={busy||(!r.vigente&&['aprovar','executar'].includes(key))}>{label}</button>)}
    </form>}
   </article>)}
  </details>;

}
