'use client';
import { useEffect,useRef,useState,useSyncExternalStore,type FormEvent } from 'react';
import { browserClient } from '../lib/supabase/browser';
import { newPasswordError, newPasswordHelp } from '../lib/auth/password-policy';
import {authorRecordReturn,cooperationReturn,ideaReturn,discoveryReturn,commerceReturn} from '../lib/auth/author-record-return';
import {workspaceLoginReturn} from '../lib/auth/workspace-login-return';
const subscribeHydration=()=>()=>{};
type Mode='complete_pf'|'signup'|'signup_pf'|'signin'|'recover'|'confirm'|'reset'|'invite'|'organization'|'signout';
const config={
 complete_pf:{endpoint:'/api/auth/completar-pf',label:'Concluir cadastro'},
 signup:{endpoint:'/api/auth/cadastro',label:'Criar acesso'},signin:{endpoint:'/api/auth/login',label:'Entrar'},recover:{endpoint:'/api/auth/recuperar',label:'Enviar link de recuperação'},confirm:{endpoint:'/api/auth/confirmar',label:'Confirmar meu e-mail'},reset:{endpoint:'/api/auth/redefinir',label:'Atualizar senha'},organization:{endpoint:'/api/organizacoes',label:'Vincular organização'},signout:{endpoint:'/api/auth/sair',label:'Sair'},
 invite:{endpoint:'/api/auth/aceitar-convite',label:'Aceitar convite'},
 signup_pf:{endpoint:'/api/auth/cadastro-pf',label:'Criar acesso como pessoa física'},
};
const destinations=new Set(['/','/cadastro/pessoa-fisica/completar','/dashboard','/dashboard/organizacao','/dashboard/pessoa-fisica','/admin/atividades','/login','/login?status=senha-atualizada']);
export function AuthForm({mode,tokenHash,onNavigate,returnActivityId,returnCooperationId,returnIdeaId,returnIdeaVersion,returnTemplateId,returnNeedId,returnCommerce,returnPurchaseId,returnSubjectId,returnWorkspace}:{mode:Mode;tokenHash?:string;onNavigate?:(path:string)=>void;returnActivityId?:string;returnCooperationId?:string;returnIdeaId?:string;returnIdeaVersion?:string;returnTemplateId?:string;returnNeedId?:string;returnCommerce?:string;returnPurchaseId?:string;returnSubjectId?:string;returnWorkspace?:string}){
 const resume=mode==='signin'?(workspaceLoginReturn(returnWorkspace)??commerceReturn(returnCommerce,returnPurchaseId,returnSubjectId)??cooperationReturn(returnCooperationId)??authorRecordReturn(returnActivityId)??ideaReturn(returnIdeaId,returnIdeaVersion)??discoveryReturn(returnTemplateId,returnNeedId)):null;
 const ready=useSyncExternalStore(subscribeHydration,()=>true,()=>false);
 const [pending,setPending]=useState(false);const [feedback,setFeedback]=useState<{message:string;error:boolean;fields?:Record<string,string>}|null>(null);const summary=useRef<HTMLDivElement>(null);
 const inFlight=useRef(false);
 useEffect(()=>{if(feedback)summary.current?.focus();},[feedback]);
 useEffect(()=>{if(tokenHash)window.history.replaceState(null,'','/auth/confirm');},[tokenHash]);
 const email=['signup','signup_pf','signin','recover'].includes(mode);const password=['signup','signup_pf','signin','reset','invite'].includes(mode);
 const settingPassword = password && mode !== 'signin';
 async function submit(event:FormEvent<HTMLFormElement>){
   event.preventDefault();if(inFlight.current)return;const form=event.currentTarget;const data=new FormData(form);
   if (settingPassword) {
     const error = newPasswordError(data.get('password'));
     if (error) {
       const message = mode === 'invite' ? 'Ajuste a senha nesta tela. Esta tentativa não usou o convite.'
         : mode === 'reset' ? 'Ajuste a senha nesta tela. Esta tentativa não usou o link de recuperação.'
           : 'Confira os campos indicados.';
       setFeedback({message,error:true,fields:{password:error}});
       return;
     }
   }
   inFlight.current=true;const body:Record<string,unknown>={};
   if(email)body.email=data.get('email');if(password)body.password=data.get('password');if(mode==='organization'){body.nome_publico=data.get('nome_publico');const channel=data.get('canal_publico');if(typeof channel==='string'&&channel.trim())body.canal_publico=channel;}if(tokenHash)body.token_hash=tokenHash;
   if(mode==='complete_pf')body.nome_publico=data.get('nome_publico');
   setPending(true);setFeedback(null);
   try{
     const response=await fetch(config[mode].endpoint,{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
     const result=await response.json();setFeedback({message:result.message??'Não foi possível concluir.',error:!response.ok,fields:result.fields});
     if(response.ok&&destinations.has(result.next)){
       const destination=result.next==='/'&&resume?resume:result.next;
       if(onNavigate)onNavigate(destination);else window.location.assign(destination);
     }
   }catch{setFeedback({message:'Não foi possível conectar. Tente novamente.',error:true});}
   finally{const pass=form.querySelector<HTMLInputElement>('input[type=password]');if(pass)pass.value='';inFlight.current=false;setPending(false);}
 }
 async function google(){
   if(inFlight.current)return;inFlight.current=true;setPending(true);setFeedback(null);
   try{
     const callback=new URL('/auth/callback',window.location.origin);
     if(returnWorkspace&&workspaceLoginReturn(returnWorkspace))callback.searchParams.set('continuar',returnWorkspace);
     if(commerceReturn(returnCommerce,returnPurchaseId,returnSubjectId)){callback.searchParams.set('comercio',returnCommerce!);if(returnPurchaseId)callback.searchParams.set('pedido',returnPurchaseId);if(returnSubjectId)callback.searchParams.set('presenca',returnSubjectId);}
     if(returnCooperationId&&cooperationReturn(returnCooperationId))callback.searchParams.set('cooperacao',returnCooperationId);
     else if(resume&&returnActivityId)callback.searchParams.set('atividade',returnActivityId);
     else if(returnIdeaId&&ideaReturn(returnIdeaId,returnIdeaVersion)){
       callback.searchParams.set('ideia',returnIdeaId);
       if(returnIdeaVersion&&/^[1-9][0-9]{0,9}$/.test(returnIdeaVersion)&&Number(returnIdeaVersion)<=2147483647)callback.searchParams.set('versao',returnIdeaVersion);
     }
     if(resume===discoveryReturn(returnTemplateId,returnNeedId)){
       if(returnTemplateId&&discoveryReturn(returnTemplateId))callback.searchParams.set('modelo',returnTemplateId);
       else if(returnNeedId&&discoveryReturn(undefined,returnNeedId))callback.searchParams.set('necessidade',returnNeedId);
     }
     const {error}=await browserClient().auth.signInWithOAuth({provider:'google',options:{redirectTo:callback.href}});
     if(error)throw error;
   }catch{setFeedback({message:'Não foi possível continuar com Google. Tente novamente.',error:true});}
   finally{inFlight.current=false;setPending(false);}
 }
 const field=(name:string,label:string,type='text',required=true)=><div className="field" key={name}>
   <label htmlFor={name}>{label}</label>
   <input id={name} name={name} type={type} required={required} autoComplete={name==='email'?'email':name==='password'?(mode==='signin'?'current-password':'new-password'):name==='canal_publico'?'url':['signup_pf','complete_pf'].includes(mode)?'nickname':'organization'} minLength={name==='password'?12:name==='nome_publico'?2:undefined} maxLength={name==='password'?(settingPassword?undefined:128):name==='email'?254:name==='canal_publico'?2048:160} aria-invalid={feedback?.fields?.[name]?'true':undefined} aria-describedby={[name==='password'?'password-help':'',feedback?.fields?.[name]?`${name}-error`:''].filter(Boolean).join(' ')||undefined}/>
   {name==='password'&&<p id="password-help" className="hint">{settingPassword?newPasswordHelp:'Use de 12 a 128 caracteres.'}</p>}
   {feedback?.fields?.[name]&&<p id={`${name}-error`} className="error">{feedback.fields[name]}</p>}
 </div>;
 return <form method="post" action={config[mode].endpoint} onSubmit={submit} aria-label={config[mode].label} aria-busy={pending}>
   {process.env.NEXT_PUBLIC_GOOGLE_OAUTH_ENABLED==='true'&&['signup','signup_pf','signin'].includes(mode)&&<button type="button" disabled={pending||!ready} onClick={google}>Continuar com Google</button>}
   {feedback&&<div ref={summary} tabIndex={-1} role={feedback.error?'alert':'status'} className={feedback.error?'feedback error':'feedback'}>{feedback.message}</div>}
   {email&&field('email','E-mail','email')}{password&&field('password',['reset','invite'].includes(mode)?'Nova senha':'Senha','password')}{mode==='organization'&&<>{field('nome_publico','Nome público da organização')}{field('canal_publico','Canal público (opcional)','url',false)}</>}
   {mode==='complete_pf'&&<>{field('nome_publico','Nome público')}<p className="hint">Escolha como quer ser identificado. Não informe CPF ou documentos. O cadastro fica pendente de curadoria.</p></>}
   <button type="submit" disabled={pending||!ready}>{pending?'Aguarde…':config[mode].label}</button>
 </form>;
}
