import Image from 'next/image';
import {mediaPath,type ProfileMedia} from '../lib/portfolio-media/model';
import styles from './PresenceIdentity.module.css';

/** Identity of a presence, never a photograph or evidence of its activity. */
export function PresenceIdentity({subjectId,name,portrait}:{subjectId:string;name:string;portrait?:ProfileMedia}) {
 return <span className={styles.identity}>
  {portrait?.tipo==='retrato'&&portrait.publica&&portrait.pronta
   ?<Image unoptimized src={mediaPath(subjectId,portrait.id)} alt={portrait.descricao} width={64} height={64}/>
   :<span aria-hidden="true">{Array.from(name.trim())[0]||'•'}</span>}
 </span>;
}
