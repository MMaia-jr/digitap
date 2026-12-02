const MAX_PUBLIC_URL_LENGTH = 2048;

function privateIpv4(hostname: string) {
  const parts = hostname.split('.');
  if (parts.length !== 4 || parts.some(part => !/^\d{1,3}$/.test(part) || Number(part) > 255)) return false;
  const [a, b] = parts.map(Number);
  return a === 0 || a === 10 || a === 127 || a >= 224 || (a === 169 && b === 254) ||
    (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168) ||
    (a === 100 && b >= 64 && b <= 127);
}

export function normalizePublicHttpUrl(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const candidate = value.trim();
  if (!candidate || candidate.length > MAX_PUBLIC_URL_LENGTH) return null;
  try {
    const url = new URL(candidate);
    if (!['http:', 'https:'].includes(url.protocol) || !url.hostname || url.username || url.password) return null;
    const hostname = url.hostname.toLowerCase().replace(/\.$/, '');
    const ipv4 = /^\d{1,3}(?:\.\d{1,3}){3}$/.test(hostname);
    const reservedSuffix = /\.(?:example|invalid|test)$/;
    if (hostname.startsWith('[') || privateIpv4(hostname) || (!ipv4 && !hostname.includes('.')) || reservedSuffix.test(hostname) || hostname === 'localhost' ||
        hostname.endsWith('.localhost') || hostname.endsWith('.local') || hostname.endsWith('.internal')) return null;
    return url.href;
  } catch {
    return null;
  }
}
