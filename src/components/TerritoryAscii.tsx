'use client';

import {useId,useState} from 'react';
import Image from 'next/image';
import scene from '../lib/territory/ascii-public-scene.json';
import styles from './TerritoryAscii.module.css';

const labels:Record<string,string>={cristo:'Cristo',ponte:'Ponte',igreja:'Igreja',praca:'Praça',rio:'Rio'};
// Group adjacent original cells; no new glyphs, inferred relationships or execution of source code.
const rows=scene.lines.map((line,y)=>{
 const runs:{text:string;color:string;region:string|null}[]=[];
 for(let x=0;x<scene.width;){
  const offset=y*scene.width+x,color=scene.colors[offset],region=scene.regionCells[offset];
  let end=x+1;
  while(end<scene.width&&scene.colors[y*scene.width+end]===color&&scene.regionCells[y*scene.width+end]===region)end++;
  runs.push({text:line.slice(x,end),color,region});x=end;
 }
 return runs;
});
const revision=`https://github.com/${scene.provenance.repository}/blob/${scene.provenance.commit}/`;

export function TerritoryAscii({variant='panel'}:{variant?:'panel'|'hero'}){
 const id=useId(),[selected,setSelected]=useState('cristo'),[expanded,setExpanded]=useState(false),[contextOpen,setContextOpen]=useState(false);
 const [view,setView]=useState<'macro'|'cristo'|'rio'>('macro');
 const record=scene.records.find(item=>item.id===selected)!;
 const asciiExpanded=variant!=='hero'&&expanded;
 const originalFigure=(<figure className={styles.figure}>
   <div className={styles.viewport} data-ascii-viewport data-expanded={asciiExpanded}>
    <div className={styles.scroller} tabIndex={asciiExpanded?0:undefined} role={asciiExpanded?'region':undefined} aria-label={asciiExpanded?'Paisagem ampliada, com rolagem horizontal':undefined}>
     <pre className={styles.art} data-territory-art aria-hidden="true">{rows.map((runs,y)=><span key={y}>{runs.map((run,x)=><span key={x} style={{color:run.color}} data-region={run.region??undefined} data-selected={run.region===selected}>{run.text}</span>)}{y<rows.length-1?'\n':''}</span>)}</pre>
    </div>
   </div>
   <figcaption className={styles.caption}>Paisagem artística: Morro do Castelo, ponte, igreja, praça e Rio Muriaé sob um horizonte cósmico. É uma interpretação; não é um mapa georreferenciado.</figcaption>
  </figure>);
 const context=(<section id={id+'-context'} className={styles.context} role="region" aria-label="Contexto do marco selecionado" aria-live="polite" aria-atomic="true">
   <p className={styles.eyebrow}>{labels[record.id]} / <span>{record.nature==='visao'?'Visão artística':'Fonte documental e interpretação'}</span>{'year' in record?` / ${record.year}`:''}</p>
   <h3>{record.title}</h3><p>{record.text}</p>
   <ul className={styles.sources}>{record.source_ids.map(sourceId=>{
    const source=scene.sources.find(item=>item.id===sourceId)!;
    return <li key={sourceId}>{source.url?<a href={source.url} target="_blank" rel="noopener noreferrer">{source.title} ↗</a>:<span>{source.title}</span>}</li>;
   })}</ul>
  </section>
 );
 return <section className={styles.panel+(variant==='hero'?' '+styles.hero:'')} aria-labelledby={id+'-title'}>
  <header className={styles.heading}>
   <div><p className={styles.eyebrow}>{variant==='hero'?'Itaperuna / origem e horizonte':'Patrimônio Vivo / experimento visual'}</p>
    <h2 className={variant==='hero'?styles.textEquivalent:undefined} id={id+'-title'}>Território, memória e possibilidades</h2>
    {variant!=='hero'&&<p>Conhecimentos encontram capacidades. Pessoas escolhem o que realizar juntas.</p>}
   </div><span className={styles.coordinate}>ITAPERUNA → HORIZONTE ABERTO</span>
  </header>
  {variant==='hero'?<>
   <div className={styles.conceptControls} role="group" aria-label="Do território aos temas">
    <button type="button" aria-pressed={view==='macro'} onClick={()=>{setView('macro');setExpanded(false);}}>Paisagem inteira</button>
    <button type="button" aria-pressed={view==='cristo'} onClick={()=>{setView('cristo');setExpanded(false);setSelected('cristo');setContextOpen(true);}}>Cristo — história e patrimônio</button>
    <button type="button" aria-pressed={view==='rio'} onClick={()=>{setView('rio');setExpanded(false);setSelected('rio');setContextOpen(true);}}>Rio Muriaé — águas e ambiente</button>
   </div>
   <figure className={styles.approvedFigure} data-approved-territory data-view={view}>
    <div className={styles.referenceViewport} data-ascii-viewport data-expanded={expanded}>
     <div className={styles.referenceScroller} tabIndex={expanded?0:undefined} role={expanded?'region':undefined} aria-label={expanded?'Paisagem ampliada, com rolagem horizontal':undefined}>
      <Image className={styles.approvedScene} src="/branding/digitap-approved-territory.png" width={662} height={314} unoptimized loading="eager" alt="Ilustração territorial aprovada: Matriz, Cristo, ponte, cidade e rio sob constelações e um céu ciano e magenta" />
     </div>
    </div>
    <figcaption className={styles.caption}>Ilustração da referência visual aprovada, criada com assistência de IA. Não é cartografia nem visualização de dados em tempo real.</figcaption>
   </figure>
   {view!=='macro'&&<section className={styles.conceptContext} role="region" aria-label="Aprofundamento conceitual" aria-live="polite">
    <h3>{view==='cristo'?'Cristo: identidade, história e patrimônio':'Rio Muriaé: águas, ambiente e vida'}</h3>
    <p>{view==='cristo'?'Temas para aprofundar: história do monumento, patrimônio, identidade e investimentos públicos na região.':'Temas para aprofundar: enchentes, biodiversidade, clima, bacia e dados ambientais.'}</p>
    <p>Este é um aprofundamento conceitual da ilustração. Dados e séries desses temas ainda não reunidos nesta demonstração. As referências já disponíveis estão em Contexto e fontes; elas não comprovam esses conjuntos de dados.</p>
   </section>}
   <details className={styles.originalMatrix} data-original-ascii>
    <summary>Explorar a matriz ASCII original</summary>
    <p>Experimento anterior preservado com seus caracteres e fontes. É uma obra diferente da ilustração aprovada acima.</p>
    {originalFigure}
   </details>
  </>:originalFigure}
  <div className={styles.controls}>
   <div role="group" aria-label="Explorar os marcos da paisagem" className={styles.landmarks}>
    {scene.records.map(item=><button type="button" key={item.id} aria-pressed={selected===item.id} aria-controls={id+'-context'} onClick={()=>{setSelected(item.id);setContextOpen(true);if(variant==='hero'){setView(item.id==='cristo'?'cristo':item.id==='rio'?'rio':'macro');setExpanded(false);}}}>{labels[item.id]}</button>)}
   </div>
   <button type="button" className={styles.zoom} aria-pressed={expanded} onClick={()=>setExpanded(value=>!value)}>Ampliar paisagem</button>
  </div>
  {variant==='hero'?<details className={styles.contextDisclosure} data-territory-context open={contextOpen} onToggle={event=>setContextOpen(event.currentTarget.open)}>
   <summary>Contexto e fontes · {labels[record.id]}</summary>{context}
  </details>:context}
  <details className={styles.provenance}>
   <summary>Origem, revisão e limites da obra</summary>
   {variant==='hero'&&<p>A ilustração principal é um recorte sem redesenho da <a href="https://github.com/MMaia-jr/digitap/blob/c942bca9ce2af9701f4bae0524845dee4c20de63/docs/branding-ascii-referencias/2026-12-11/referencia-mestra/referencias/03-prancha-mestra-aprovada-original.png" target="_blank" rel="noopener noreferrer">prancha visual aprovada ↗</a>. As fontes abaixo documentam a matriz ASCII original; não certificam a geometria da ilustração.</p>}
   <p>Não representa usuários, oportunidades ou memórias recuperadas. A seleção apenas revela contextos públicos da obra original, sem IA, envio ou gravação.</p>
   <p>A igreja usa um recorte de matriz fotorreferenciada. {scene.provenance.photoRights}</p>
   <p><a href={scene.provenance.photoSource} target="_blank" rel="noopener noreferrer">Referência fotográfica ↗</a> · <a href={revision+scene.provenance.path} target="_blank" rel="noopener noreferrer">Revisão original e matriz ASCII ↗</a> · <a href={revision+'experiments/digitap-site-ascii/content.json'} target="_blank" rel="noopener noreferrer">Contextos e fontes originais ↗</a></p>
   <dl><dt>Revisão Git</dt><dd>{scene.provenance.commit}</dd><dt>SHA-256 da matriz original</dt><dd>{scene.provenance.sourceSha256}</dd><dt>Recorte</dt><dd>{scene.provenance.transformation}</dd></dl>
  </details>
 </section>;
}
