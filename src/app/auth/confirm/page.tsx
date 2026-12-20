import Link from 'next/link';
import {redirect} from 'next/navigation';
import { AuthForm } from '../../../components/AuthForm';
export const dynamic='force-dynamic';
type ConfirmationParams=Record<string,string|string[]|undefined>;
export default async function Confirm({searchParams}:{searchParams:Promise<ConfirmationParams>}){
 const params=await searchParams,keys=Object.keys(params),{code,token_hash,type}=params;
 const invalid=()=> <section className="card"><h1>Link inválido</h1><p>O link está incompleto ou não é reconhecido. Solicite outro link.</p><Link href="/recuperar-acesso">Recuperar acesso</Link></section>;
 // Native PKCE returns a single-use code. Exchange and cookie handling remain
 // exclusively in the existing callback; this page never creates a session.
 if(keys.length===1&&keys[0]==='code'&&typeof code==='string'&&/^[a-zA-Z0-9_-]{20,512}$/.test(code))redirect('/auth/callback?'+new URLSearchParams({code}).toString());
 if(keys.length!==2||!keys.includes('token_hash')||!keys.includes('type')||typeof token_hash!=='string'||!/^[a-zA-Z0-9_-]{20,512}$/.test(token_hash)||typeof type!=='string'||!['signup','recovery'].includes(type))return invalid();
 return <section className="card"><h1>{type==='recovery'?'Escolha uma nova senha':'Confirme seu e-mail'}</h1><p>{type==='recovery'?'Use uma senha que você ainda não tenha usado nesta conta.':'Continue para confirmar que este e-mail é seu. Depois, você seguirá o fluxo de cadastro escolhido.'}</p><AuthForm mode={type==='recovery'?'reset':'confirm'} tokenHash={token_hash}/></section>;
}
