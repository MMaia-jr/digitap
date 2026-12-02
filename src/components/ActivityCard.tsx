import Image from 'next/image';
import Link from 'next/link';
import {PresenceIdentity} from './PresenceIdentity';
import type {ProfileMedia} from '../lib/portfolio-media/model';
import {publicPublisher,type PublicActivity} from '../lib/activities/publication';
import {ActivityArtwork} from './ActivityArtwork';
import {CommunityIcon} from './CommunityIcons';
const date=new Intl.DateTimeFormat('pt-BR',{timeZone:'America/Sao_Paulo',day:'numeric',month:'short',year:'numeric'});
const time=new Intl.DateTimeFormat('pt-BR',{timeZone:'America/Sao_Paulo',hour:'2-digit',minute:'2-digit'});
// Presentation of the two existing documentary markers; the snapshot remains intact.
export function demonstrationMarker(description:string){return /^\[Demonstração fictícia(?: · (S\d{2}))?\]/.exec(description);}
export function ActivityCard({activity,demonstrationGroup=false,portrait,visual,portraitSubjectId}:{activity:PublicActivity;demonstrationGroup?:boolean;portrait?:ProfileMedia;portraitSubjectId?:string;visual?:{src:string;source:string;description:string}}){
 const snapshotPublisher=publicPublisher(activity);
 const publisher={...snapshotPublisher,id:portraitSubjectId??snapshotPublisher.id};
 const marker=demonstrationMarker(activity.descricao);
 const demonstration=Boolean(marker);
 return <article className="activity-card">
  <Link prefetch={false} href={'/atividade/'+activity.id} className="activity-card-cover" aria-label={'Ver atividade: '+activity.titulo}>{visual?<Image unoptimized src={visual.src} alt={visual.description} width={1200} height={800}/>:<ActivityArtwork title={activity.titulo}/>}</Link>
  <div className="activity-card-body">
   <div className="card-kicker"><span className="tiny-dot"/>{demonstration?(demonstrationGroup?null:<span className="demo-tag">Demonstração fictícia</span>):'Da nossa comunidade'}{activity.estado_programacao!=='programada'&&<span className="status-tag">{activity.estado_programacao}</span>}</div>
   <h3><Link prefetch={false} href={'/atividade/'+activity.id}>{activity.titulo}</Link></h3>
   <p className="card-date"><CommunityIcon name="calendar"/><time dateTime={activity.inicio_previsto}>{date.format(new Date(activity.inicio_previsto))}<span> · {time.format(new Date(activity.inicio_previsto))}</span></time></p>
   <p className="card-description">{marker?(marker[1]?marker[1]+' · ':'')+activity.descricao.slice(marker[0].length).trimStart():activity.descricao}</p>
   {visual&&<p className="activity-reference">Referência visual · <a href={visual.source} target="_blank" rel="noreferrer noopener">Abrir referência original ↗</a></p>}
   <div className="card-bottom"><Link prefetch={false} href={'/perfil/'+publisher.id} className="card-organizer"><PresenceIdentity subjectId={publisher.id} name={publisher.nome_publico} portrait={portrait}/><span>{publisher.nome_publico}</span></Link><Link prefetch={false} className="card-details" href={'/atividade/'+activity.id}>Ver Detalhes<CommunityIcon name="arrow"/></Link></div>
  </div>
 </article>;
}
