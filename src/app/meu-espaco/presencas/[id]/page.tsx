import {MemoryWorkspace} from '../../../../components/MemoryWorkspace';
import {createActivityService} from '../../../../lib/activities/service.server';
import {memory} from '../../../../lib/memory/service.server';
import {SubjectAuthorRecords} from '../../../../components/SubjectAuthorRecords.server';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { PublisherPresentation } from '../../../../components/PublisherPresentation';
import { managedProfile } from '../../../../lib/queries/projects.server';
import { uuid } from '../../../../lib/activities/publication';

type Props = { params: Promise<{id:string}>; searchParams: Promise<{salvo?:string;erro?:string}> };

export default async function ManagePresence({params, searchParams}:Props) {
  const {id} = await params;
  if (!uuid(id)) notFound();
  let profile;
  try { profile = await managedProfile(id); }
  catch (error) {
    if (error instanceof Error && error.message === 'Acesso indisponível.') notFound();
    throw error;
  }
  const entries=await memory.own(id);
  const drafts=await createActivityService({subjectId:profile.subject.id}).list().catch(()=>null);
  const {salvo, erro} = await searchParams;
  const notices:Record<string,string> = {canal:'Canal público atualizado.',bio:'Apresentação salva.',projeto:'Projeto criado.'};
  return <section className="workspace-page">
    <Link href="/meu-espaco/presencas">Minhas presenças</Link>
    <h1>{profile.subject.nome_publico}</h1>
    {salvo && Object.hasOwn(notices,salvo) && <p role="status">{notices[salvo]}</p>}
    {erro && <p role="alert">{erro === 'canal-invalido' ? 'Informe um endereço público HTTP ou HTTPS sem credenciais.' : 'Não foi possível salvar. Confira os campos e seu vínculo.'}</p>}
    <PublisherPresentation subject={profile.subject} projects={profile.projects} personal={profile.subject.tipo==='pessoa_fisica'} inPresence/>
    <section className="workspace-panel" aria-labelledby="presence-activities"><h2 id="presence-activities">Atividades desta presença</h2><p>Em nome de {profile.subject.nome_publico}. Os rascunhos continuam sujeitos à autorização da conta que os criou.</p>{drafts===null?<p>O acesso às atividades usa autorizações próprias. Seu acesso à apresentação e às memórias não concede automaticamente esse acesso.</p>:<><p><Link className="button button-outline" href={profile.subject.tipo==='pessoa_fisica'?'/dashboard/pessoa-fisica/nova':'/dashboard/nova-atividade?presenca='+profile.subject.id}>Preparar atividade nesta presença</Link></p>{drafts.length?<ul>{drafts.map(activity=><li key={activity.id}><Link href={'/dashboard/atividade/'+activity.id}>{activity.titulo}</Link> · {activity.estado_editorial}</li>)}</ul>:<p>Nenhuma atividade acessível a esta conta nesta presença.</p>}</>}</section>
    <MemoryWorkspace subjectId={id} entries={entries} projects={profile.projects}/>
    <SubjectAuthorRecords subjectId={profile.subject.id} privateView/>
    <section className="workspace-panel" aria-labelledby="presence-portfolio">
     <h2 id="presence-portfolio">Portfólio e território</h2>
     <p><Link href={'/perfil/'+profile.subject.id+'#perfil-compartilhar'}>Abrir portfólio para imprimir ou salvar em PDF</Link></p>
     <p><Link href="/#territorio-digital">Explorar o território de Itaperuna</Link></p>
    </section>
  </section>;
}
