# Home da candidata ligada à camada de intenção

Data: 2026-12-13, noite. Autor: TxAI. Autorização de Marcos: ligar
`entrySurface()` à home da candidata em branch derivada da PR #22,
testes primeiro, antes/depois, sem merge nem deploy.

## Antes

- PR #22, head `9b26f50`: home com três ações principais (Explorar,
  Continuar meu trabalho, Contribuir), `TerritoryAscii`, atividades e
  memória públicas reais; aprofundamentos em `#contribuir`/`#explorar`.
- PR #24, head `f540f6c`: `intent-surface.mjs` testado (8/8), ainda não
  ligado à UI; escrita Hylo bloqueada sem evidência da jornada.

## Depois (esta branch)

- `src/lib/intent/intent-surface.ts`: porte tipado da camada, mesmos
  estados de sessão da candidata (visitor/ready/unavailable).
- `src/components/EntryIntentSurface.tsx` + CSS com tokens da
  referência-mestra (PR #20), foco visível, grade responsiva e
  `prefers-reduced-motion`.
- `src/app/page.tsx`: renderiza `<EntryIntentSurface viewer={viewer.kind}/>`
  após o hero, antes de `#contribuir`. Os três caminhos principais e
  todas as seções existentes foram preservados; nenhuma funcionalidade
  removida, nenhum menu novo de estruturas internas.
- Seis ações resolvem para rotas reais: `/#explorar`, `/encontros`,
  `/meu-espaco/capacidades`, `/meu-espaco/ideia`, `/biblioteca-acoes`,
  `/meu-espaco`. Visitante: privadas → `/login` sem criar registro.
  Sessão indisponível: privadas caem para exploração pública com aviso,
  sem fingir acesso. Memória Viva/capacidades/Encontros/Biblioteca
  aparecem no aprofundamento da intenção, não como menus da entrada.

## Testes

- `tests/components/entry-intent-surface.test.tsx` (novo, escrito antes
  da ligação): visitante (pergunta, seis ações, destinos, descrições),
  sessão pronta (rotas reais), sessão indisponível (sem acesso fingido).
- Lógica original executada localmente: `node --test` 8/8 na PR #24.
- Suíte Vitest da candidata **não executada neste ambiente** (sem
  checkout executável autorizado aqui); CI da branch é a evidência
  pendente. Não declarar PASS sem ela.

## Limites e rollback

- Adaptação visual candidata: aceite visual é de Marcos, desktop+mobile.
- Hylo: nenhuma escrita ligada; bloqueio da PR #24 permanece.
- Memória Viva com dados vivos para TxAI: continua bloqueada.
- Rollback seletivo: remover o import/render de `EntryIntentSurface`
  em `page.tsx` (1 bloco) ou fechar esta PR; candidata intacta.
- Sem merge, deploy, publicação ou ampliação de permissões.

ENG proporcionais: 01 recuperação (PRs #22/#24/#20), 02 isolamento
(branch derivada), 03 evidência, 04 fechamento, 08 revisão convidada,
09 integridade (sem simulação como integração), 12 economia.
