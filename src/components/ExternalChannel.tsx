import { CommunityIcon } from './CommunityIcons';
import { normalizePublicHttpUrl } from '../lib/public-links';

export function ExternalChannel({ url }: { url: string | null }) {
  const safeUrl = normalizePublicHttpUrl(url);
  if (!safeUrl) return null;
  const host = new URL(safeUrl).hostname;

  return <aside className="external-channel" aria-label="Canal externo informado">
    <p className="eyebrow"><CommunityIcon name="share"/>Canal externo</p>
    <a href={safeUrl} target="_blank" rel="noopener noreferrer" aria-label={`Abrir ${host} em nova aba`}>
      {host}<CommunityIcon name="arrow"/>
    </a>
    <p>Link informado pela organização. O DigItap não verifica a titularidade deste canal.</p>
  </aside>;
}
