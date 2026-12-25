import Link from 'next/link';
import Image from 'next/image';
import {cache,type ReactNode} from 'react';
import {getViewer} from './Viewer.server';
import {AuthForm} from './AuthForm';
import {WorkspaceNavigation} from './WorkspaceNavigation';
import {privateCommunityDirectory} from '../lib/communities/private-community.server';
import {privateCommunityEnabled} from '../lib/communities/config.server';
import {discussionEnabled} from '../lib/discussions/service.server';
import type {CommunityEntry} from './CommunityWorkspace';

export const workspaceDirectory=cache(privateCommunityDirectory);

export async function AuthenticatedWorkspace({children}:{children:ReactNode}){
 const viewer=await getViewer();
 if(viewer.kind!=='ready')return children;
 const person=viewer.dashboard==='/dashboard/pessoa-fisica';
 const community=person&&privateCommunityEnabled();
 let entries:CommunityEntry[]=[];
 let unavailable=false;
 if(community){
  try{entries=await workspaceDirectory();}
  catch{unavailable=true;}
 }
 return <div className="dt-workspace" data-dt-workspace>
  <a className="skip" href="#dt-conteudo">Pular para o conteúdo do workspace</a>
  <div className="dt-workspace-bar">
   <Link className="dt-workspace-brand" href={community?'/dashboard/comunidade':viewer.dashboard} aria-label="DigItap Workspace">
    <Image className="dt-workspace-mark" src="/favicon.svg" width={34} height={34} unoptimized alt=""/>
    <span>DigItap <small>Workspace</small></span>
   </Link>
   <div className="dt-workspace-account">
    <Link className="dt-public-link" href="/">Área pública <span aria-hidden="true">↗</span></Link>
    <details>
     <summary><span className="dt-account-avatar" aria-hidden="true">{viewer.name.trim().slice(0,2).toUpperCase()||'D'}</span><span className="dt-account-name">{viewer.name}</span><span aria-hidden="true">⌄</span></summary>
     <div className="dt-account-menu">
      <Link href={viewer.dashboard}>Minha conta</Link>
      <Link href="/meu-espaco/presencas">Minhas presenças</Link>
      {viewer.betaOwner&&<Link href="/meu-espaco/beta/participantes">Acesso à Beta</Link>}
      <Link href="/meu-espaco/capacidades">Capacidades</Link>
      <Link href="/biblioteca-acoes">Biblioteca de Ações</Link>
      {viewer.editorial&&<Link href="/admin/atividades">Administração editorial</Link>}
      <AuthForm mode="signout"/>
     </div>
    </details>
   </div>
  </div>
  <div className="dt-workspace-grid">
   <WorkspaceNavigation entries={entries} community={community} unavailable={unavailable} discussions={discussionEnabled()} dashboard={viewer.dashboard}/>
   <div className="dt-workspace-content" id="dt-conteudo" tabIndex={-1}>{children}</div>
  </div>
 </div>;
}
