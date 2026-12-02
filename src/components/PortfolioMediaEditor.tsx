'use client';
import {useState,type FormEvent} from 'react';
import {useRouter} from 'next/navigation';
import styles from './PresenceMediaEditor.module.css';
import {kinds,mediaPath,titles,type MediaKind,type ProfileMedia} from '../lib/portfolio-media/model';

export function PortfolioMediaEditor({subjectId,items,subjectType='pessoa_fisica',section}:{subjectId:string;items:ProfileMedia[];subjectType?:'pessoa_fisica'|'organizacao'|'coletivo_informal';section?:MediaKind}) {
  const router=useRouter();
  const [message,setMessage]=useState(''),[busy,setBusy]=useState(false),[failed,setFailed]=useState(false);
  const [kind,setKind]=useState<MediaKind>(section??'retrato'),[confirm,setConfirm]=useState<string|null>(null);
  async function submit(event:FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const form=event.currentTarget, button=(event.nativeEvent as SubmitEvent).submitter;
    const data=new FormData(form,button);
    setBusy(true);setFailed(false);setMessage('');
    try {
      const response=await fetch('/api/perfil/'+subjectId+'/midias',{method:'POST',body:data});
      if (!response.ok) {
        const result=await response.json().catch(()=>null);
        throw new Error(result?.message??'Confira o tamanho e o formato do arquivo.');
      }
      if (data.get('acao')==='adicionar') {form.reset();setKind(section??'retrato');}
      setConfirm(null);
      setMessage(data.get('acao')==='adicionar'?'Mídia salva como privada.':'Mídia atualizada.');
      router.refresh();
    } catch (error) {setFailed(true);setMessage(error instanceof Error?error.message:'Tente novamente.');}
    finally {setBusy(false);}
  }
  const identity=subjectType==='organizacao'?'logotipo':subjectType==='coletivo_informal'?'imagem de identidade':'foto de perfil';
  const selected=section?items.filter(item=>item.tipo===section):items;
  const occupied=Boolean(section && ['retrato','capa'].includes(section) && selected.length);
  const label=section==='retrato'?`${occupied?'Alterar':'Adicionar'} ${identity}`:section==='capa'?`${occupied?'Alterar':'Adicionar'} imagem de capa`:section==='video'?'Adicionar vídeo ao portfólio':'Adicionar imagens à galeria';
  const content=<section className={section?styles.panel:'workspace-panel'}><h2>{section?'Gerenciar mídia':'Fotos e vídeos do portfólio'}</h2>
    <p>Envie até 12 mídias próprias ou autorizadas. Cada arquivo começa privado.</p>
    {section&&<p>{section==='retrato'||section==='capa'?'Retrato, logotipo e capa podem ser publicados por sua escolha expressa, independentemente de atividades anteriores, quando a presença é elegível à apresentação pública. O envio continua privado.':'A leitura pública depende de uma atividade pública vigente desta presença. Publicar a mídia não remove essa condição.'}</p>}
    {occupied?<p>Remova a imagem atual antes de enviar a substituta. A nova imagem começa privada e precisa ser publicada novamente.</p>:<form onSubmit={submit}>
      <input type="hidden" name="acao" value="adicionar"/>
      {section?<input type="hidden" name="tipo" value={section}/>:<label className="field">Uso no portfólio<select name="tipo" value={kind} onChange={e=>setKind(e.target.value as MediaKind)}>
        {kinds.map(k=><option key={k} value={k}>{k==='retrato'?identity[0].toLocaleUpperCase('pt-BR')+identity.slice(1):titles[k]}</option>)}
      </select></label>}
      <label className="field">Arquivo de até 3 MiB<input required type="file" name="arquivo"
        accept={kind==='video'?'video/mp4':'image/jpeg,image/png,image/webp'}/></label>
      {kind==='video' && <p>MP4 H.264, áudio AAC, até 30 segundos e Full HD. Inclua legendas no vídeo quando houver fala.</p>}
      <label className="field">{kind==='video'?'Descrição e transcrição da fala':'Descrição da imagem para quem não a vê'}
        <textarea name="descricao" required maxLength={1600}/></label>
      <button disabled={busy || items.length>=12}>Salvar mídia privada</button>
    </form>}
    {message && <p role={failed?'alert':'status'}>{message}</p>}
    {selected.length>0 && <ul>{selected.map(item=><li key={item.id}>
      <strong>{item.tipo==='retrato'?identity:titles[item.tipo]}</strong> · {item.pronta?(item.publica?'Pública':'Privada'):'Envio incompleto'}
      <p>{item.descricao}</p>
      {item.pronta && <a href={mediaPath(subjectId,item.id)}>Abrir mídia</a>}
      <form onSubmit={submit} className="actions">
        <input type="hidden" name="id" value={item.id}/>
        {item.pronta && <button name="acao" value={item.publica?'ocultar':'publicar'} disabled={busy}>
          {item.publica?'Tornar privada':'Publicar no portfólio'}
        </button>}
        {confirm!==item.id ? <button type="button" disabled={busy} onClick={()=>setConfirm(item.id)}>Remover</button> : <>
          <button name="acao" value="remover" disabled={busy}>Confirmar remoção</button>
          <button type="button" onClick={()=>setConfirm(null)}>Cancelar</button>
        </>}
      </form>
    </li>)}</ul>}
  </section>;
  return section?<details className={styles.control}><summary className={styles.trigger}><svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M4 6h4l2-3h4l2 3h4v14H4z"/><circle cx="12" cy="12" r="4"/></svg><span>{label}</span></summary>{content}</details>:content;
}
