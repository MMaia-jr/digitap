'use client';
import {useMemo,useState,useSyncExternalStore} from 'react';
import {CommunityIcon} from './CommunityIcons';
import {NativeTerritoryMap} from './NativeTerritoryMap';
import {spaces,entries,selectEntries,readSaved,type SpaceId} from '../lib/territory/exploration';
import districts from '../lib/territory/itaperuna-districts.json';
import styles from './TerritoryExplorer.module.css';
const storageKey='digitap.mapa01.readings.v1';
const municipality='ibge:municipio:3302205';
const storageEvent='digitap.mapa01.readings.changed';
function savedSnapshot(){try{return localStorage.getItem(storageKey);}catch{return null;}}
function subscribeSaved(listener:()=>void){window.addEventListener('storage',listener);window.addEventListener(storageEvent,listener);return ()=>{window.removeEventListener('storage',listener);window.removeEventListener(storageEvent,listener);};}
const serverSaved=()=>null;
export function TerritoryExplorer({workspaceHref,initialSpace='digitap',initialEntry='norte-digitap'}:{workspaceHref?:string;initialSpace?:SpaceId;initialEntry?:string}){
 const [space,setSpace]=useState<SpaceId>(initialSpace),[query,setQuery]=useState(''),[activeId,setActiveId]=useState(initialEntry);
 const savedRaw=useSyncExternalStore(subscribeSaved,savedSnapshot,serverSaved);
 const saved=useMemo(()=>readSaved(savedRaw),[savedRaw]);
 const [savedOnly,setSavedOnly]=useState(false),[place,setPlace]=useState(municipality),[territorial,setTerritorial]=useState(false),[notice,setNotice]=useState('');
 const selectedSpace=spaces.find(s=>s.id===space)!;
 const readings=selectEntries(space,query,savedOnly,saved).filter(e=>!territorial||e.placeId===place);
 const active=readings.find(e=>e.id===activeId)??readings[0]??null;
 const district=districts.find(d=>'ibge:distrito:'+d.id===place);
 function selectSpace(id:SpaceId){setSpace(id);setQuery('');setTerritorial(false);setActiveId(selectEntries(id,'')[0]?.id??'');updateLocation(id,selectEntries(id,'')[0]?.id);}
 function updateLocation(id:SpaceId,entry?:string){try{const url=new URL(location.href);url.searchParams.set('espaco',id);if(entry)url.searchParams.set('leitura',entry);else url.searchParams.delete('leitura');history.replaceState(null,'',url);}catch{/* In restricted browsers state still works. */}}
 function openReading(id:string){setActiveId(id);updateLocation(space,id);requestAnimationFrame(()=>{const heading=document.getElementById('reading-title');heading?.focus({preventScroll:true});document.getElementById('leitura')?.scrollIntoView({behavior:'smooth',block:'start'});});}
 function saveReading(){if(!active)return;const present=saved.includes(active.id);const next=present?saved.filter(id=>id!==active.id):[...saved,active.id];try{localStorage.setItem(storageKey,JSON.stringify({version:1,ids:next}));window.dispatchEvent(new Event(storageEvent));setNotice(present?'Leitura removida da coleção local.':'Leitura guardada neste navegador.');}catch{setNotice('O navegador não permitiu guardar. A leitura continua disponível.');}}
 return <div className={styles.explorer}>
  <div className={styles.topline}><span><i/> Laboratório local · MAPA-01</span><a href={workspaceHref??'/meu-espaco/territorio'}>{workspaceHref?'Abrir meu espaço':'Acesso ao espaço privado'} <CommunityIcon name="arrow"/></a></div>
  <section className={styles.hero} aria-labelledby="territory-title">
   <div><p className={styles.kicker}>ITAPERUNA, RIO DE JANEIRO</p><h1 id="territory-title">Um território de<br/>{' '}<em>possibilidades</em></h1><p>Conhecimentos que se encontram. Espaços que criam raízes.<br/>Explore fontes, descubra contextos e continue uma leitura.</p></div>
   <div className={styles.heroNote}><CommunityIcon name="leaf"/><strong>O conhecimento também<br/>existe sem coordenadas.</strong><p>Quatro espaços de referência. Uma base territorial real. Autoria e fontes sempre à vista.</p><div><span>{entries.length} leituras</span><span>{districts.length} distritos</span><span>Base local</span></div></div>
  </section>
  <nav className={styles.spaces} aria-label="Espaços de conhecimento">{spaces.map((s,index)=><button key={s.id} type="button" aria-pressed={space===s.id} className={styles.spaceButton+' '+(space===s.id?styles.spaceActive:'')} onClick={()=>selectSpace(s.id)}><span className={styles.spaceTop}><span aria-hidden="true" className={styles.spaceIcon} style={{color:s.color}}>{['M','MÃ','AP','D'][index]}</span><CommunityIcon name="arrow"/></span><strong>{s.name}</strong>{' '}<span>{s.subtitle}</span>{' '}<small>{selectEntries(s.id,'').length} leituras de referência</small></button>)}</nav>
  <section className={styles.spaceIntro} aria-labelledby="space-title"><div><p className={styles.kicker}>{selectedSpace.name} · COLEÇÃO DE REFERÊNCIA</p><h2 id="space-title">{selectedSpace.subtitle}</h2><p>{selectedSpace.purpose}</p></div><div className={styles.themes}>{selectedSpace.themes.map(t=><span key={t}>{t}</span>)}</div></section>
  <div className={styles.workbench}>
   <section className={styles.mapPanel} aria-labelledby="map-title"><div className={styles.panelHeading}><div><p className={styles.kicker}>CONTEXTO TERRITORIAL</p><h2 id="map-title">Itaperuna, por inteiro</h2></div><span className={styles.realBadge}>IBGE · 2023</span></div>
    <NativeTerritoryMap onSelect={()=>{setPlace(municipality);setTerritorial(true);}}/>
    <div className={styles.mapCaption}><span><i/> Limite municipal oficial</span><span>Escala de origem 1:250.000</span></div>
    <div className={styles.places}><label htmlFor="district-choice">Escolher um lugar</label><select id="district-choice" value={place} onChange={e=>{setPlace(e.target.value);setTerritorial(true);}}><option value={municipality}>Itaperuna · município</option>{districts.map(d=><option key={d.id} value={'ibge:distrito:'+d.id}>{d.name} · distrito</option>)}</select><p>{district?'Distrito de '+district.name+'. Esta base não inclui contorno distrital nem localização detalhada.':'Código IBGE 3302205 · SIRGAS 2000. Zoom não acrescenta precisão à fonte.'}</p>{district&&<button type="button" className={styles.textButton} onClick={()=>{setPlace(municipality);setTerritorial(true);}}>Consultar o contexto do município</button>}</div>
    <p className={styles.attribution}>Fonte: IBGE, Malha Municipal Digital 2023. Recorte de Itaperuna, sem simplificação. Licença compatível com CC BY 4.0. <a href="/mapa-fontes/cartografia-proveniencia.json" target="_blank" rel="noreferrer">Proveniência</a> · <a href="/mapa-fontes/itaperuna-2023.geojson" download>GeoJSON</a></p>
   </section>
   <section className={styles.readings} aria-labelledby="readings-title"><div className={styles.panelHeading}><div><p className={styles.kicker}>ACERVO EM CONTEXTO</p><h2 id="readings-title">O que podemos conhecer?</h2></div><span className={styles.count}>{readings.length}</span></div>
    <label className={styles.search}><span>Buscar nesta coleção</span><input type="search" placeholder="Assunto, fonte, palavra…" value={query} onChange={e=>setQuery(e.target.value)}/></label>
    <div className={styles.filters}><button type="button" aria-pressed={territorial} onClick={()=>setTerritorial(!territorial)}>Relacionadas ao lugar</button><button type="button" aria-pressed={savedOnly} onClick={()=>setSavedOnly(!savedOnly)}>Guardadas ({saved.length})</button></div>
    <ul className={styles.readingList}>{readings.map(e=><li key={e.id}><button type="button" className={active?.id===e.id?styles.readingActive:''} onClick={()=>openReading(e.id)}><span className={styles.entryKind}>{e.kind}{saved.includes(e.id)?' · Guardada':''}</span><strong>{e.title}</strong><span>{e.summary}</span><small>{e.placeId?<><CommunityIcon name="pin"/>Contexto municipal</>:'Conhecimento sem localização'}</small></button></li>)}</ul>
    {!readings.length&&<div className={styles.empty}><strong>Nenhuma leitura neste recorte.</strong><p>{district?'Não há conteúdo com vínculo específico a este distrito. O acervo municipal continua disponível.':'Experimente outro assunto ou explore a coleção completa.'}</p><button type="button" onClick={()=>{setTerritorial(false);setSavedOnly(false);setQuery('');}}>Explorar a coleção completa</button></div>}
   </section>
  </div>
  {active&&<section id="leitura" className={styles.reader} aria-labelledby="reading-title"><article><div className={styles.readerTop}><p className={styles.kicker}>{active.kind} · LEITURA EM CONTINUIDADE</p><span>{active.origin==='public_source'?'Referência pública':'Documento do projeto'}</span></div><h2 id="reading-title" tabIndex={-1}>{active.title}</h2><p className={styles.lead}>{active.summary}</p><span className={styles.qualification}>{active.qualification}</span>{active.body.map((p,i)=><p key={i}>{p}</p>)}<div className={styles.readerActions}><button type="button" onClick={saveReading}><CommunityIcon name="leaf"/>{saved.includes(active.id)?'Remover leitura guardada':'Guardar leitura'}</button><span>Marcador local, apenas neste navegador.</span></div><p role="status" className={styles.notice}>{notice}</p></article><aside aria-label="Fonte e proveniência"><CommunityIcon name="share"/><h3>A fonte faz parte<br/>do conhecimento.</h3><dl><dt>Fonte</dt><dd>{active.source.title}</dd><dt>Autoria</dt><dd>{active.source.author}</dd><dt>Versão</dt><dd>{active.source.version}</dd><dt>Licença / utilização</dt><dd>{active.source.license}</dd></dl><a href={active.source.url} target="_blank" rel="noreferrer" className={styles.sourceLink}>Ver fonte original <CommunityIcon name="arrow"/></a>{active.source.localUrl&&<a href={active.source.localUrl} target="_blank" rel="noreferrer">Consultar cópia local</a>}<div className={styles.limits}><strong>Como interpretar</strong><p>{active.limits}</p></div></aside></section>}
  <div className={styles.continuity}><div><CommunityIcon name="people"/><h2>Há mais espaço para continuar.</h2><p>Atividades, projetos, portfólio e memórias privadas seguem nos percursos existentes do DigItap.</p></div><a className="button button-outline" href={workspaceHref??'/meu-espaco/territorio'}>Ir para meu espaço <CommunityIcon name="arrow"/></a></div>
  <p className={styles.importNote}>Preparar referências para a Memória Viva: <a href={'/mapa-fontes/memoria-'+space+'.json'} download>baixar lote privado desta coleção</a>. Revise o arquivo e escolha uma presença autorizada na importação existente. Nada é enviado daqui.</p>
  <p className={styles.boundary}>Experimento local até 15/12/2026. Os quatro espaços são coleções de referência, sem perfis pessoais ou representação institucional presumidos. A camada IBGE não publica referências territoriais do DigItap; esse fluxo permanece bloqueado. Nenhum conteúdo privado foi carregado.</p>
 </div>;
}
