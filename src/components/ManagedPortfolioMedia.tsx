import {listMedia,mediaEnabled} from '../lib/portfolio-media/service.server';
import {PortfolioMediaEditor} from './PortfolioMediaEditor';

export async function ManagedPortfolioMedia({subjectId,subjectType}:{subjectId:string;subjectType?:'pessoa_fisica'|'organizacao'|'coletivo_informal'}) {
  if (!mediaEnabled()) return null;
  const items=await listMedia(subjectId,true).catch(()=>null);
  if (!items) return <p role="status">Não foi possível consultar as mídias deste perfil agora.</p>;
  return <PortfolioMediaEditor subjectId={subjectId} subjectType={subjectType} items={items}/>;
}
