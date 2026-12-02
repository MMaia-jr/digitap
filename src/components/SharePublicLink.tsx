'use client';
import {useState} from 'react';
import {CommunityIcon} from './CommunityIcons';

export function SharePublicLink({title,description}:{title:string;description:string}){
 const [copied,setCopied]=useState(false),[fallback,setFallback]=useState<string|null>(null);
 async function share(){
  const page=new URL(window.location.href);page.search='';page.hash='';const url=page.toString();
  try{
   if(typeof navigator.share==='function')await navigator.share({title,text:description,url});
   else if(navigator.clipboard?.writeText){await navigator.clipboard.writeText(url);setCopied(true);}
   else setFallback(url);
  }catch(error){
   if(error instanceof DOMException&&error.name==='AbortError')return;
   try{if(navigator.clipboard?.writeText){await navigator.clipboard.writeText(url);setCopied(true);return;}}catch{/* Expose the address below for manual copying. */}
   setFallback(url);
  }
 }
 return <div className="public-share">
  <button className="button button-outline" type="button" onClick={share}><CommunityIcon name="share"/>Compartilhar</button>
  {copied&&<span role="status">Link copiado. Compartilhe onde quiser.</span>}
  {fallback&&<label className="public-share-fallback"><span>Copie o endereço desta página</span><input aria-label="Endereço público" readOnly value={fallback} onFocus={event=>event.currentTarget.select()}/></label>}
 </div>;
}
