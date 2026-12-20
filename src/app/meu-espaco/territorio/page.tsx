import Link from 'next/link';
import {notFound,redirect} from 'next/navigation';
import {getViewer} from '../../../components/Viewer.server';
import {editablePresences} from '../../../lib/queries/profiles.server';
import {ManagedPresenceWorkspace} from '../../../components/ManagedPresenceWorkspace.server';
import {PrivateTerritoryReference} from '../../../components/PrivateTerritoryReference';
import {uuid} from '../../../lib/activities/publication';
export const dynamic='force-dynamic';
const types:Record<string,string>={pessoa_fisica:'Pessoa',coletivo_informal:'Coletivo',organizacao:'Organização'};
export default async function PrivateTerritory({searchParams}:{searchParams?:Promise<Record<string,string|string[]|undefined>>}){
 const viewer=await getViewer();
 if(viewer.kind==='visitor')redirect('/login');
 if(viewer.kind==='unavailable')return <section className="card"><h1>Acesso indisponível</h1><p>Não foi possível verificar sua sessão. Nenhum acervo privado foi carregado.</p></section>;
 let presences:Awaited<ReturnType<typeof editablePresences>>;
 try{presences=await editablePresences();}catch{return <section className="card"><h1>Meus espaços</h1><p>Não foi possível consultar suas presenças. Nenhum acervo privado foi carregado.</p></section>;}
 if(!presences)redirect('/login');
 const selected=(await searchParams)?.presenca;
 if(selected!==undefined&&(typeof selected!=='string'||!uuid(selected)||!presences.some(p=>p.id===selected)))notFound();
 const workspace=typeof selected==='string'?await ManagedPresenceWorkspace({id:selected}):null;
 return <section className="workspace-page"><header><h1>Meus espaços</h1><p>Escolha em nome de quem deseja construir. Cada presença conserva seus próprios vínculos e autorizações.</p><Link href={viewer.dashboard}>Voltar ao meu espaço</Link></header>
 {presences.length?<nav aria-label="Escolher presença"><ul>{presences.map(p=><li key={p.id}><Link href={'/meu-espaco/territorio?presenca='+p.id} aria-current={selected===p.id?'page':undefined}>{p.name}</Link>{' · '}{types[p.type]??'Presença'}</li>)}</ul></nav>:<section className="workspace-panel"><h2>Você ainda não tem uma presença</h2><p>Conclua seu perfil ou siga a admissão existente. Uma conta não recebe autoridade sobre um coletivo ou organização automaticamente.</p><Link className="button" href="/meu-espaco">Escolher como participar</Link></section>}
 {typeof selected==='string'&&<><nav className="workspace-panel" aria-label="O que você quer construir?"><h2>Por onde começamos?</h2><ul><li><a href="#memory-workspace">Compartilhar algo</a><p>Registre conhecimento e fontes, ou importe um documento em privado.</p></li><li><a href="#meus-projetos">Criar uma iniciativa</a><p>Organize um projeto desta presença.</p></li><li><a href="#meus-projetos">Pedir ajuda</a><p>Escolha o projeto e organize suas necessidades.</p></li><li><Link href={'/meu-espaco/capacidades?presenca='+selected}>Oferecer ajuda</Link><p>Apresente capacidades e consulte oportunidades com autorização própria.</p></li><li><a href="#presence-activities">Acompanhar</a><p>Retome as atividades, seus planos e realizações.</p></li></ul><p><Link href="/meu-espaco/ideia">Organizar uma intenção</Link> · O preenchimento manual continua disponível quando a assistência estiver indisponível.</p></nav>{workspace}<PrivateTerritoryReference/></>}
 </section>;
}
