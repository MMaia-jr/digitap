import Link from 'next/link';
import type { IdeaOriginSnapshot } from '../lib/activities/service.server';
import { conversationReference } from '../lib/discussions/location';

export function ActivityIdeaOrigin({origin}:{origin:IdeaOriginSnapshot}){
 const conversation=conversationReference(origin.text);
 return <section className="workspace-panel" aria-labelledby="origem-privada-atividade">
  <h3 id="origem-privada-atividade">Ideia na origem da atividade</h3>
  <p>Fotografia privada da versão {origin.version}: {origin.title}. Texto declarado pela pessoa, sem verificação ou autorização automática.</p>
  <blockquote style={{whiteSpace:'pre-wrap',overflowWrap:'anywhere'}}>{origin.text}</blockquote>
  <p><Link prefetch={false} href={`/meu-espaco/ideia?ideia=${origin.ideaId}&versao=${origin.version}`}>Consultar ideia de origem</Link></p>
  {conversation&&<p><Link prefetch={false} href={conversation.href}>Voltar à mensagem citada</Link></p>}
  <p>O link consulta a versão atual autorizada da ideia, que pode ter sido revisada. A fotografia acima preserva o texto usado ao criar esta atividade.</p>
 </section>;
}
