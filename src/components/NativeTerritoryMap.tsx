'use client';
import {useEffect,useRef,useState,useSyncExternalStore} from 'react';
import type {Map as MapLibreMap,StyleSpecification} from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import {mapStyle,municipalBounds} from '../lib/territory/cartography';
import styles from './NativeTerritoryMap.module.css';
let protocolInstalled=false;
const subscribeGpu=()=>()=>{};
const gpuSnapshot=()=>typeof WebGL2RenderingContext!=='undefined';
const serverGpu=()=>true;
export function NativeTerritoryMap({onSelect}:{onSelect:()=>void}){
 const container=useRef<HTMLDivElement>(null),instance=useRef<MapLibreMap|null>(null),select=useRef(onSelect);
 const supportsGpu=useSyncExternalStore(subscribeGpu,gpuSnapshot,serverGpu);
 const [state,setState]=useState<'loading'|'ready'|'unavailable'>('loading'),[zoom,setZoom]=useState(''),[visible,setVisible]=useState(true);
 useEffect(()=>{select.current=onSelect;},[onSelect]);
 useEffect(()=>{
  let cancelled=false,failed=false;
  if(!supportsGpu)return;
  function unavailable(){
   if(cancelled||failed)return;
   failed=true;
   window.clearTimeout(preparationTimeout);
   setState('unavailable');instance.current?.remove();instance.current=null;
  }
  const preparationTimeout=window.setTimeout(unavailable,15000);
  async function initialize(){
   try{
    const [maplibre,{Protocol}]=await Promise.all([import('maplibre-gl'),import('pmtiles')]);
    if(cancelled||failed||!container.current)return;
    if(!protocolInstalled){const protocol=new Protocol();maplibre.addProtocol('pmtiles',protocol.tile);protocolInstalled=true;}
    maplibre.setWorkerUrl('/mapa-vendor/maplibre-gl-worker.mjs');
    const map=new maplibre.Map({container:container.current,style:mapStyle as unknown as StyleSpecification,bounds:municipalBounds,fitBoundsOptions:{padding:35},minZoom:7,maxZoom:16,attributionControl:false,cooperativeGestures:true,
     locale:{'NavigationControl.ZoomIn':'Ampliar mapa','NavigationControl.ZoomOut':'Reduzir mapa','NavigationControl.ResetBearing':'Restaurar norte'}});
    instance.current=map;
    map.addControl(new maplibre.NavigationControl({visualizePitch:false}),'top-right');
    map.addControl(new maplibre.AttributionControl({compact:false}),'bottom-left');
    map.on('error',unavailable);
    map.on('load',()=>{if(!cancelled&&!failed){window.clearTimeout(preparationTimeout);setState('ready');setZoom(map.getZoom().toFixed(1));}});
    map.on('zoomend',()=>{if(!cancelled)setZoom(map.getZoom().toFixed(1));});
    map.on('click','municipality-fill',()=>select.current());
    map.on('mouseenter','municipality-fill',()=>{map.getCanvas().style.cursor='pointer';});
    map.on('mouseleave','municipality-fill',()=>{map.getCanvas().style.cursor='';});
   }catch{unavailable();}
  }
  void initialize();
  return ()=>{cancelled=true;window.clearTimeout(preparationTimeout);instance.current?.remove();instance.current=null;};
 },[supportsGpu]);
 function toggle(){const next=!visible;setVisible(next);for(const layer of ['municipality-fill','municipality-border'])instance.current?.setLayoutProperty(layer,'visibility',next?'visible':'none');}
 return <div className={styles.shell}>
  <div ref={container} className={styles.map} aria-label="Mapa municipal de Itaperuna" role="region"/>
  {supportsGpu&&state==='loading'&&<p className={styles.message} role="status">Carregando a malha municipal…</p>}
  {(!supportsGpu||state==='unavailable')&&<div className={styles.message}><strong>Mapa gráfico indisponível neste navegador.</strong><p>A lista de lugares, as fontes e o acervo continuam disponíveis. O mapa requer WebGL2.</p></div>}
  {state==='ready'&&<div className={styles.tools}><button type="button" onClick={()=>instance.current?.fitBounds(municipalBounds,{padding:35,duration:400})}>Enquadrar Itaperuna</button><label><input type="checkbox" checked={visible} onChange={toggle}/>Limite municipal</label><span aria-label="Zoom atual">Zoom {zoom}</span></div>}
  <button type="button" className={styles.select} onClick={()=>select.current()}>Selecionar Itaperuna</button>
  <p className={styles.caption}>MapLibre · Fonte local IBGE 2023. Use os controles para ampliar; Ctrl + rolagem também aproxima.</p>
 </div>;
}
