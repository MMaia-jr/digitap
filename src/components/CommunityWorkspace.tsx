import { randomUUID } from 'node:crypto';
import Link from 'next/link';
import {CommunityIcon} from './CommunityIcons';
import {GroupSymbol} from './GroupSymbol';
import { discussionQuery } from '../lib/discussions/location';

export type CommunityEntry = {
 projectId:string;
 projectName:string;
 groupId:string|null;
 groupName:string|null;
 communityId:string|null;
 communityName:string|null;
 canManage:boolean;
};

type Community = {
 id:string;
 name:string;
 groups:Array<CommunityEntry & {groupId:string}>;
};

export function CommunityWorkspace({entries,discussions,createGroup,error}:{
 entries:CommunityEntry[];
 discussions:boolean;
 createGroup?:(data:FormData)=>Promise<void>;
 error?:string;
}) {
 const communities=new Map<string,Community>();
 const eligibleProjects=entries.filter(entry=>!entry.groupId&&entry.canManage);
 for(const entry of entries){
  if(!entry.groupId||!entry.communityId||!entry.communityName)continue;
  const {communityId,communityName,groupId}=entry;
  const community=communities.get(communityId)??{id:communityId,name:communityName,groups:[]};
  community.groups.push({...entry,groupId});
  communities.set(communityId,community);
 }
 return <section className="dt-community-page">
  <h1>Comunidade</h1>
  {error&&<p role="alert">{error}</p>}
  {[...communities.values()].map(community=><section className="dt-community-section" key={community.id} aria-labelledby={'community-'+community.id}>
   <div className="dt-community-title"><h2 id={'community-'+community.id}>{community.name}</h2><span className="dt-private-label"><CommunityIcon name="lock"/> Privada</span></div>
   <CommunityGroups groups={community.groups} discussions={discussions}/>
   {community.groups.some(group=>group.canManage)&&(<>
    {createGroup?<details className="dt-community-create" open={Boolean(error)}><summary><CommunityIcon name="plus"/> Criar grupo</summary><form action={createGroup}>
     <input type="hidden" name="community" value={community.id}/>
     <input type="hidden" name="request" value={randomUUID()}/>
     <fieldset>
      <legend className="dt-visually-hidden">Criar grupo privado em {community.name}</legend>
      <div className="field"><label htmlFor={'group-'+community.id}>Nome do grupo</label>
       <input id={'group-'+community.id} name="group" minLength={3} maxLength={120} required/>
      </div>
      <div className="field"><label htmlFor={'project-'+community.id}>Projeto do grupo</label>
       <select id={'project-'+community.id} name="project" defaultValue="new" required>
        <option value="new">Criar projeto para este grupo</option>
        {eligibleProjects.map(project=><option key={project.projectId} value={project.projectId}>{project.projectName}</option>)}
       </select>
      </div>
      <p>Você escolhe quem entra no grupo.</p>
      <button type="submit">Criar grupo privado</button>
     </fieldset>
    </form></details>:<p>Cada grupo tem seu próprio projeto. <Link href="/dashboard/pessoa-fisica#meus-projetos">Abra Meus projetos para adicionar outro</Link>.</p>}
   </>)}
  </section>)}
  {!communities.size&&<section className="dt-community-section">
   <h2>Criar o primeiro grupo</h2>
   {eligibleProjects.length?<ul>{eligibleProjects.map(project=><li key={project.projectId}>
    <Link href={'/dashboard/projetos/'+project.projectId+'/comunidade'}>Criar grupo privado para {project.projectName}</Link>
   </li>)}</ul>:<p>Nenhum grupo disponível. <Link href="/dashboard/pessoa-fisica#meus-projetos">Abra seus projetos para começar</Link>.</p>}
  </section>}
 </section>;
}

// SPDX attribution for this adaptation is in NOTICE.hylo.
// Hylo GroupsList/GroupCell maps the current user's groups to their primary
// links. Next routes and the existing DigItap permissions replace the Hylo store.
function CommunityGroups({groups,discussions}:{groups:Community['groups'];discussions:boolean}){
 return <ul className="dt-community-list">{groups.map(group=>{
  const project='/dashboard/projetos/'+group.projectId;
  const href=discussions?project+'/conversa'+discussionQuery(group.groupId):undefined;
  return <li key={group.groupId} id={'grupo-'+group.groupId}>
   <h3><span className="dt-thread-icon"><GroupSymbol groupId={group.groupId}/></span>{href?<Link href={href}>{group.groupName}</Link>:group.groupName}</h3>
   <p>{group.projectName}</p>
   {group.canManage&&<Link href={project+'/comunidade'}>Gerenciar grupo</Link>}
  </li>;
 })}</ul>;
}
