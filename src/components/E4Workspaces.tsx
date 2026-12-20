'use client';
import Link from 'next/link';
import {PresenceIdentity} from './PresenceIdentity';
import type {ProfileMedia} from '../lib/portfolio-media/model';
import styles from './PublicDiscovery.module.css';
import {formationRepairActivity,formationRepairNeed,formationRepairProvider} from '../lib/cooperation/contexts';
import {originHref,parseMemoryOrigin,type MemoryOrigin} from '../lib/cooperation/origin';
import { useState, type FormEvent } from 'react';
import { capabilityCategories, type CapabilityCategory } from '../lib/capabilities/matching';

type Subject={id:string;name:string;type:string};
type Capability={id:string;subject_id:string;description:string;category:CapabilityCategory;conditions:string;visibility:'privada'|'publica';status?:string;estado?:string;version?:number;versao?:number;origin?:MemoryOrigin|null};
type Match={synthetic?:boolean;needOwnerSubjectId?:string;capability_id?:string;capabilityId?:string;subject_id?:string;subjectId?:string;subject_name?:string;subjectName?:string;description:string;category:CapabilityCategory;conditions:string;need_id?:string;needId?:string;project_id?:string;projectId?:string;project_title?:string;projectTitle?:string;activity_id?:string;activityId?:string;activity_title?:string;activityTitle?:string;need_description?:string;needDescription?:string;need_conditions?:string;needConditions?:string;reason:string;certainty:string};
type ActivityNeed={id:string;atividade_id:string;atividade_titulo:string;publicador:string;publicador_id?:string;descricao:string;categorias:CapabilityCategory[];condicoes:string;certainty:'solicitacao_declarada_nao_verificada'};
const labels:Record<CapabilityCategory,string>={agroecologia:'Agroecologia',cultura:'Cultura',comunicacao:'Comunicação',cuidado:'Cuidado',educacao:'Educação',gestao:'Gestão',mobilizacao:'Mobilização',tecnologia:'Tecnologia',outros:'Outras áreas'};
async function post(body:Record<string,unknown>){const response=await fetch('/api/e4',{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});const result=await response.json();if(!response.ok)throw new Error(result.message??'Não foi possível concluir.');return result;}
export function CapabilitiesWorkspace({subjects,initialCapabilities,initialSubject,memorySource}:{
 subjects:Subject[];initialCapabilities:Capability[];initialSubject?:string;memorySource?:{origin:MemoryOrigin;created:string};
}){
 const [items,setItems]=useState(initialCapabilities),[selected,setSelected]=useState(initialSubject??subjects[0]?.id??''),[description,setDescription]=useState(''),[category,setCategory]=useState<CapabilityCategory>('outros'),[conditions,setConditions]=useState(''),[editing,setEditing]=useState<Capability|null>(null),[publicChoice,setPublicChoice]=useState(false),[message,setMessage]=useState(''),[busy,setBusy]=useState(false),[failed,setFailed]=useState(false);
 const [origin,setOrigin]=useState<MemoryOrigin|null|undefined>(undefined);
 async function refresh(subjectId=selected){
  if(!subjectId)return;
  const response=await fetch(`/api/e4?action=capabilities&subject_id=${encodeURIComponent(subjectId)}`,{credentials:'same-origin',cache:'no-store'});
  if(!response.ok)throw new Error('Não foi possível consultar as declarações desta presença.');
  const data=await response.json();
  setItems(Array.isArray(data.capabilities)?data.capabilities:[]);
 }
 async function changeSubject(subjectId:string){
  setSelected(subjectId);reset();setItems([]);setBusy(true);setMessage('');setFailed(false);
  try{await refresh(subjectId);}
  catch(error){setFailed(true);setMessage(error instanceof Error?error.message:'Serviço indisponível.');}
  finally{setBusy(false);}
 }
 function edit(item:Capability){setOrigin(item.origin);setEditing(item);setDescription(item.description);setCategory(item.category);setConditions(item.conditions);setPublicChoice(item.visibility==='publica');setMessage('');}
 function reset(){setOrigin(undefined);setEditing(null);setDescription('');setCategory('outros');setConditions('');setPublicChoice(false);}
 async function save(e:FormEvent){
  e.preventDefault();
  if(busy||!selected)return;
  setBusy(true);setMessage('');setFailed(false);
  try{
   const visibility=editing&&publicChoice?'publica':'privada';
   const payload=editing
    ?{action:'update-capability',id:editing.id,expectedVersion:editing.version??editing.versao??1,description,category,conditions,visibility,...(origin===undefined?{}:{origin})}
    :{action:'create-capability',subjectId:selected,description,category,conditions};
   const saved: Partial<Capability> | undefined = (await post(payload))?.capability;
   if(!saved||typeof saved.id!=='string'||!saved.id||saved.subject_id!==selected||
      (editing&&saved.id!==editing.id)||saved.visibility!==visibility||typeof saved.description!=='string'||
      typeof saved.conditions!=='string'||!saved.category||!capabilityCategories.includes(saved.category)||
      !Number.isSafeInteger(saved.version)||Number(saved.version)<1){
    throw new Error('Não foi possível confirmar o salvamento. Recarregue a página antes de tentar novamente.');
   }
   setItems(current=>[saved as Capability,...current.filter(item=>item.id!==saved.id)]);
   reset();
   setMessage('Capacidade salva. É uma declaração não verificada; não indica disponibilidade ou compromisso.');
  }catch(error){setFailed(true);setMessage(error instanceof Error&&error.name==='Error'?error.message:'Não foi possível confirmar o salvamento. Recarregue a página antes de tentar novamente.');}
  finally{setBusy(false);}
 }
 async function archive(item:Capability){setBusy(true);setMessage('');setFailed(false);try{await post({action:'archive-capability',id:item.id,expectedVersion:item.version??item.versao??1});await refresh();setMessage('Capacidade arquivada e retirada da descoberta.');}catch(error){setFailed(true);setMessage(error instanceof Error?error.message:'Serviço indisponível.');}finally{setBusy(false);}}
 return <section className="workspace-page" aria-labelledby="capabilities-title"><p className="eyebrow">Meu espaço · Declarações próprias</p><h1 id="capabilities-title">Minhas capacidades</h1><p>As declarações começam privadas. São informações fornecidas por você, não verificadas; não indicam qualificação comprovada, disponibilidade ou compromisso.</p><p>Suas declarações são privadas da sua conta até que você autorize a apresentação pública.</p>{subjects.length>1&&<div className="field"><label htmlFor="e4-subject">Sujeito que declara</label><select id="e4-subject" value={selected} disabled={busy} onChange={e=>void changeSubject(e.target.value)}>{subjects.map(s=><option key={s.id} value={s.id}>{s.name}</option>)}</select></div>}{!subjects.length&&<p role="status">Conclua seu perfil de pessoa física ou obtenha autorização vigente para um sujeito antes de registrar capacidades.</p>}{message&&<p role={failed?"alert":"status"}>{message}</p>}
 {memorySource&&selected===initialSubject&&<p><Link href={originHref(memorySource.origin)}>Minha realização na cooperação</Link> · <time dateTime={memorySource.created}>{new Date(memorySource.created).toLocaleDateString('pt-BR',{timeZone:'America/Sao_Paulo'})}</time>. Escolha a declaração que deseja editar.</p>}
 <form onSubmit={save} className="workspace-panel"><h2>{editing?'Editar declaração':'Registrar capacidade'}</h2><div className="field"><label htmlFor="cap-desc">Descrição</label><textarea id="cap-desc" minLength={3} value={description} onChange={e=>setDescription(e.target.value)} maxLength={1000} required/></div><div className="field"><label htmlFor="cap-category">Área de atuação declarada</label><select id="cap-category" value={category} onChange={e=>setCategory(e.target.value as CapabilityCategory)}>{capabilityCategories.map(c=><option key={c} value={c}>{labels[c]}</option>)}</select></div><div className="field"><label htmlFor="cap-conditions">Condições de colaboração</label><textarea id="cap-conditions" value={conditions} onChange={e=>setConditions(e.target.value)} maxLength={1000}/></div>{editing&&memorySource&&selected===initialSubject&&<button type="button" className="button-outline" onClick={()=>setOrigin(memorySource.origin)}>Usar esta realização como origem privada</button>}{editing&&origin&&<p><Link href={originHref(origin)}>Realização vinculada</Link> <button type="button" className="button-outline" onClick={()=>setOrigin(null)}>Remover referência</button></p>}{editing&&<label className="checkbox-field"><input type="checkbox" aria-label="Autorizar apresentação pública" checked={publicChoice} onChange={e=>setPublicChoice(e.target.checked)}/> Autorizar apresentação pública</label>}<p>Não declare disponibilidade ou qualificação que não queira tornar explícita.</p><button disabled={busy||!selected}>{busy?'Salvando…':editing?'Salvar capacidade':'Salvar capacidade privada'}</button>{editing&&<button type="button" className="button-outline" disabled={busy} onClick={reset}>Cancelar edição</button>}</form>
 <section className="workspace-panel"><h2>Declarações registradas</h2>{items.length?<ul>{items.map(item=><li key={item.id}><article><h3>{labels[item.category]}</h3><p>{item.description}</p>{item.conditions&&<p>Condições: {item.conditions}</p>}<p>{item.visibility==='publica'?'Apresentação pública autorizada':'Privada'} · {item.status==='arquivada'||item.estado==='arquivada'?'Arquivada':'Ativa'}</p>{item.origin&&<p><Link href={originHref(item.origin)}>Origem privada da declaração</Link></p>}{item.origin&&item.visibility==='publica'&&item.status==='ativa'&&<p><Link href={`/encontros?presenca=${item.subject_id}&capacidade=${item.id}`}>Buscar oportunidades para esta capacidade</Link></p>}<button type="button" disabled={busy} onClick={()=>edit(item)}>Editar</button><button type="button" className="button-outline" disabled={busy||item.status==='arquivada'||item.estado==='arquivada'} onClick={()=>void archive(item)}>Arquivar</button></article></li>)}</ul>:<p>Nenhuma capacidade registrada.</p>}</section></section>;
}

export function EncountersWorkspace({portraits={},subjects,matches,matchesUnavailable=false,interests,activityNeeds=[],activityNeedsUnavailable=false,initialSubject,sourceCapability}:{portraits?:Record<string,ProfileMedia>;initialSubject?:string;sourceCapability?:string;subjects:Subject[];matches:Match[];matchesUnavailable?:boolean;interests:Record<string,unknown>[];activityNeeds?:ActivityNeed[];activityNeedsUnavailable?:boolean}){
 const [selected,setSelected]=useState(initialSubject??subjects[0]?.id??''),[message,setMessage]=useState(''),[busy,setBusy]=useState(false),[own,setOwn]=useState(interests);
 async function refreshOwn(subjectId:string){const response=await fetch(`/api/e4?action=interests&subject_id=${encodeURIComponent(subjectId)}`,{credentials:'same-origin',cache:'no-store'});if(!response.ok)throw new Error('Não foi possível atualizar suas manifestações.');const data=await response.json();setOwn(Array.isArray(data.interests)?data.interests:[]);}
 const activeCapability=selected===initialSubject?sourceCapability:undefined;
 const displayedMatches=activeCapability?matches.filter(item=>(item.capability_id??item.capabilityId)===activeCapability&&item.needOwnerSubjectId!==selected):matches;
 async function changeInterestSubject(subjectId:string){
  setOwn([]);setSelected(subjectId);setBusy(true);setMessage('');
  try{await refreshOwn(subjectId);}
  catch(error){setMessage(error instanceof Error?error.message:'Serviço indisponível.');}
  finally{setBusy(false);}
 }
 async function manifestNeed(needId:string,capabilityId?:string){if(!selected||busy)return;setBusy(true);setMessage('');try{const result=await post({action:'manifest-interest',needId,subjectId:selected,requestId:globalThis.crypto.randomUUID(),...(capabilityId?{capabilityId}:{})});await refreshOwn(selected);setMessage(result.interest?.repetido?'Este sujeito já tinha manifestado interesse.':'Interesse registrado. O titular poderá consultar a manifestação; ela não cria participação.');}catch(error){setMessage(error instanceof Error?error.message:'Serviço indisponível.');}finally{setBusy(false);}}
 async function manifest(match:Match){const id=match.need_id??match.needId;if(id)await manifestNeed(id,activeCapability);}
 async function withdraw(item:Record<string,unknown>){setBusy(true);try{await post({action:'withdraw-interest',id:item.id,subjectId:selected,expectedVersion:item.versao});const result=await fetch(`/api/e4?action=interests&subject_id=${encodeURIComponent(selected)}`,{cache:'no-store'});const data=await result.json();setOwn(data.interests??[]);setMessage('Manifestação retirada.');}catch(error){setMessage(error instanceof Error?error.message:'Serviço indisponível.');}finally{setBusy(false);}}
 return <section className={styles.page}><p className="eyebrow">Encontros · Declarações públicas</p><h1>Descobrir compatibilidades</h1><p className={styles.lead}>As sugestões usam somente categorias declaradas em comum. Não são ranking, confirmação de capacidade ou compromisso de colaboração.</p>{subjects.length===0&&<p id="encontros-identificacao" className={styles.meta}>Identificação é necessária para registrar sua manifestação.</p>}{subjects.length>0&&<div className="field"><label htmlFor="interest-subject">Manifestar como</label><select id="interest-subject" value={selected} disabled={busy} onChange={e=>void changeInterestSubject(e.target.value)}>{subjects.map(s=><option key={s.id} value={s.id}>{s.name}</option>)}</select></div>}{message&&<p role="status">{message}</p>}
 {own.length>0&&<section className={styles.group}><h2>Minhas manifestações</h2><ul>{own.map((interest,index)=>{
 const origin=parseMemoryOrigin({activityId:interest.origem_atividade_id,sequence:interest.origem_sequencia});
 return <li key={String(interest.id??index)}><p>{String(interest.projeto_titulo??interest.atividade_titulo??'Atividade ou projeto')} · {String(interest.status)}</p>{origin&&<p><Link href={originHref(origin)}>Realização que deu origem à manifestação</Link></p>}{interest.status==='ativo'&&interest.necessidade_id===formationRepairNeed&&selected===formationRepairProvider&&<p><Link href={`/atividade/${formationRepairActivity}/cooperacao#necessidade-${formationRepairNeed}`}>Preparar uma proposta de reparo</Link></p>}{interest.status==='ativo'&&<button type="button" disabled={busy} onClick={()=>void withdraw(interest)}>Retirar manifestação</button>}</li>})}</ul></section>}
 <section className={styles.group}><h2>Pedidos de ajuda em atividades</h2>{activityNeedsUnavailable?<p role="status">Não foi possível verificar os pedidos de ajuda agora. Tente novamente mais tarde.</p>:activityNeeds.length===0?<p>Nenhum pedido público de ajuda disponível no momento.</p>:<ul className={styles.grid}>{activityNeeds.map(need=><li key={need.id} id={'necessidade-'+need.id}><article className={styles.card}><h3><Link href={'/atividade/'+need.atividade_id}>{need.atividade_titulo}</Link></h3><p>{need.publicador_id&&<PresenceIdentity subjectId={need.publicador_id} name={need.publicador} portrait={portraits[need.publicador_id]}/>} {need.publicador} declarou uma necessidade para atividade publicada.</p><p>{need.descricao}</p><p className={styles.meta}>Áreas declaradas: {need.categorias.map(category=>labels[category]).join(', ')}</p><p>Condições: {need.condicoes||'Não informadas'}</p><p className="hint">Solicitação declarada, não verificada. Demonstrar interesse não cria vínculo, colaboração ou compromisso.</p>{subjects.length>0?<button type="button" disabled={busy} onClick={()=>void manifestNeed(need.id)}>Manifestar interesse</button>:<p className={styles.actions}><Link aria-describedby="encontros-identificacao" className="button button-outline" href={'/login?necessidade='+need.id}>Entrar para manifestar interesse</Link></p>}</article></li>)}</ul>}</section>
 <section className={styles.group}>
  <h2>Compatibilidades encontradas</h2>
  {activeCapability&&<p>Considerando a capacidade selecionada. <Link href="/encontros">Ver todas as compatibilidades</Link></p>}
  {matchesUnavailable ? <p role="status">Não foi possível consultar as compatibilidades agora.</p> : displayedMatches.length === 0 ? <p>Nenhuma compatibilidade encontrada com as declarações públicas atuais.</p> : <ul className={styles.grid}>
    {displayedMatches.map((item, index) => {
      const subjectId = item.subject_id ?? item.subjectId;
      const name = item.subject_name ?? item.subjectName;
      const title = item.activity_title ?? item.activityTitle ?? item.project_title ?? item.projectTitle;
      return <li id={displayedMatches.findIndex(other=>(other.need_id??other.needId)===(item.need_id??item.needId))===index?'necessidade-'+(item.need_id??item.needId):undefined} key={`${item.need_id ?? item.needId}-${item.capability_id ?? item.capabilityId}-${index}`}>
        <article className={styles.card} aria-label={'Sugestão para '+title}>
          {item.synthetic&&<p className="demo-tag">Exercício demonstrativo · participantes fictícios</p>}
          <h3>{title}</h3>
          <p>{item.need_description ?? item.needDescription}</p>
          {item.projectId && <p><Link prefetch={false} href={'/iniciativa/' + item.projectId}>Ver iniciativa e necessidades</Link></p>}
          {item.needOwnerSubjectId && <Link prefetch={false} href={'/perfil/' + item.needOwnerSubjectId}>
            <PresenceIdentity subjectId={item.needOwnerSubjectId} name="Quem conduz o projeto" portrait={portraits[item.needOwnerSubjectId]}/>Conhecer quem conduz o projeto
          </Link>}
          <p><strong>{subjectId ? <Link prefetch={false} href={'/perfil/' + subjectId}><PresenceIdentity subjectId={subjectId} name={name??'Presença'} portrait={portraits[subjectId]}/>{name}</Link> : name}</strong> declarou: {item.description}</p>
          <p>{item.reason}</p>
          <p className={styles.meta}>Condições declaradas: {item.conditions || 'Não informadas'} · {(item.need_conditions ?? item.needConditions) || 'Não informadas'}</p>
          <p className="hint">Não verificado. Esta sugestão não confirma colaboração.</p>
          {subjects.length > 0 ? <button type="button" disabled={busy} onClick={() => void manifest(item)}>Manifestar interesse</button> : <p className={styles.actions}><Link aria-describedby="encontros-identificacao" className="button button-outline" href={'/login?necessidade='+(item.need_id??item.needId)}>Entrar para manifestar interesse</Link></p>}
        </article>
      </li>;
    })}
  </ul>}
 </section></section>;
}

export function ProjectNeedsWorkspace({project,needs,interests:receivedInterests}:{project:{id:string;titulo:string};needs:Record<string,unknown>[];interests:Record<string,unknown>[]}){
 const interests=receivedInterests.filter(interest=>interest.status==='ativo'&&interest.projeto_id===project.id);
 const [description,setDescription]=useState(''),[conditions,setConditions]=useState(''),[selected,setSelected]=useState<CapabilityCategory[]>([]),[message,setMessage]=useState(''),[busy,setBusy]=useState(false),[editing,setEditing]=useState<Record<string,unknown>|null>(null),[visibility,setVisibility]=useState<'privada'|'visivel'>('privada');
 async function create(e:FormEvent){e.preventDefault();setBusy(true);try{if(editing)await post({action:'update-need',id:editing.id,expectedVersion:editing.versao,description,categories:selected,conditions,visibility,state:editing.estado});else await post({action:'create-need',projectId:project.id,description,categories:selected,conditions});window.location.reload();}catch(error){setMessage(error instanceof Error?error.message:'Serviço indisponível.');}finally{setBusy(false);}}
 function edit(need:Record<string,unknown>){setEditing(need);setDescription(String(need.descricao));setConditions(String(need.condicoes??''));setSelected(Array.isArray(need.categorias)?need.categorias as CapabilityCategory[]:[]);setVisibility(need.visibilidade==='visivel'?'visivel':'privada');}
 function cancelEdit(){setEditing(null);setDescription('');setConditions('');setSelected([]);setVisibility('privada');}
 async function makeVisible(need:Record<string,unknown>){setBusy(true);try{await post({action:'update-need',id:need.id,expectedVersion:need.versao,description:need.descricao,categories:need.categorias,conditions:need.condicoes,visibility:'visivel',state:'aberta'});window.location.reload();}catch(error){setMessage(error instanceof Error?error.message:'Serviço indisponível.');}finally{setBusy(false);}}
 async function close(need:Record<string,unknown>){setBusy(true);try{await post({action:'close-need',id:need.id,expectedVersion:need.versao});window.location.reload();}catch(error){setMessage(error instanceof Error?error.message:'Serviço indisponível.');}finally{setBusy(false);}}
 function toggle(value:CapabilityCategory){setSelected(current=>current.includes(value)?current.filter(x=>x!==value):[...current,value]);}
 return <section className="workspace-page"><p className="eyebrow">Gestão do projeto</p><h1>Necessidades de colaboração</h1><p className="workspace-name">{project.titulo}</p><p>Necessidades começam privadas. Torná-las visíveis não cria colaboração nem convite.</p>{message&&<p role="alert">{message}</p>}<form onSubmit={create} className="workspace-panel"><h2>{editing?'Editar necessidade':'Registrar necessidade'}</h2><div className="field"><label htmlFor="need-description">Descrição</label><textarea id="need-description" maxLength={1000} required value={description} onChange={e=>setDescription(e.target.value)}/></div><fieldset><legend>Capacidades procuradas</legend>{capabilityCategories.map(c=><label key={c} className="checkbox-field"><input type="checkbox" checked={selected.includes(c)} onChange={()=>toggle(c)}/> {labels[c]}</label>)}</fieldset><div className="field"><label htmlFor="need-conditions">Condições</label><textarea id="need-conditions" maxLength={1000} value={conditions} onChange={e=>setConditions(e.target.value)}/></div>{editing&&<div className="field"><label htmlFor="need-visibility">Visibilidade</label><select id="need-visibility" value={visibility} onChange={e=>setVisibility(e.target.value as 'privada'|'visivel')}><option value="privada">Privada</option><option value="visivel">Visível</option></select></div>}<button disabled={busy||selected.length===0}>{editing?'Salvar necessidade':'Salvar necessidade privada'}</button>{editing&&<button type="button" className="button-outline" onClick={cancelEdit}>Cancelar edição</button>}</form><section className="workspace-panel"><h2>Necessidades do projeto</h2>{needs.length?<ul>{needs.map((need,index)=><li key={String(need.id??index)}><article><p>{String(need.descricao)} · {String(need.estado)} · {String(need.visibilidade)}</p><p>Áreas: {Array.isArray(need.categorias)?need.categorias.map(c=>labels[c as CapabilityCategory]).join(', '):''}</p><button type="button" disabled={busy} onClick={()=>edit(need)}>Editar necessidade</button>{need.visibilidade==='privada'&&need.estado==='aberta'&&<button type="button" disabled={busy} onClick={()=>void makeVisible(need)}>Tornar visível</button>}{need.visibilidade==='visivel'&&need.estado==='aberta'&&<button type="button" className="button-outline" disabled={busy} onClick={()=>{setEditing(need);setDescription(String(need.descricao));setConditions(String(need.condicoes??''));setSelected(Array.isArray(need.categorias)?need.categorias as CapabilityCategory[]:[]);setVisibility('privada');void post({action:'update-need',id:need.id,expectedVersion:need.versao,description:need.descricao,categories:need.categorias,conditions:need.condicoes,visibility:'privada',state:'aberta'}).then(()=>window.location.reload()).catch(error=>setMessage(error instanceof Error?error.message:'Serviço indisponível.'));}}>Ocultar</button>}{need.estado==='aberta'&&<button type="button" className="button-outline" disabled={busy} onClick={()=>void close(need)}>Encerrar necessidade</button>}</article></li>)}</ul>:<p>Nenhuma necessidade cadastrada.</p>}</section><section className="workspace-panel"><h2>Interesses recebidos</h2>{interests.length?<ul>{interests.map((interest,index)=><li key={String(interest.id??index)}><p>{String(interest.nome_publico)} manifestou interesse · {String(interest.tipo)}</p><p>Necessidade: {String(interest.necessidade_descricao)}</p><p>A manifestação não cria colaboração. {interest.tipo==='pessoa_fisica'?'Use o convite existente para propor participação.':'Este fluxo de convite admite apenas pessoas físicas.'}</p></li>)}</ul>:<p>Ainda não há manifestações de interesse.</p>}</section></section>;
}
