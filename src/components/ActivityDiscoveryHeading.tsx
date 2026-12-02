'use client';
import {useEffect,useRef,type ReactNode} from 'react';

// Share the existing measured-header offset with the homepage's native hash target.
function useDiscoveryTarget<T extends HTMLElement>(id:string){
 const target=useRef<T>(null);
 useEffect(()=>{
  const measure=()=>{
   const clearance=(document.querySelector('.app-header')?.getBoundingClientRect().height??document.querySelector('header')?.getBoundingClientRect().height??0)+24;
   const padding=parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop)||0;
   if(target.current)target.current.style.scrollMarginTop=Math.max(0,clearance-padding)+'px';
   return clearance;
  };
  measure();window.addEventListener('resize',measure);
  const header=document.querySelector('.app-header');
  const observer=typeof ResizeObserver==='undefined'?undefined:new ResizeObserver(measure);
  if(header)observer?.observe(header);
  const frame=window.location.hash==='#'+id?requestAnimationFrame(()=>{
   if(!target.current)return;
   const clearance=measure();window.scrollTo({top:window.scrollY+target.current.getBoundingClientRect().top-clearance});
  }):null;
  return ()=>{if(frame!==null)cancelAnimationFrame(frame);observer?.disconnect();window.removeEventListener('resize',measure);};
 },[id]);
 return target;
}
export function ActivityDiscoveryHeading(){
 const heading=useDiscoveryTarget<HTMLHeadingElement>('atividades-publicas');
 return <h2 id="atividades-publicas" ref={heading}>Encontre seu próximo encontro.</h2>;
}
export function HomeExploreAnchor({className,children}:{className:string;children:ReactNode}){
 const target=useDiscoveryTarget<HTMLDivElement>('explorar');
 return <div id="explorar" tabIndex={-1} className={className} ref={target}>{children}</div>;
}
