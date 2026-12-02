import Link from 'next/link';
import {publicPortraits} from '../../lib/portfolio-media/portraits.server';
import {publicPublisher} from '../../lib/activities/publication';
import {ActivityCard} from '../../components/ActivityCard';
import {CommunityIcon} from '../../components/CommunityIcons';
import styles from '../../components/PublicDiscovery.module.css';
import {publicActivities} from '../../lib/queries/public.server';
export const dynamic='force-dynamic';
export default async function PublicActivities(){
 let activities;try{activities=await publicActivities.list();}catch{activities=null;}
 const portraits=await publicPortraits((activities??[]).map(activity=>publicPublisher(activity).id)).catch(():Awaited<ReturnType<typeof publicPortraits>>=>({}));
 return <section className={styles.page}>
  <nav className={styles.back} aria-label="Caminho da página"><Link href="/">DigItap</Link><span aria-hidden="true">/</span><span>Atividades</span></nav>
  <div className={styles.heading}><p className="eyebrow">Experiências compartilhadas</p><h1>Atividades publicadas</h1><p className={styles.lead}>Conheça o que foi planejado e realizado. Abra uma atividade para consultar seu contexto, programação e relatos disponíveis.</p></div>
  {activities===null?<p role="status" className={styles.notice}>Consulta indisponível. Tente novamente mais tarde.</p>:activities.length?<ul className="activity-grid">{activities.map(activity=><li key={activity.id}><ActivityCard activity={activity} portrait={portraits[publicPublisher(activity).id]}/></li>)}</ul>:<div className="empty-state"><CommunityIcon name="calendar"/><p>Nenhuma atividade publicada disponível.</p><Link href="/#explorar">Conhecer outras possibilidades</Link></div>}
 </section>;
}
