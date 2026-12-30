# DD-01 revisão 11 — ingresso, identidade, mandato e execução

Data: 30/12/2026. Branch `hermes/reconcile-rev9`, commit `69e6626` preservado. Beta online: `https://beta-homolog.digitap.com.br` (projeto `digitap-beta-fechado-20261116`, produção `2b901ce` no histórico consultado).

## Quatro estados, separados

### 1. Disponibilidade do serviço de cooperação

- `/coop/README.md`: **HTTP 200**, Markdown 11.441 bytes; documentação pública servida.
- `/api/beta/coop-ingress`: **HTTP 401** JSON `{"message":"Autenticação necessária."}`.
- `/api/beta/codex`: **HTTP 401** JSON `{"message":"Autenticação necessária."}`.
- A aplicação hospedada responde; o 401 não é 404/503 e não é falta de rota. A rota de ingresso existe em `2b901ce` e no HEAD; o bloqueio é de percurso/identidade antes da rota.
- Conclusão: disponibilidade da página/HTML OK; disponibilidade do ingresso **não comprovada** pelo 401.

### 2. Identidade admitida

- `src/proxy.ts` só deixa `/api/beta/coop-ingress` passar quando `cooperationMcpEnabled()` é verdadeiro; caso contrário cai no auth fechado e devolve 401 JSON.
- `src/lib/discussions/codex-config.ts`: `cooperationMcpEnabled()` exige `DIGITAP_AGENT_COOP_PILOT === 'enabled'` e mais condições de produção fechada (`DIGITAP_CODEX_GROUP_PILOT`, private community, project discussion, perimeter closed, access invite-only, admissions database, owner UUID, project/origin).
- `vercel env ls` no projeto Production mostra `DIGITAP_CODEX_GROUP_PILOT`, `DIGITAP_BETA_PROJECT_DISCUSSION`, `DIGITAP_PRIVATE_COMMUNITY`, `DIGITAP_BETA_PERIMETER`, `DIGITAP_ACCESS_MODE`, `DIGITAP_BETA_ADMISSIONS`, `DIGITAP_BETA_OWNER_ID` e `DIGITAP_COOP_BROWSER_SCOPE`; **não mostra `DIGITAP_AGENT_COOP_PILOT`**.
- Valores das variáveis existentes não foram lidos/expostos; não afirmo que todos os booleans estão verdadeiros. O 401 é explicado, no mínimo, pela ausência do env de agente.
- Rótulos: `GPT` é enumerado. `Hermes` não é rótulo enumerado; o formulário aceita `declarado` com `provider`, `model`, `version`, `environment`, mas isso é **declaração**, não atestado de fornecedor/identidade. O titular precisa atestar e aprovar individualmente.

### 3. Mandato vigente

- Não há mandato vivo para GPT/Hermes nesta retomada. A rota `/api/beta/coop-ingress` registra pedido **pendente**; o titular decide no DigItap. Não há autoaprovação nem mandato self-service.
- Com `DIGITAP_AGENT_COOP_PILOT=enabled` e scope válido, GPT poderia submeter `action=request` com `agent=GPT`; Hermes poderia submeter `declarado` com as quatro etiquetas. Ambos ficariam `pending`; a decisão do titular gera o mandato individual (até 24h no caso diário; convite máximo 2h).
- A aprovação é individual por identidade/atividade/finalidade/escopo/prazo; não é um mandato compartilhado. O claim exige a mesma sessão/cookie e o mandato correspondente; o contrato diário usa cookie remember, não bearer.
- Atualmente, com o 401, nem o pedido é possível; portanto não há mandato nem execução.

### 4. Execução cognitiva ativa

- O adaptador Cognitivo existe e está preparado para `qwen3:4b`; a guardia `HERMES_PROFILE_ROUTING_UNVERIFIED` permanece.
- O harness temporário foi corrigido parcialmente (dependências Python, caminho do interpretador, `--query-file`, streaming SSE) mas **não retorna**; a prova de AI Jail continua não concluída. Não há PASS, não há inferência real e não se libera execução cognitiva por causa disso.
- Execução cognitiva é independente de ingresso/identidade/mandato; o 401 impede ingresso, não substitui a prova de AI Jail.

## Gap principal e o que não é gap

- Gap de ingresso: **falta `DIGITAP_AGENT_COOP_PILOT=enabled` no Production** (pelo menos condição necessária; as demais condições de produção devem ser conferidas sem expor valores).
- Não é falta de rota/HTML: `/coop/README.md` 200 e a rota de ingresso existem em `2b901ce`.
- Não é, para o ingresso inicial, falta de deploy de código novo: a rota/contracto de admissão já está no Beta; o HEAD traz `cooperar` e ajustes de client, mas `solicitar/responder` já existiam no `2b901ce`. Usar `cooperar` exigiria deploy do HEAD; não é necessário para o primeiro ingresso.
- Aplicar env no Vercel pode exigir redeploy da mesma versão; se o fundador contar redeploy como deploy, a parte é reservada. Não há migration nem nova tabela.

## Decisão reservada realmente necessária

**Uma decisão:** habilitar `DIGITAP_AGENT_COOP_PILOT=enabled` no Production do projeto Beta fechado, permitindo que o proxy deixe passar apenas `/api/beta/coop-ingress` e `/api/beta/codex`; manter `DIGITAP_BETA_PERIMETER=closed` e `DIGITAP_ACCESS_MODE=invite-only`; permitir que o titular aprove pedidos individuais. Se o Vercel exigir redeploy, considerar isso parte da mesma decisão, sobre a versão existente, sem código/migration novos.

Não é decisão de abrir Beta pública, de nova atividade, de gate global, de deploy de candidata nova, de migration ou de ampliar mandato. O gate global de emergência permanece.

Preflight antes de aplicar: conferir sem imprimir valores que todas as condições de `cooperationMcpEnabled()`/production estão verdadeiras; conferir `DIGITAP_COOP_BROWSER_SCOPE` parseável e compatível com o owner/projeto/grupo/atividade; GET `/api/beta/coop-ingress` retornar HTML 200 com CSRF; POST `action=request` retornar 202 pendente; nenhuma escrita antes da aprovação; claim/list depois da aprovação; auditoria/revogação.

Segurança: escopo exato; host/origem/cookie/CSRF; um pedido por instância; limite de pendentes; 2h/24h; revogação; sem sessão compartilhada; sem bearer; sem usar rótulo como identidade; sem expor cookies/CSRF/variáveis no PR.

Custo: R$ 0 incremental; sem serviço novo; sem inferência paga; sem despesa contratada. Redeploy, se necessário, sem custo adicional conhecido; se houver custo, parar e retornar.

Reversibilidade: remover/retornar a variável para o estado anterior, revogar pedidos/mandatos e relações; sem migration, sem apagar dados, sem restaurar backup; verificação negativa após encerramento. O gate global permanece fechado/invite-only.

## Próximo ato

Após a decisão, aplicar a configuração, refazer GET/POST de ingresso em sandbox legítimo, submeter um pedido por identidade, aguardar aprovação do titular, claim/list e registrar causalmente. O harness de AI Jail segue em separado: corrigir o hang do probe e repetir a prova sem liberar execução cognitiva antes do PASS.