// Camada de intenção DigItap/TxAI — candidata reutilizável, sem framework.
// Não executa escrita, não simula cadastro e não chama Hylo/Memória Viva.
// Resolve uma intenção humana para uma rota real da candidata DigItap (PR #22)
// ou declara o bloqueio quando a ação depende de evidência ainda ausente.

export const VISUAL_TOKENS = Object.freeze({
  background: '#050B14',
  cyan: '#00E5FF',
  turquoise: '#00EFA3',
  blue: '#287CFF',
  violet: '#8738F2',
  magenta: '#FF2EA6',
  earthGold: '#C58B44',
  text: '#FFFFFF',
  // Regra da referência-mestra (PR #20): identidade distribuída pelas
  // superfícies, não paisagem monumental repetida em tela de trabalho.
  density: Object.freeze({ entry: 'territorial', work: 'quiet', detail: 'contextual' }),
  motion: Object.freeze({ respectReducedMotion: true, txaiStealsFocus: false }),
});

export const INTENTS = Object.freeze([
  Object.freeze({
    id: 'explorar', label: 'Explorar', prompt: 'Conheça possibilidades públicas, sem entrar.',
    requiresAuth: false, state: 'real-route',
    digitap: Object.freeze({ href: '/#explorar', surface: 'Home por intenção', component: 'TerritoryAscii + ActivityCard' }),
    hylo: Object.freeze({ component: 'GroupExplorer / SpaceContent', postType: null }),
    depth: Object.freeze(['atividades públicas', 'Encontros', 'Biblioteca']),
  }),
  Object.freeze({
    id: 'pedir-ajuda', label: 'Pedir ajuda', prompt: 'Publique uma necessidade para encontrar cooperação.',
    requiresAuth: true, state: 'real-route',
    digitap: Object.freeze({ href: '/encontros', surface: 'Encontros', component: 'EncountersWorkspace (e4Service)' }),
    hylo: Object.freeze({ component: 'CreateMenu → PostEditor', postType: 'request', mutation: 'createPost' }),
    depth: Object.freeze(['necessidade', 'capacidades compatíveis', 'interesse confirmado', 'compromisso']),
  }),
  Object.freeze({
    id: 'oferecer', label: 'Oferecer', prompt: 'Apresente o que você sabe ou pode oferecer.',
    requiresAuth: true, state: 'real-route',
    digitap: Object.freeze({ href: '/meu-espaco/capacidades', surface: 'Meu Espaço', component: 'capacidades (registro começa privado)' }),
    hylo: Object.freeze({ component: 'CreateMenu → PostEditor', postType: 'offer', mutation: 'createPost' }),
    depth: Object.freeze(['capacidade privada', 'escolha de visibilidade', 'necessidades compatíveis']),
  }),
  Object.freeze({
    id: 'organizar-ideia', label: 'Organizar uma ideia', prompt: 'Prepare ou retome um rascunho, com ou sem IA.',
    requiresAuth: true, state: 'real-route',
    digitap: Object.freeze({ href: '/meu-espaco/ideia', surface: 'Meu Espaço', component: 'ideia/revisão (Memória Viva/Connect)' }),
    hylo: Object.freeze({ component: 'CreateMenu → PostEditor', postType: 'project', mutation: 'createPost' }),
    depth: Object.freeze(['intenção', 'contexto recuperado', 'revisão', 'atividade']),
  }),
  Object.freeze({
    id: 'aprender', label: 'Aprender com o território', prompt: 'Conhecimentos, memórias e roteiros de ação.',
    requiresAuth: false, state: 'real-route',
    digitap: Object.freeze({ href: '/biblioteca-acoes', surface: 'Biblioteca de Ações', component: 'ActionLibrary + MemoryCards (publicMemory)' }),
    hylo: Object.freeze({ component: 'SpaceContent / Search', postType: 'resource' }),
    depth: Object.freeze(['memória pública', 'fontes', 'roteiro de ação', 'lacuna honesta']),
  }),
  Object.freeze({
    id: 'continuar', label: 'Continuar meu trabalho', prompt: 'Retome de onde parou, não do zero.',
    requiresAuth: true, state: 'real-route',
    digitap: Object.freeze({ href: '/meu-espaco', surface: 'Meu Espaço', component: 'ParticipationTaps / dashboard por perfil' }),
    hylo: Object.freeze({ component: 'MySpaceCollection', postType: null }),
    depth: Object.freeze(['estado visível', 'próximo passo', 'evidência', 'memória reutilizável']),
  }),
]);

const byId = new Map(INTENTS.map((intent) => [intent.id, intent]));

/** viewer: 'visitor' | 'ready' | 'unavailable' (mesmos estados da candidata). */
export function resolveIntent(id, viewer = 'visitor') {
  const intent = byId.get(id);
  if (!intent) return Object.freeze({ ok: false, reason: 'unknown-intent', id });
  if (viewer === 'unavailable' && intent.requiresAuth) {
    return Object.freeze({
      ok: false, reason: 'session-unavailable', intent,
      message: 'Não foi possível verificar sua sessão. A exploração pública continua disponível.',
      fallbackHref: '/#explorar',
    });
  }
  if (intent.requiresAuth && viewer !== 'ready') {
    return Object.freeze({
      ok: true, intent, href: '/login', gated: true,
      message: 'Esta ação exige entrar. Abrir o caminho não cria nem publica nada.',
    });
  }
  return Object.freeze({ ok: true, intent, href: intent.digitap.href, gated: false });
}

/**
 * A escrita no Hylo só deixa de ser candidata quando houver evidência
 * recuperável da jornada. Sem isso, retorna bloqueio — nunca sucesso simulado.
 * evidence: { version, journeyPersisted, authorizationChecked, reloadRecovered }
 */
export function hyloWritePlan(id, evidence = {}) {
  const intent = byId.get(id);
  if (!intent) return Object.freeze({ ok: false, reason: 'unknown-intent', id });
  if (!intent.hylo.postType) return Object.freeze({ ok: false, reason: 'read-only-intent', intent });
  const missing = ['version', 'journeyPersisted', 'authorizationChecked', 'reloadRecovered']
    .filter((key) => !evidence[key]);
  if (missing.length) {
    return Object.freeze({
      ok: false, reason: 'hylo-journey-not-demonstrated', intent, missing,
      message: 'Adaptação candidata: falta evidência recuperável da jornada Hylo antes de ligar a escrita.',
    });
  }
  return Object.freeze({
    ok: true, intent, component: intent.hylo.component,
    mutation: intent.hylo.mutation, postType: intent.hylo.postType, version: evidence.version,
  });
}

export function entrySurface(viewer = 'visitor') {
  return Object.freeze({
    question: 'O que você quer realizar hoje?',
    signature: 'Do território para o mundo',
    tokens: VISUAL_TOKENS,
    actions: INTENTS.map((intent) => resolveIntent(intent.id, viewer)),
    // Complexidade por baixo, não em menus: cada capacidade aparece
    // no aprofundamento da intenção, com controle no momento pertinente.
    hiddenUntilRelevant: Object.freeze([
      'Memória Viva', 'capacidades', 'Encontros', 'Biblioteca de Ações',
      'cooperação produtiva', 'inteligência contextual', 'autorização e evidências',
    ]),
  });
}
