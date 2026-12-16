// Camada de intenção DigItap/TxAI ligada à home da candidata (PR #22).
// Portada de experiments/camada-visual-intencao/intent-surface.mjs (PR #24),
// sem escrita, sem simulação de cadastro e sem chamada a Hylo/Memória Viva.

export type ViewerKind = 'visitor' | 'ready' | 'unavailable';

export const VISUAL_TOKENS = {
  background: '#050B14', cyan: '#00E5FF', turquoise: '#00EFA3', blue: '#287CFF',
  violet: '#8738F2', magenta: '#FF2EA6', earthGold: '#C58B44', text: '#FFFFFF',
  density: { entry: 'territorial', work: 'quiet', detail: 'contextual' },
  motion: { respectReducedMotion: true, txaiStealsFocus: false },
} as const;

export const INTENTS = [
  { id: 'explorar', label: 'Explorar', prompt: 'Conheça possibilidades públicas, sem entrar.', requiresAuth: false, href: '/#explorar', depth: ['atividades públicas', 'Encontros', 'Biblioteca'] },
  { id: 'pedir-ajuda', label: 'Pedir ajuda', prompt: 'Publique uma necessidade para encontrar cooperação.', requiresAuth: true, href: '/encontros', depth: ['necessidade', 'capacidades compatíveis', 'interesse confirmado', 'compromisso'] },
  { id: 'oferecer', label: 'Oferecer', prompt: 'Apresente o que você sabe ou pode oferecer.', requiresAuth: true, href: '/meu-espaco/capacidades', depth: ['capacidade privada', 'escolha de visibilidade', 'necessidades compatíveis'] },
  { id: 'organizar-ideia', label: 'Organizar uma ideia', prompt: 'Prepare ou retome um rascunho, com ou sem IA.', requiresAuth: true, href: '/meu-espaco/ideia', depth: ['intenção', 'contexto recuperado', 'revisão', 'atividade'] },
  { id: 'aprender', label: 'Aprender com o território', prompt: 'Conhecimentos, memórias e roteiros de ação.', requiresAuth: false, href: '/biblioteca-acoes', depth: ['memória pública', 'fontes', 'roteiro de ação', 'lacuna honesta'] },
  { id: 'continuar', label: 'Continuar meu trabalho', prompt: 'Retome de onde parou, não do zero.', requiresAuth: true, href: '/meu-espaco', depth: ['estado visível', 'próximo passo', 'evidência', 'memória reutilizável'] },
] as const;

export type Intent = (typeof INTENTS)[number];
export type ResolvedIntent =
  | { ok: true; intent: Intent; href: string; gated: boolean; message?: string }
  | { ok: false; reason: 'session-unavailable'; intent: Intent; message: string; fallbackHref: string };

export function resolveIntent(id: string, viewer: ViewerKind = 'visitor'): ResolvedIntent | { ok: false; reason: 'unknown-intent'; id: string } {
  const intent = INTENTS.find((item) => item.id === id);
  if (!intent) return { ok: false, reason: 'unknown-intent', id };
  if (viewer === 'unavailable' && intent.requiresAuth) {
    return { ok: false, reason: 'session-unavailable', intent, message: 'Não foi possível verificar sua sessão. A exploração pública continua disponível.', fallbackHref: '/#explorar' };
  }
  if (intent.requiresAuth && viewer !== 'ready') {
    return { ok: true, intent, href: '/login', gated: true, message: 'Esta ação exige entrar. Abrir o caminho não cria nem publica nada.' };
  }
  return { ok: true, intent, href: intent.href, gated: false };
}

export function entrySurface(viewer: ViewerKind = 'visitor') {
  return {
    question: 'O que você quer realizar hoje?',
    signature: 'Do território para o mundo',
    tokens: VISUAL_TOKENS,
    actions: INTENTS.map((intent) => resolveIntent(intent.id, viewer) as ResolvedIntent),
    hiddenUntilRelevant: ['Memória Viva', 'capacidades', 'Encontros', 'Biblioteca de Ações', 'cooperação produtiva', 'inteligência contextual', 'autorização e evidências'],
  };
}
