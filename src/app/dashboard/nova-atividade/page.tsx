import {createActivityService} from '../../../lib/activities/service.server';
import {managedProfile} from '../../../lib/queries/projects.server';
import { redirect } from 'next/navigation';
import Link from 'next/link';
import { institutionalState } from '../../../lib/auth/dashboard.server';
import { ActivityForm } from '../../../components/ActivityForm';
export const dynamic='force-dynamic';
export default async function NewActivity({searchParams}: {searchParams?:Promise<{presenca?:string}>}){
 const selected=(await searchParams)?.presenca;
 if(selected){
  let profile;
  try{profile=await managedProfile(selected);await createActivityService({subjectId:profile.subject.id}).list();}
  catch{return <section className="card"><h1>Acesso indisponível</h1><p>Esta conta não possui autorização para preparar atividades nesta presença.</p><Link href="/meu-espaco/presencas">Escolher uma presença autorizada</Link></section>;}
  if(profile.subject.tipo==='pessoa_fisica')redirect('/dashboard/pessoa-fisica/nova');
  return <section className="card"><Link href={'/meu-espaco/presencas/'+profile.subject.id}>Voltar à presença</Link><h1>Nova atividade</h1><ActivityForm accountScope={profile.accountScope} publisher={{id:profile.subject.id,name:profile.subject.nome_publico}} projects={profile.projects} allowRetrospective={profile.subject.tipo==='organizacao'}/></section>;
 }

 const state=await institutionalState();if(state.kind==='login')redirect('/login');if(state.kind==='onboarding')redirect('/dashboard/organizacao');
 if(state.kind!=='ready')return <section className="card"><h1>Acesso indisponível</h1><p>Não foi possível habilitar o rascunho para esta conta.</p></section>;
 const {projects,subject,accountScope}=await managedProfile(state.organization.id);
 return <section className="card"><Link href="/dashboard">Voltar à organização</Link><h1>Nova atividade</h1><p>Complete os campos mínimos para salvar. O horário é de America/Sao_Paulo.</p><ActivityForm accountScope={accountScope} publisher={{id:subject.id,name:subject.nome_publico}} projects={projects} allowRetrospective={subject.tipo==='organizacao'}/></section>;
}
