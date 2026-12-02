import Image from 'next/image';
import {mediaPath,type ProfileMedia} from '../lib/portfolio-media/model';

export function MediaImage({subjectId,item,hero=false}:{subjectId:string;item:ProfileMedia;hero?:boolean}) {
  // Keep authorization on every request, including images viewed privately by a titular.
  return <Image unoptimized src={mediaPath(subjectId,item.id)} alt={item.descricao}
    width={item.tipo==='retrato'?640:1200} height={item.tipo==='capa'?400:640}
    loading={hero?'eager':'lazy'} className={'portfolio-image portfolio-image-'+item.tipo}/>;
}
export function PortfolioMedia({subjectId,items}:{subjectId:string;items:ProfileMedia[]}) {
  const gallery = items.filter(item=>item.tipo==='galeria'||item.tipo==='video');
  if (!gallery.length) return null;
  return <section aria-labelledby="portfolio-midia"><h2 id="portfolio-midia">Trabalhos em fotos e vídeos</h2>
    <div className="portfolio-media-gallery">{gallery.map(item=><figure key={item.id}>
      {item.tipo==='video' ? <video controls playsInline preload="none" aria-label="Vídeo de apresentação"
        aria-describedby={'media-'+item.id} src={mediaPath(subjectId,item.id)}/> : <MediaImage subjectId={subjectId} item={item}/>}
      <figcaption id={'media-'+item.id}>{item.descricao}</figcaption>
    </figure>)}</div>
  </section>;
}
