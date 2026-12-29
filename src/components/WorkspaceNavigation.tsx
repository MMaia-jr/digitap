'use client';

import Link from 'next/link';
import {usePathname} from 'next/navigation';
import {useRef} from 'react';
import type {CommunityEntry} from './CommunityWorkspace';
import {discussionQuery} from '../lib/discussions/location';
import {CommunityIcon} from './CommunityIcons';
import {GroupSymbol} from './GroupSymbol';

export function WorkspaceNavigation({entries,community,discussions,unavailable,dashboard}:{
 entries:CommunityEntry[];community:boolean;discussions:boolean;unavailable:boolean;dashboard:string;
}){
 const path=usePathname();
 const menu=useRef<HTMLDetailsElement>(null);
 const communities=new Map<string,{name:string;groups:CommunityEntry[]}>();
 for(const group of entries){
  if(!group.communityId||!group.communityName||!group.groupId)continue;
  const section=communities.get(group.communityId)??{name:group.communityName,groups:[]};
  section.groups.push(group);
  communities.set(group.communityId,section);
 }
 const activeGroup=entries.find(entry=>entry.groupId&&path?.startsWith('/dashboard/projetos/'+entry.projectId+'/'));
 function closeMenu(){
  if(menu.current?.open){
   menu.current.open=false;
   menu.current.querySelector('summary')?.focus();
  }
 }
 const navigation=(  <nav aria-label="Workspace" className="dt-workspace-nav-body">
   {community&&<Link className="dt-nav-entry dt-nav-home" href="/dashboard/comunidade" aria-current={path==='/dashboard/comunidade'?'page':undefined} onClick={closeMenu}>
    <CommunityIcon name="people"/> Comunidade
   </Link>}
   {unavailable&&<p role="status" className="dt-nav-state">Não foi possível carregar os grupos agora.</p>}
   {[...communities].map(([id,{name,groups}])=><section className="dt-nav-community" key={id} aria-label={name}>
    <h2>{name}</h2>
    <ul>{groups.map(group=>{
     const base='/dashboard/projetos/'+group.projectId;
     const href=discussions?base+'/conversa'+discussionQuery(group.groupId??undefined):base+'/comunidade';
     if(!group.groupId||(!discussions&&!group.canManage))return null;
     return <li key={group.groupId}>
      <Link className="dt-nav-entry dt-nav-group" href={href} aria-current={activeGroup?.groupId===group.groupId?'location':undefined} onClick={closeMenu}>
       <GroupSymbol groupId={group.groupId}/><span>{group.groupName}</span>
      </Link>
     </li>;
    })}</ul>
   </section>)}
   <section className="dt-nav-tools" aria-label="Ferramentas">
    <h2>Meu trabalho</h2>
    <Link className="dt-nav-entry" href={dashboard+'#meus-projetos'} onClick={closeMenu}><CommunityIcon name="calendar"/>Projetos e atividades</Link>
    <Link className="dt-nav-entry" href="/meu-espaco/memoria" aria-current={path?.startsWith('/meu-espaco/memoria')?'page':undefined} onClick={closeMenu}><CommunityIcon name="leaf"/>Memória Viva</Link>
    <Link className="dt-nav-entry" href="/meu-espaco" onClick={closeMenu}><CommunityIcon name="edit"/>Meu espaço</Link>
   </section>
  </nav>);
 return <aside className="dt-workspace-rail">
  <div className="dt-desktop-nav">{navigation}</div>
  <details ref={menu} className="dt-workspace-navigation">
  <summary>
   <span className="dt-mobile-menu-icon" aria-hidden="true">☰</span>
   <span>Grupos e atalhos</span>{activeGroup?.groupId&&<span className="dt-mobile-group"><GroupSymbol groupId={activeGroup.groupId}/>{activeGroup.groupName}</span>}
   <span aria-hidden="true" className="dt-mobile-chevron">⌄</span>
  </summary>
   {navigation}
  </details>
 </aside>;
}
