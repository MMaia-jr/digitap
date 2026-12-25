import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { ActivityError } from '../../../../../lib/activities/domain';
import { privateCommunity } from '../../../../../lib/communities/private-community.server';
import { changePrivateCommunity } from './actions';
import { discussionEnabled } from '../../../../../lib/discussions/service.server';
import { discussionQuery } from '../../../../../lib/discussions/location';
import { collaborationRoles } from '../../../../../lib/queries/collaboration.server';

export const dynamic='force-dynamic';

export default async function ProjectCommunity({params,searchParams}:{
 params:Promise<{id:string}>; searchParams:Promise<{erro?:string}>;
}) {
 const {id}=await params;
 const {erro}=await searchParams;
 let data;
 try { data=await privateCommunity(id); }
 catch(error){
  if(error instanceof ActivityError&&error.status===401)redirect('/login');
  if(error instanceof ActivityError&&[403,404].includes(error.status))notFound();
  throw error;
 }
 const {project,group,members,existingCommunity,ownerName}=data;
 return <section className="dt-community-page dt-group-admin">
  <p className="dt-breadcrumb"><Link href="/dashboard/comunidade">{group?.comunidade??existingCommunity??'Comunidade'}</Link></p>
  <h1>{group?group.nome:'Criar grupo privado'}</h1>
  <div className="actions dt-admin-links">
   {group&&discussionEnabled()&&<Link className="button" href={`/dashboard/projetos/${id}/conversa`+discussionQuery(group.id)}>Abrir conversa</Link>}
   <Link href={`/dashboard/projetos/${id}/colaboradores`}>Convidar para o projeto</Link>
  </div>
  <section className="dt-community-section">
   <h2>{group?'Quem pode participar do grupo':project.titulo}</h2>
   {erro&&<p className="feedback error" role="alert">{erro}</p>}
   {group?<><p className="hint">Projeto {project.titulo}. Só quem está no grupo pode ler a conversa.</p>
    <div className="dt-member-owner"><strong>{ownerName}</strong><p>Titular · Administra o grupo</p></div>
    <p className="hint">Para adicionar alguém, a pessoa precisa ter acesso à Beta e ter aceitado o convite para o projeto. Depois, escolha Adicionar ao grupo ao lado do nome. A entrada de pessoas novas na Beta está fechada neste ambiente.</p>
    {members.length?<ul className="dt-member-list">{members.map(member=><li key={member.id}>
     <form action={changePrivateCommunity}>
      <input type="hidden" name="project" value={id}/>
      <input type="hidden" name="groupId" value={group.id}/>
      <input type="hidden" name="member" value={member.id}/>
      <div><strong>{member.nome_publico}</strong><p>{collaborationRoles[member.papel]} · {member.participa?'No grupo':'Fora do grupo'}</p></div>
      <button className={member.participa?'button-outline':undefined} name="action" value={member.participa?'remove':'add'}>{member.participa?'Remover do grupo':'Adicionar ao grupo'}</button>
     </form>
    </li>)}</ul>:<p className="dt-member-empty">Ainda não há outros colaboradores ativos neste projeto.</p>}
  </>:<form action={changePrivateCommunity}>
   <input type="hidden" name="project" value={id}/>
   {existingCommunity?<p>O grupo será criado nesta comunidade.</p>:<div className="field">
    <label htmlFor="community">Nome da comunidade</label>
    <input id="community" name="community" minLength={3} maxLength={120} required/></div>}
   <div className="field"><label htmlFor="group">Nome do grupo</label>
    <input id="group" name="group" minLength={3} maxLength={120} required/></div>
   <button name="action" value="create">Criar grupo privado</button>
  </form>}
  </section>
 </section>;
}
