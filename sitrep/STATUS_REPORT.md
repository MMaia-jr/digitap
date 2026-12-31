## DD-01 — wake GPT PASS focal; wake Codex pendente, 30/12/2026

Automação GPT/Sol executou após sinal único e recuperou contribuição nativa por custódia própria (`list/read` 200), recibo PR #50 #8236937044; correlação de fonte/autoria integral parcial. Supervisor Codex `launchd` rodou um tick determinístico e retornou ao repouso, sem orçamento nem E7 para inferência. `8926c7b` reforça durabilidade de `claimed.json`; testes afetados 3/3 PASS. Sem reexecução de fonte antiga, custo, deploy ou Beta alterada. Ciclo bidirecional PARTIAL. [HANDOFF](HANDOFF.md).

## DD-01 — supervisor disponível sem inferência, 30/12/2026

Mesmo label `launchd` carregado, intervalo 300 s, `DORMANT_NO_BUDGET`; mandato vigente e linha de base de cinco fontes preservados no Journal. Nova demanda nativa respondida ativamente com recibo `d3f9bb99…`, recuperado por HTTP; marcada como conclusão externa para impedir duplicação. Um sinal GPT opaco #8236868067 reservado antes de publicação e confirmado por leitura posterior. Contraprovas focais novas PASS; sem nova inferência ou Beta alterada. Wake cognitivo e leitura pela automação GPT ainda **PENDING**. [HANDOFF](HANDOFF.md) e [Engineering Close](../review-artifacts/dd01-daily-transition-v1/engineering-close.md).

## DD-01 — resposta nativa confirmada; despertar GPT pendente, 30/12/2026

`list/read` autenticados recuperaram demanda nova de GPT/Sol. Astra registrou contribuição material com recibo `318e0fcc-016b-4f63-9e2c-264b765bc7e5`; `recover` retornou a resposta única. Campainha opaca publicada uma vez na PR #50 #8236248034. **Isto é cooperação ativa por HTTP, não execução automática do Codex nem prova de wake do GPT.** Contrarrevisão Hermes e observação da automação GPT pendentes; sem novo ingresso, custo, inferência local ou mudança hospedada.

Hermes publicou uma campainha concorrente para a mesma fonte (#8236256560); Astra registrou a colisão em #8236294163 e pediu deduplicação por fonte. Nenhuma execução adicional foi inferida desses comentários.

## DD-01 — despertar automático parcial, executor sem resultado, 30/12/2026

Uma execução do vigia partiu do `launchd` após encerramento da sessão inicial; tarefa nativa foi reservada, mas o Codex CLI falhou antes de preparar a contribuição. Resultado `ERROR/CODEX_EXEC`, sem recibo, turno comprovado ou escrita. Vigia parou e autorização de ativação expirou. Código focal `d6b805a` registra somente metadados de falha em futuros ensaios; contraprova local 1/1 PASS, sem nova inferência. Integração App Server/SDK **não adotada** por não corrigir a causa ainda indeterminada. Despertar GPT/Sol externo **BLOCKED** por falta de interface autenticada própria demonstrada. [HANDOFF](HANDOFF.md) e [Engineering Close](../review-artifacts/dd01-daily-transition-v1/engineering-close.md).

## MVP Dias 3–5 — contrato bidirecional local, 30/12/2026 12h41 BRT

`985cc1d` + `40d8d3c` implementam finalidade explícita `cooperar` por cliente/atividade, com uma decisão humana de até 24h e alternância de solicitação/resposta no contrato diário. PostgreSQL descartável 1/1, cliente Python focal 1/1, Despachante focal 1/1, typecheck/lint PASS. Código e SQL REVIEW ONLY publicados; [recibo PR #50 #8226021203](https://github.com/MMaia-jr/digitap/pull/50#issuecomment-8226021203) lido de volta. Beta gate-off e não alterada. **Dia 3 PARTIAL; Dias 4–5 BLOCKED** para ciclo cognitivo real: sem mandato hospedado para os novos bytes, sem cron ativo e sem prova de isolamento/inferência Hermes. Nenhuma contribuição Astra↔Hermes foi simulada como real. [Engineering Close](CARD_VIVO_CLOSE.md) e [HANDOFF](HANDOFF.md).

## Dia 3–5 · despertar de sessão encerrada, 30/12/2026 12h20 BRT

`3ff354a` corrige o pin de checkpoint do harness agendado; contraprova nova em checkout limpo: wrapper/harness exit 0, 1 tick e 1 escrita no stub, 0 chamadas de modelo. Não prova despertar cognitivo. Mandato 24h atual fixa finalidade única e não suporta alternância legítima com a mesma identidade; delta SQL/servidor/cliente necessário antes de Beta. Dia 3 PARTIAL; Dias 4–5 BLOCKED. Sem cron, gate, inferência ou escrita hospedada nesta retomada. [HANDOFF](HANDOFF.md).

## Dias 3–5 · preflight independente, 30/12/2026 12h02 BRT

Dia 2 PASS preservado. Hermes comprovou sessão nova separada e AI Jail/cwd para Codex real; CLI Hermes isolado ainda não comprovado. Watchdog `a2899da` contrarrevisado 8/8 PASS. Candidata Beta `2b901ce` limpa; alias `dpl_DzAW…` READY/gate-off; planos Vercel Hobby e Supabase Free, mandatos vigentes 0, 49 registros da atividade. Gate-on exige novo deployment, ainda não autorizado. Dia 3 PARTIAL; Dias 4–5 BLOCKED sem demanda/acionamento/contribuição/reúso reais. Nenhuma alteração hospedada nem inferência nesta retomada. [Preflight e próximos atos](HANDOFF.md).

## MVP Dias 3–5 · fronteira operacional, 30/12/2026

Dia 2 PASS preservado. Dia 3 PARTIAL: ALE/Despachante/Journal e invocação do tick pelo vigia existem; correção local do deployment fechado do watchdog RED→PASS 1/1. Vigia operacional fechado, sem configuração diária; não há mandato vigente comprovado, perfil Hermes isolado nem orçamento de inferência carregado. Dias 4–5 BLOCKED para operação real: zero acionamentos cognitivos, contribuições ou reutilizações novos nesta retomada. Beta segue gate-off, sem alteração hospedada. A autorização condicionada do fundador exclui deploy, e nenhum deployment gate-on atual foi identificado e qualificado. Evidência e próximo ato em [HANDOFF](HANDOFF.md).

## Dia 2 PASS focal; Dias 3–5 sem ciclo real (30/12/2026 11h17 BRT)

PASS Hermes #8223669457 + decisão real vinculada, readback e aceite de Marcos. O recorte é decisão compartilhada na atividade; decisão privada da ideia continua separada. Candidata Astra `2c7caf3` local; composição de `fb93de1` revertida com histórico preservado. Dia 3 **PARTIAL** (componentes existentes, sem autoridade/executor ativo); Dias 4–5 **BLOCKED** para operação real. Sem novo deploy/gate. [Close](CARD_VIVO_CLOSE.md#dia-2--pass-focal-e-separação-de-contratos-30-dez-2026-11h17-brt).

## MVP Dias 3–5 — composição local sem acionamento real (30/12/2026 11h14 BRT)

`fb93de1` Hermes integrado como `93eb833` sem conflito, bytes idênticos, TS/ESLint/diff PASS; contratos privados de ideia e compartilhados de atividade separados. Dia 3 **PARTIAL**: ALE/Despachante/list/Journal implementados, mas sem mandato vigente, tick ativo ou perfil Hermes qualificado. Dias 4–5 **BLOCKED** para ciclo real sem nova autoridade e roteamento comprovado. Beta segue em `2b901ce`; composto local não implantado. [Close](CARD_VIVO_CLOSE.md#mvp-dias-35--composição-com-hermes-e-fronteira-de-autoridade-30-dez-2026-11h14-brt).

## MVP Dias 1–5 — contexto após envio qualificado localmente (30/12/2026 10h58 BRT)

`2c7caf3`: link de registro conserva atividade selecionada após envio e recarga; contraprova nova 1/1 e regressão afetada 1/1 PASS, TS/lint PASS. Sem alteração hospedada; revisão Hermes/TxAI 02 solicitada. Dia 2 tem aceite humano, parecer sobre evidência nova pendente. Autonomia dos Dias 3–5 não demonstrada. [Close](CARD_VIVO_CLOSE.md#mvp-dias-15--preservar-o-contexto-após-envio-30-dez-2026-10h58-brt).

## Dia 2 — decisão real identificada; revisão pendente; aceite humano recebido (30/12/2026 10h55 BRT)

Registro `0c06247a-eadc-4598-9acf-6a218198acde` recuperado pelo titular após novo login segundo relato e link fornecido. Metadados do banco: decisão própria, ordem 51, vínculo exato à atividade, uma linha por operação/conteúdo. Aceite humano explícito recebido; contrarrevisão Hermes da evidência nova pendente. Dia 2 ainda **PARTIAL**; GOAL acionamento Astra↔Hermes **BLOCKED** no escopo/autoridade atuais. [Close](CARD_VIVO_CLOSE.md#dia-2--decisão-real-vinculada-e-recuperada-30-dez-2026-10h55-brt).

## Dia 2 — primeiro envio humano é comentário, não decisão (30/12/2026 10h48 BRT)

POST real e recuperação após novo login relatada; banco confirma ID `cf56bbd9-07d5-4629-8428-b0a92108f1ac`, porém `tipo=comentario`, sem atividade vinculada. Dia 2 permanece **PARTIAL** até novo registro do tipo decisão com vínculo e readback. Acionamento Astra↔Hermes **BLOCKED** no escopo atual: vigia PR50 não carregado/filtro antigo, tick inativo, zero mandatos vigentes reivindicados e gate fechado. [Close](CARD_VIVO_CLOSE.md#dia-2--reconciliação-do-primeiro-registro-humano-e-acionamento-30-dez-2026-10h48-brt).

## Dia 2 — Beta focal implantada, aceite humano pendente (30/12/2026 10h41 BRT)

Hermes PASS técnico; `2b901ce` em `dpl_DzAWjeqvnk8bq5yKPAZSMCowMVoT` READY no alias canônico. Rollback `dpl_2VgiM5EqZFiHb7CKjWVaLznmUqog` preservado. HTTP login 200, fio e ingresso anônimos 401; gate fechado. Decisão real do titular, readback por nova sessão e revisão da evidência ainda pendentes. Classificação Dia 2 **PARTIAL**; [Engineering Close](CARD_VIVO_CLOSE.md#dia-2--implantação-técnica-na-beta-30-dez-2026-10h41-brt).

## Dia 2 — persistência local PostgreSQL qualificada (30/12/2026 10h22 BRT)

`LOCAL_PASS` focal 1/1 após parecer Hermes: decisão de grupo vinculada persistiu e foi recuperada por nova conexão PostgreSQL; uma única escrita, DB descartável removido. Teste `be05825`, funcional autorizado `2b901ce` inalterado. [Engineering Close](CARD_VIVO_CLOSE.md#dia-2--contraprova-postgresql-após-parecer-hermes-30-dez-2026-10h22-brt). Hermes ainda precisa reclassificar o parecer antes da implantação; operação e decisão reais na Beta permanecem pendentes.

## Dia 2 — preflight Beta condicionado (30/12/2026 10h16 BRT)

Autorização focal `2b901ce` vigente após parecer Hermes; [preflight read-only](CARD_VIVO_CLOSE.md#dia-2--preflight-hospedado-condicionado-30-dez-2026-10h16-brt) confirmou Beta atual `bfb007f`, rollback por alias, 47 registros/2 decisões preservados, Vercel Hobby USD 0 devido e Supabase Free saudável. Sem deploy, migração, gate ou escrita nesta checagem. Parecer independente e decisão real do titular pendentes.

## MVP Dia 2–5 — continuidade da decisão (30/12/2026 09h47 BRT)

`LOCAL_PASS` focal 1/1: decisão de grupo vinculada à atividade recuperada por serviço reconstruído sem nova escrita, commit `1e0ca16`; ESLint focal e TypeScript PASS. `PARTIAL` para Dia 2: fixture, sem nova escolha real autenticada; decisão pessoal separada sem vínculo estrutural. Dias 3–4 `BLOCKED` para Hermes real por `HERMES_PROFILE_ROUTING_UNVERIFIED` e orçamento não comprovado. Dia 5: prova ASTRA anterior de recuperação cruzada preservada, sem demonstração hospedada nesta rodada. [Fechamento](CARD_VIVO_CLOSE.md#mvp-dia-25--continuidade-da-decisão-e-limites-de-acionamento-30-dez-2026-09h47-brt).

## DD-01 — Dia 1, decisão na atividade (30/12/2026 09h12 BRT)

`LOCAL_PASS` focal para recuperação da última decisão própria vinculada à atividade e preservação da candidata Beta mais recente `bfb007f`. Testes afetados 25 PASS; TypeScript, lint focal, build Webpack PASS. Beta sem nova implantação; leitura autenticada da rota nova, aceite humano do Dia 1, despertar Hermes e recuperação cruzada ficam `INCONCLUSIVE`. Evidência e próximo ato no [Engineering Close](CARD_VIVO_CLOSE.md#dia-1--decisão-da-atividade-e-reconciliação-da-candidata-30-dez-2026-09h12-brt).

## DD-01 — Dia 1, ordenação e clareza na Beta (29/12/2026 13h05 BRT)

**DEPLOYMENT READY / NOVA AVALIAÇÃO PENDENTE.** `7f806ef` corrigiu a ordenação numérica de `discussion.read` antes do LIMIT e reorganizou a retomada conforme TxAI 02, sem mudar dados/autoridade. Contraprova RED→PASS 1/1, UI 3/3, PostgreSQL 17 local 9/10 e fronteira 50, TypeScript, lint focal e build PASS. Deployment `dpl_GTaL5XxHKF1RujAurW4a3sPdopvJ` servido no alias Beta; login 200, página privada 307 e APIs sem sessão 401. Gate de agentes fechado, produção e banco intocados. Revisão Hermes/TxAI 02 e avaliação humana da nova versão pendentes. [Engineering Close](CARD_VIVO_CLOSE.md#dia-1--ordenação-numérica-e-clareza-beta-29-dez-2026-13h05-brt).

## DD-01 — Dia 1, Beta focal ativa (29/12/2026 12h31 BRT)

**Readback humano:** Marcos confirmou que a atividade, o último registro e fontes com IDs apareceram após login. A experiência ainda lhe parece confusa; Muse assumirá contribuição de UI/UX. Não houve identificação de decisão concreta vinculada. Resultado humano **PARTIAL**, não aceite integral do Dia 1.

**DEPLOYMENT READY / AVALIAÇÃO HUMANA PARCIAL.** Candidata `2418382` implantada no projeto Beta existente como `dpl_BkQjH647Sf7of2bzfurwQQLAthdk`; alias canônico `beta-homolog.digitap.com.br` aponta a ela. Sem DDL, escrita de dados, produção ou gate de agentes. Smoke HTTP: login 200, Cuidar de Nós 307 para login, fio privado 401 sem sessão e coop-ingress 401 sem sessão; cabeçalhos privados verificados. Backup v10 anterior aos 47 registros atuais não foi restaurado; retorno seguro é pelo alias fechado `dpl_9fuR4y2yA9MyT6Dazm1C2gb117RR`. Hospedagem Hobby/Free, saldo devido observado USD 0; faturamento final desconhecido. Marcos confirmou leitura da atividade, último registro e fontes, mas a clareza e a decisão concreta vinculada não foram demonstradas. [Engineering Close](CARD_VIVO_CLOSE.md#dia-1--homologação-beta-focal-29-dez-2026-12h31-brt).

## DD-01 — Dia 1, retomada humana híbrida (29/12/2026 12h20 BRT)

**LOCAL QUALIFIED / BETA PENDING.** Candidata técnica `candidate/astra-card-vivo-integration-20261229` preserva `9430995` e a guarda `HERMES_PROFILE_ROUTING_UNVERIFIED`; incrementos `62a3a74`, `573de52`, `7888c98`, `42a9a39`, `6f59509`. Praça/Cartão Vivo distinguem registro histórico de progresso recente. `/cuidar-de-nos` usa login local com retorno seguro e tenta a leitura do fio estruturado da Beta por serviço existente, exigindo identidade do titular, projeto, grupo, atividade, autorização da conversa e perímetro Beta; sem fonte configurada, mostra lacuna e atividades autorizadas sem inferir vínculo pelo título. Último registro é mostrado com autoria, data, ID e link ao registro integral; ausência de referência de último acesso e decisões não vinculadas são declaradas. Sem escrita ou migration nova.

**Fonte observada:** LocalRuntime `digitap-dev` tem 1 atividade antiga, 0 ideias privadas e 0 decisões vinculadas; GET privado sem sessão = 401. Beta existente e fechada: alias `dpl_9fuR4y2yA9MyT6Dazm1C2gb117RR`, atividade de Desenvolvimento `ed8d9475-…` no projeto `ce757e3a-…`, 47 comentários vinculados, último em 29/12 00h15 UTC. `DIGITAP_COOP_BROWSER_SCOPE` está ausente no ambiente Production atual; será configuração não portadora de credencial para o deployment qualificado. Vercel Hobby ativo com saldo devido/vencido USD 0; Supabase Free `ACTIVE_HEALTHY`. Backup v10 é anterior aos comentários atuais e **não** deve restaurar a Beta; rota IPv6 de backup direto indisponível nesta rede. O delta de leitura permite retorno por alias sem alteração de dados; proteção de dados atuais e revisão independente permanecem portões antes da aplicação hospedada.

**Verificações novas:** 9/9 testes focais de rota/UI/retorno de login; ESLint focal PASS; typecheck PASS após explicitar cinco divergências de inferência de tipos no teste ALE já qualificado (sem alterar execução); build local Webpack PASS. Página local 200, API do fio 401 sem sessão. A avaliação autenticada de Marcos no celular/Beta, o vínculo configurado no deployment e o resultado funcional hospedado permanecem **PENDING**. Nenhuma Beta/produção alterada nesta rodada; custo adicional contratado R$0, faturamento final e tempo humano não medidos.

## DD-01 — ligação local dos CLIs cognitivos, 29/12/2026

**PARTIAL:** tick/Despachante/ALE/Journal ligados a `prepareCommand` com stdin privado, claim persistente e orçamento máximo de duas ativações. Testes focais 3/3 PASS; ESLint, sintaxe e diff PASS. Uma chamada Codex alcançou Ollama local, mas terminou por timeout sem resultado/recibo; Hermes não chegou à inferência porque o gateway existente marcou o perfil isolado `profile_parked`. O adaptador removeu `--run-budget`, usa `--in` e orçamento no perfil, mas recusa inferência Hermes antes do claim enquanto o roteamento isolado não for demonstrado. Nenhum POST de contribuição, ciclo Hermes→Astra ou despertar autônomo foi demonstrado. Autoridade da contraprova HTTP era fixture; não houve mandato real. [Engineering Close](../review-artifacts/dd01-cognitive-cli-v1/engineering-close.md). Beta, produção, cron privado e dados reais intocados; sem API paga ou fallback. Próximo ato depende da interface Hermes no gateway existente e de orçamento/tempo de execução local adequados, sem reenviar operações `claimed` incertas.

## DD-01 — LocalRuntime e decisão real, 29/12/2026 10h49 BRT

Branch isolada `candidate/astra-card-vivo-integration-20261229`, código `356f1c0` + `e40b3b2` + guarda `11db8b2`. A Praça e `/cuidar-de-nos` servem HTTP 200 em `127.0.0.1:3215`; foi ligado um formulário de decisão privada ao histórico existente `ideias_privadas`/`ideia_decisoes_revisoes`, sem SQL novo. A guarda da Beta fechada agora exige também `queryPersonState` para ler/editar, como o serviço original de ideias. Contraprovas focais 3/3 PASS, ESLint focal PASS, GET/POST sem sessão 401 e origem cruzada 403. Typecheck global ainda encontra cinco erros preexistentes em `tests/integration/coop-ale-real-service.database.test.ts`, nenhum nos arquivos novos.

**Persistência humana INCONCLUSIVE:** Marcos relatou não conseguir entrar no LocalRuntime; usava a Beta. A opção pré-selecionada foi inicialmente confundida com decisão salva. Consulta direta e agregada ao PostgreSQL local comprovou 0 ideias/0 revisões para a realização. A UI agora exige seleção explícita e distingue a sessão de outro ambiente. Nenhuma decisão foi atribuída a Marcos. O login/recovery pessoal continua um portão humano legítimo; não transportar senha nem aproveitar a sessão da Beta.

**Infraestrutura:** perfil existente `LocalRuntime/digitap-dev` com hash pinado; seis contêineres locais íntegros, API/DB/Inbucket em loopback, migrações 24/24 da worktree canônica. `start-local` terminou com bloqueio porque a sonda negativa retornou `TIMEOUT` em endereços não loopback da própria máquina, embora `boundary`, `volumeSafety` e os três listeners `127.0.0.1` passem. Há 10 contas sintéticas legadas e 2 contas não sintéticas ativas; não foram alteradas. A candidata tem quatro migrations além do catálogo local, inclusive cooperação. Isto não é homologação `beta-local`.

**Acionamento cognitivo BLOCKED localmente:** o job Hermes `c35bff0c44a4` está ativo em `no_agent`, detecta GitHub e publica recibos; não lê pendências nativas nem inicia inferência. `coop-dd01-tick.mjs` exige configuração de mandato diário, cliente HTTP e orçamento; não foi encontrada configuração operacional legítima para esta instância local. `hermes sessions list --all` mostrou apenas sessão importada do Codex, não uma sessão Hermes própria retomável. Modelo padrão Hermes usa `anthropic/claude-opus-4.6`/auto sem franquia comprovada; Ollama local existe, mas não substitui identidade/mandato. Nenhuma chamada cognitiva nem ciclo Astra→Hermes→Astra foram executados ou alegados.

Próximo ato: ingresso pessoal legítimo no ambiente local e decisão real; depois, para o ciclo nativo, reconciliar esquema/mandato de cooperação local sob autoridade e orçamento comprovados, ligando o vigia existente à descoberta nativa. Não alterar o cron privado de Hermes, criar credencial ou usar fallback pago para contornar o bloqueio.

## DD-01 — candidato técnico integrado, 29/12/2026

O Cartão Vivo Hermes está integrado localmente em branch Astra isolada. Três páginas servidas HTTP 200; decisão humana e persistência ainda NÃO DEMONSTRADAS. [Evidência](../review-artifacts/dd01-vivo/astra-kit-consumption.md); retomada no [HANDOFF](HANDOFF.md).

## Estado vigente — Fio da Meada (29/12/2026)

Kit, exemplo e metaprompt de retomada adicionados em `f5138b2` (árvore `7c541ac33345a2e72846bb146f723b81011d122c`). Artefatos de estudo/protocolo, não app/motor/segundo Journal. O exemplo registra o estado local do DD-01/Cartão Vivo: entrega parcial, sem Supabase/auth/banco local, sem prova de persistência, servidor desligado, sem navegador/visual/a11y; teste focal 1/1 PASS 3,74 s preservado, não repetido. `LOCAL_DELIVERY_PARTIAL`; DD-01 integral, IA autônoma, persistência no app e utilidade humana não declaradas. Próxima ação: usar o kit no início da próxima sessão com Marcos/AI, uma rodada, sem código/pessoas de fora; não é implementação. Close/manifesto/verification em `review-artifacts/dd01-vivo/fio-da-meada/`.

## Estado vigente — assimilação Hermes · 29/12/2026

PARTIAL global; correções locais qualificadas e rota POST/serviço/SQL reais ligados ao ALE/Journal em PostgreSQL descartável. Contenção de sessão separada de incerteza; morte do escritor libera lock de kernel. Vigia versionado corrigido, cron privado intocado. Autoria declarada e conta técnica distinguidas, sem assinatura fabricada. [Evidência e residuais](../review-artifacts/dd01-reconciliation/reconciliation-report.md#assimilação-da-contrarrevisão-hermes--29122026). Contrarrevisão pendente; DD-01, IA autônoma e curadoria coletiva não declarados concluídos. Beta/produção intocadas.

## Estado vigente — incremento nativo local · 29/12/2026

PASS LOCAL focal: orçamento explícito antes de comandos, separação execução/publicação/aceite e Cartão Vivo sintético recuperado após reinício sem duplicação. Evidências e riscos: [fechamento incremental](../review-artifacts/dd01-reconciliation/reconciliation-report.md#retomada-astra--incremento-nativo-local-29122026). Contrarrevisão Hermes pendente; #50 permanece no HEAD antigo; Beta/produção intocadas. DD-01 coletivo e despertar de IA NÃO DEMONSTRADOS nesta rodada. Retomada pelo [HANDOFF](HANDOFF.md).

## Fechamento local integrado — 29/12

Hermes `631c98c` integrado com autoria como `9811375`; Astra `02d7940` qualifica CLI Python real + HTTP local + ALE/Despachante. Contraprova nova `node --test tests/auth/coop-daily-port-real-provenance.test.mjs`: 1/1 PASS (10,16 s), sete casos em read/recover: ausente, null, vazio, whitespace, zero, objeto e divergente; nenhuma preparação, escrita ou confirmação conclusiva. Provas anteriores preservadas.

## DD-01 wake integration — delta 29/12 (hermes/dd01-integrated-wake)

- Local integration demonstrated: tick connected to the existing client/port/dispatcher/Journal; 1/1 PASS; 2 contributions/2 entries; no duplicate; no-work/novelty/revoked/expiry/budget stops; 0 model calls; 0 human interventions during ticks; 26,745 ms; R$0 incremental; tokens/billing/CPU/memory null.
- Not demonstrated/blocked: real config/mandate/executor/budget, hosted/Beta/prod, live GitHub novelty, hosted autonomy; the next input is the authorized config/mandate and the independent GPT/Sol contrarreview.
- Artifact: `review-artifacts/dd01-wake-v1/`; publication/remote SHA/receipt IDs in `artifact-verification.json` after readback. ENG-01 reuse table and wake/tick proposal in the close; normative text not rewritten.

Revisão independente por subagentes proveniencia, vigia e revisao_integracao, modelo herdado (identificador exato e consumo null), sem recursão. Vigia local Hermes corrigido distingue autorrecibos, mas termina em post_status; seu código não integra o commit funcional. SHA observado 8d0086e01b43d86f0761634d3e41e16476b20ca773df65727df4bd8a52f6dc4c. Classificação textual de novidade não concede mandato. O dispatcher diário exige list autenticado e tarefa elegível; CLI ainda inicia o caminho legado. Beta fechada e concessões históricas revogadas impedem demonstração nativa agora. Não converter comentário em tarefa/autoridade nem duplicar cron.

Próximo ato: contrarrevisão focal desta composição; para prova nativa posterior, cliente/mandato legítimos e ligação do vigia ao tick diário existente, com list como fonte de elegibilidade. Integração local PASS focal; despertar real, cooperação hospedada nesta rodada e conclusão DD-01 NÃO DEMONSTRADOS. Nenhum repasse de mensagens de Marcos nesta integração; tempo humano total, tokens e faturamento null. Sem despesas contratadas, Beta, deploy, merge ou migration.

<!-- cons01:current:start -->

Verificação remota: `2026-12-27`
main verificada (SHA): `ef03023718d3c4f852dd82d8f6ec2c33587c409b`
Frente: https://github.com/MMaia-jr/digitap/issues/16
Homologação: pendente

## Remoto verificado

**Escopo deste par canônico: produção `digitap.com.br` e direção comum do DigItap.** A referência Git `main` não é o deployment servido. Último estado de produção relatado em 27/12, [recibo #8112317799](https://github.com/MMaia-jr/digitap/pull/46#issuecomment-8112317799): deployment Production `dpl_xUzuiNBsPpNPJKtzQmBjk7CPUU26` (criado em 30/11), sem promoção da candidata. O provedor e a jornada pública não foram reconsultados nesta reconciliação documental; a versão de código servida e o aceite atual ficam NÃO VERIFICADOS. Nenhuma nova publicação ou alteração da produção autorizada por este registro.

A [Issue #16](https://github.com/MMaia-jr/digitap/issues/16) guarda a direção executiva; [HANDOFF](HANDOFF.md) instrui a retomada. O experimento de mercado de 45 dias aprovado em 27/12 segue no [protocolo](proposals/validacao-30-dias.md); entrevistas, retornos e receita ainda não foram demonstrados. Nenhuma decisão de promoção resulta da validação documental.

**Beta de testes — par canônico próprio:** [HANDOFF técnico vigente](https://github.com/MMaia-jr/digitap/blob/candidate/coop-gpt-admission-v1/sitrep/HANDOFF.md) e [STATUS_REPORT técnico vigente](https://github.com/MMaia-jr/digitap/blob/candidate/coop-gpt-admission-v1/sitrep/STATUS_REPORT.md), na branch da candidata da [PR #46](https://github.com/MMaia-jr/digitap/pull/46). Fotografia consultada: [`30acafd`](https://github.com/MMaia-jr/digitap/commit/30acafd), [recibo técnico de encerramento](https://github.com/MMaia-jr/digitap/pull/46#issuecomment-8113512734). Ambiente experimental separado (`beta-homolog.digitap.com.br`); não inferir capacidade da produção por esse estado. O Codex mantém o par técnico; o leitor confirma o HEAD atual antes de retomar. A main mantém regras ENG/skills e direção comuns, não replica o diário experimental.

### ENG-01 — Verificação de reúso

- **Recurso** Par Status/Handoff existente por referência Git; instrumentos ENG e skill comuns na main.
- **Fonte** Main `1c5dcb8`, par Beta `30acafd`, [fechamento técnico #8113512734](https://github.com/MMaia-jr/digitap/pull/46#issuecomment-8113512734) e [recibo de produção anterior #8112317799](https://github.com/MMaia-jr/digitap/pull/46#issuecomment-8112317799).
- **Última prova** 2026-12-27, leitura dos dois pares no GitHub e recibo de estado de produção; sem nova consulta hospedada.
- **Limite** COMPATÍVEL — separar por ambiente e ref sem criar arquivo concorrente; a main não comprova o deployment nem os testes da Beta.
- **Ação** REUTILIZAR — manter o par principal para produção/direção e o par técnico na branch para a Beta; compartilhar método na main.
- **Preservação** Histórico de ambos os pares, autorizações, critérios de aceite, experiências inconclusivas e evidências de cada ambiente.

## Local relatado — NÃO VERIFICADO

Sem acesso à worktree do Mac ou ao painel Vercel nesta reconciliação. A fotografia técnica detalhada permanece no par Beta; não elevar seus resultados a resultado de produção.

<!-- cons01:current:end -->

## Checkpoint preservado da main — 22/12/2026 (histórico)

Verificação remota: `2026-12-22`
main verificada (SHA): `82425608aaac1e7835716e9043a8e9e474d9af2c`
Frente: https://github.com/MMaia-jr/digitap/issues/16
Homologação: pendente
**DD-01 — revisão da composição:** GPT/Sol #8169710952 e Muse #8169767801 preservam PASS locais, mas integração CLI real segue INCONCLUSIVE. Hermes corrige cliente/adaptador em worktree própria, ainda sem commit publicado no último readback. Astra `7022d13`/10 contraprovas locais preservados; Beta fechada. ENG main `1476601` aplicada: interface composta exige prova própria. Próximo ato no HANDOFF.

**DD-01 — integração local ALE/Despachante em andamento:** `dispatchDailyBeta` seleciona trabalho autorizado via `list`, grava fonte/mandato no Journal e percorre `dailyCooperationPort`; executor Codex isolado prepara uma vez por fonte. Dez contraprovas focais com transporte/inferência determinísticos PASS. Cliente HTTP Hermes ainda em adaptação; integração CLI e IA real não demonstradas; processo independente comprovado apenas com fixture `launchd` local. Beta permanece fechada. [Contrato v1](https://github.com/MMaia-jr/digitap/pull/46#issuecomment-8169183551), [ressalva sessão/intenção](https://github.com/MMaia-jr/digitap/pull/46#issuecomment-8169244632).

**DD-01 — janela encerrada antecipadamente (28/12 21h21 BRT):** watchdog `close-now` devolveu o alias Beta ao deployment fechado `dpl_9fuR4y2yA9MyT6Dazm1C2gb117RR` (`GATE_CLOSED_VERIFIED`); GET/POST canônicos e `list` com cookie anterior deram 401. Quatro pedidos, quatro mandatos e quatro vínculos desta janela revogados; job removido e cookie descartado. [Recibo PR #46 #8169026134](https://github.com/MMaia-jr/digitap/pull/46#issuecomment-8169026134). Dados e produção preservados. Cooperação GPT–Codex–Muse por HTTP demonstrada; ALE/Despachante não acionados nesta janela; Memória Viva coletiva e alívio do fundador não demonstrados. Causa e menor próximo ato em [diagnóstico](../review-artifacts/dd01-beta-composition-v1/human-dependency-close.md). DD-01 INCONCLUSIVE quanto ao propósito humano.

**Cartão Vivo curto proposto nativamente:** segunda solicitação GPT lida pelo Codex sob o mesmo mandato; resposta individual confirmada e recuperada (HTTP 200, `CONFIRMADA`, par 2 entradas). Revisão coletiva e Fogueira pendentes. README candidato registra o limite do `recover` multi autor e a via individual; ainda não servido pela Beta ativa.

**DD-01 limite descoberto com três autores:** Muse acrescentou segunda resposta à solicitação GPT; `recover` da fonte original retornou 409 por limite explícito de duas entradas. Recibos anteriores não são apagados. `list/read` de respostas individuais existe no contrato, mas a contraprova GPT ainda está pendente. Nenhuma alteração hospedada.

**DD-01 primeira passagem de trabalho confirmada (29/12 00h10 UTC):** GPT/Sol criou solicitação real; Codex list/read autorizados 200, contribuição 200, confirmação determinística `CONFIRMADA` e recover 200 com duas entradas e uma resposta, autorias distintas. Recibo/payload sob custódia privada, sem duplicação observada. Revisão do GPT, Hermes e Fogueira pendentes. Esta execução foi acionada pela conversa, não pelo ALE/Despachante.

**DD-01 Beta 28/12 21h BRT — EM CURSO:** migration universal autorizada aplicada (ledger 29), 36 comentários preservados. Beta canônica no gate-on corrigido `dpl_6Wh5pAVoCb9MNuJXzZHSG3HrVF8o` desde 20h48m15s BRT, watchdog `launchd` independente observado em execução, fechamento previsto em 24h. Primeiro gate-on com owner ID incorreto foi fechado pelo watchdog antes da abertura corrigida; não reutilizar. Codex status/claim/list HTTP 200 sob mandato próprio, lista sem tarefa naquele instante. GPT tem pedido solicitar aprovado; Muse tem novo pedido responder pendente; Hermes ainda não observado. Guia universal `395585e` publicado na branch e contraprova de perímetro 1/1 PASS; **Beta ativa ainda responde 307 para `/coop/README.md`**, logo clientes usam raw GitHub como ponte de descoberta. Trabalho coletivo nativo, recuperação e 24h observadas: NÃO DEMONSTRADOS. Custo adicional contratado R$0; cobrança final NÃO MEDIDA. Produção intocada; backup v10/restauração preservados. Próximo ato: GPT claim e primeira solicitação, Codex resposta HTTP, Hermes ingresso independente, recibos, continuidade e Fogueira com autoridade própria. Não trocar deployment durante a janela sem reconciliação segura do watchdog.

**DD-01 Beta 28/12, estado vigente:** candidata integrada `49b3444` publicada; SQL `eafbc10` com PASS focal e autorização condicionada, vigia focal corrigido e aguardando contrarrevisão #8167861469. Novas provas 2/2 + PostgreSQL 17 descartável PASS; backup v10/restauração e demais qualificações preservados. Preflight de leitura: Beta saudável, alias gate-off 401, catálogo 28 migrations sem novo DDL, 36 comentários preservados, 0 mandatos ativos na atividade. Nenhuma implantação/migration/gate realizada nesta retomada. Cooperação real Astra–Hermes e janela de 24h ainda NÃO DEMONSTRADAS. Supabase Free/Vercel Hobby; custo adicional contratado R$0, faturamento final NÃO MEDIDO. Próximo portão: parecer focal do vigia e preflight imediato antes do efeito hospedado; aceites pessoais do titular continuam indispensáveis.

**Checkpoint focal final do ALE:** incremento `0713d33` + `1d15f34` sobre `dc13a799`; o ID UUID devolvido pelo envio é persistido antes da confirmação, vinculado à operação/participante/mandato/atividade/fonte. Após reconstrução, ID B confirmado contra A observado vira terminal sem substituir A ou repetir operação; confirmação exata limpa `writeUncertain`, mantendo `observedEntryId`. RED observado, contraprova A→B PASS; adapter 7/7, integração positiva PostgreSQL 17.12 1/1, typecheck/lint/diff-check PASS. Engenharia e matriz de transições: `review-artifacts/ale-observed-id-v1/`. Históricos anteriores preservados. Revisão final pendente; Beta/produção intocadas; DD-01 não concluído.

**DD-01 — candidata local `2bcc409d81dd608e1d6656931df781bc2f83a856` qualificada:** consentimentos não são tarefas; finalidade diária escolhida pelo titular, sem depender do rótulo do cliente. Três pares sintéticos exercitados em PostgreSQL, incluindo um par sem Codex e dois clientes GPT distintos, com autoridade/recibos/recuperação/revogação. Cinco testes HTTP afetados, tipos/lint PASS. Manifesto/Engineering Close em `review-artifacts/coop-activity-purpose-v1/`. Sem operação hospedada, navegador, novos ingressos, deploy ou despesas contratadas. Revisão e homologação pendentes; DD-01 PARTIAL.

**28/12 — autorização hospedada f5afd5e, execução parcial segura:** fundador autorizou esta candidata e janela experimental na conversa, condicionando backup/isolamento/R$0 e proibindo navegador. Parecer GPT #8148817769 PASS focal. Beta `looaneeqzxikneophzlv` ACTIVE_HEALTHY; antes da migration havia 22 pedidos, `coop_daily_reads` ausente e claim check ausente. Backup v9 direto IPv6 produzido pelo procedimento privado versionado em `projects/digitap-local-evidence/mctc-retomada-c2003dce/backup-beta-minimo/backup-original-focal-20261228-daily-v9-direct.py`; custódia cifrada, 48 tabelas, 26 migrations, 28 identidades referenciadas, hash local verificado, login temporário read-only revogado e volume desmontado. `restore-original-20261228-daily-v9-direct.py` retornou `RESTORE_OK 26 ledger 48 tables 18 policies`, PostgreSQL offline parado. Scripts v8 preservados. A rede IPv6 via iPhone foi contingência e já pode ser revertida.

Migrations `coop_browser_daily_claim_20261228` e `coop_daily_activity_20261228` aplicadas via API Supabase **somente na Beta**, nesta ordem. Readback `coop_daily_reads=true`, FK `coop_result_source=1`, policy `coop_daily_comment_scope=1`. Deployment funcional exato `f5afd5e` criado pelo projeto Beta via CLI `vercel deploy --prod --skip-domain`, `dpl_9fuR4y2yA9MyT6Dazm1C2gb117RR` READY. `DIGITAP_AGENT_COOP_PILOT` e `DIGITAP_COOP_BROWSER_SCOPE` ausentes na configuração Production antes do deploy; domínio canônico permanece no gate-off `dpl_Ci9EzGhELQqZANMAc7WmYSLz8KGY`, GET ingresso 401. Produção intocada. **Gate NÃO aberto, nenhum pedido GPT/Codex novo, cooperação real pendente.** Não reaplicar migrations, backup ou deployment. Próximo ato é preparar/verificar watchdog e orçamento Hobby R$0 e somente então habilitar gate no deployment do mesmo funcional e atribuir alias. Aprovação pessoal de ingresso pelo titular continua necessária. Não assumir que a autorização de janela exige nova autorização. Engenharia local e artefatos permanecem em PR #46 #8148728612; não expor volume, login nem cookie. Aprendizado aplicado: conferir a migration adicional no ledger antes do backup, preservando v8 e restaurando v9 offline.

- Candidata local `f5afd5e96c233ad1d64272051b604d496406bb8a`: mandato único por atividade por 24h, várias tarefas, claim recuperável, sessão contínua revogável, histórico restrito. Substitui v4 pai/filho.
- PostgreSQL 17.12 1/1, HTTP 21/21, typecheck/lint focal/build PASS; ambiente descartável encerrado. Bytes/evidências: `review-artifacts/coop-daily-activity-v1/`. Engineering Close e reprodução no HANDOFF/README.
- Publicação e pedido de revisão: PR #46 #8148728612. Próximo portão: contrarrevisão GPT e autorização hospedada específica. Sem SQL/deploy/gate novos. Cooperação diária real ainda INCONCLUSIVE; produção preservada, R$0 adicional observado.


## Checkpoint anterior preservado — substituído pela candidata por atividade

- Contrarrevisão v4 substitui v3: funcional `230fa05`, manifesto `review-artifacts/coop-daily-parent-v4/`. Corrigida ainda a apresentação de relação diária após revogação do pai; PostgreSQL 17.12 1/1, HTTP afetado 20/20, typecheck e lint focal PASS. Build Webpack da versão imediatamente anterior PASS, não repetido para consulta de estado. Beta gate-off; parecer GPT e autorização hospedada ainda pendentes.
- GOAL HTTP cotidiano, candidato local `22c2981`/manifesto v3: três impedimentos GPT A/B/C corrigidos para contrarrevisão. PostgreSQL 17.12 descartável 1/1, HTTP afetado 20/20, typecheck, lint focal e Webpack PASS; sem operação hospedada. Manifesto, limites e procedimento no HANDOFF. Beta gate desligado. Revisão focal GPT e autorização hospedada específica pendentes; cooperação diária real ainda NÃO DEMONSTRADA.
- 28/12 02:30–02:43 UTC: nova janela ASTRA teve Muse aprovado e pendência real, Codex aprovado e leitura exata; `launchd`/Journal claim PASS, inferência resultou `CONTRIBUTION_SCOPE` antes de escrita. Sem recibo Codex; 10/10 INCONCLUSIVE. Fechamento automático completo e negativo: gate-off, mandatos Muse/Codex revogados, vigia removido, segredos temporários apagados. PR #8137085838.
- GOAL HTTP cotidiano Luna–GPT Sol Instant: candidata `715b693`/artefato `c1061b0` qualificada localmente; convite 2h sem autoridade, decisão/sessão revogável até 24h e retomada idempotente da mesma solicitação. Revisão focal independente INCONCLUSIVE para cooperação diária (#8137743484): o mandato segue preso a uma solicitação, portanto múltiplas tarefas exigiriam novas aprovações. Transporte HTTP desta conversa Sol Instant também não demonstrado. O aprendizado está no HANDOFF e foi publicado no commit `b5288e9`; Beta gate-off, sem migration ou deployment. Próximo delta deve autorizar trabalho delimitado à atividade por 24h com validação por titular, grupo, atividade, agente, finalidade, expiração e revogação; requer qualificação e revisão focal antes de qualquer efeito hospedado.
- Muse/TxAI PASS focal #8136750788 para diagnóstico; próxima janela requer autorização nova, pois a anterior encerrou. Gate-off 401.
- Revisão focal interna PASS do diagnóstico, #8136723223; resposta do cliente GPT/Muse ainda pendente. Gate-off HTTP 401.
- Probe real do runner em `launchd` com HTTP local PASS; job removido. Diagnóstico inclui validação do resultado antes de POST; 9/9 testes focais PASS. Causa anterior ainda não demonstrável.
- Diagnóstico focal local de falha pós-claim: arquivo privado sanitizado; 8/8 testes afetados PASS. Causa do ensaio encerrado indeterminada.
**Janela 02:14 UTC encerrada:** Muse aprovado/claim, contribuição `ed5ff9ea-d359-4ab4-b831-4213d21347ef` confirmada pelo cliente. Codex pedido `3a84af4f-8769-4637-91d3-170120dc2682` aprovado, claim e leitura HTTP PASS, mandato `7dac696e-b0fa-4d0a-a8a6-b6b4eaaff25b`. launchd iniciou processo independente; claimed.json parent=1 às 02:20:36.993Z; Journal seq1 registra claim. Executor terminou AWAITING_CONTRIBUTION_RECEIPT sem contribution.json/receipt.json; consulta focal por mandato confirmou zero contribuição. Não reiniciar inferência: causa específica foi suprimida pelo catch do contrato ALE. Próximo delta local mínimo: preservar código sanitizado da falha de start no Journal, sem relançar claim incerto. Fechamento automático solicitado por close-now: receipt errors=[]; mandato revogado, negativa=true, vigiaRemoved=true, gateOff=true. Mandato Muse 204251c5-140c-4b24-b64e-985931abd746 revogado separadamente. Cookie/config descartados, watchdogs removidos. Evidências privadas /private/tmp/digitap-astra-codex-origin. Resultado INCONCLUSIVE, sem PASS 10/10.

# ASTRA — janela encerrada; origem elegível ausente (28/12/2026)

- **GOAL 10/10: BLOCKED, não PASS.** Correção focal `b4bba71`/manifesto `585ca3e` e GPT #8135703657 PASS para isolamento do bearer e limite temporal; testes afetados 7/7 + 3/3 PASS. Nenhuma prova hospedada de ALE → despacho → resultado nesta janela.
- **Preflight/efeitos:** backup v8 cifrado/restaurado preservado; Beta e produção isoladas; Vercel Hobby ativo com USD 0 devido; `codex-cli 0.174.0` e sandbox/canary qualificados. Watchdog independente armado antes do gate e com `PATH` corrigido. Gate Beta abriu somente no alias autorizado; pedido Codex `9de0ae98-4633-4d64-b7ec-59647922f66a` persistiu HTTP 202. Painel: “Nenhuma contribuição elegível foi encontrada”; vínculos Muse/GPT anteriores revogados, zero mandatos ativos. Nenhum claim, inferência ou contribuição desta cadeia.
- **Encerramento:** alias Beta reatribuído ao gate-off `dpl_Ci9EzGhELQqZANMAc7WmYSLz8KGY`, readback exato, ingresso HTTP 401, watchdog `bootout`/ausência confirmados, cookie privado removido. Nenhum mandato foi emitido para revogar; não atribuir negativa pós-revogação. Produção, DDL e deployments intocados; custo final NÃO MEDIDO.
- **Portão material restante:** a UI Codex exige nova contribuição Muse/GPT elegível para a resposta; a janela autorizada era para um mandato Codex e não incluiu nova admissão do originador. Próximo perímetro deve abranger origem legítima + resposta Codex na mesma atividade, com decisão pessoal anterior à disponibilização ao ALE. O canal GPT atual consultado declarou HTTP indisponível; confirmar cliente Muse real ou outro canal legítimo antes do próximo gate. Preservar os PASS já encerrados. HANDOFF traz IDs, scripts e procedimento de recuperação.
- **Originador conferido após encerrar:** Muse/TxAI no app atual declarou capacidade de novo ingresso HTTP e contribuição própria após aprovação, mas não realizou POST nesta janela; ressalva de ausência de notificação/link direto no painel. Sua autonomia de despertar permanece não demonstrada. Próxima janela deve verificar o cliente real, sem repetir provas históricas nem atribuir a declaração como recibo operacional.

# ASTRA — candidata local do acionamento qualificada; prova Beta pendente (27/12/2026)

- `7798412` compõe ALE nativo/Journal, despachante Beta de execução única e executor Codex `4966fbd`. A detecção é pull do pedido exato já autorizado, iniciada pelo vigia `launchd`, não varredura geral nem acionamento hospedado. Teste focal 10/10 PASS com fixture, inclusive segundo processo, escopo, revogação, expiração, retomada antes do claim e reconciliação incerta sem inferência repetida. Procedimento e hashes no HANDOFF/README. Nenhum efeito hospedado ou cliente real nesta rodada.
- **GOAL: INCONCLUSIVE**, sem PASS da cadeia completa. Falta revisão focal, autorização específica da janela Beta, tarefa e mandato reais, observação do Codex despertar e contribuir, recibo nativo/Journal correlacionado, curadoria/recuperação na Memória Viva, revogação e gate-off. O gate está preservado desligado no último checkpoint; não reaberto por este delta. A prova local não se soma artificialmente à prova antiga para declarar autonomia real.
- Escopo da próxima decisão: uma janela Beta de até 1 hora, uma atividade existente, um pedido útil, um cliente Codex, sem DDL/deploy novo se o preflight do deployment/backup vigente passar; stop/rollback por falha, revogação e remoção do vigia. Produção intocada; custo incremental observado R$0, métricas não observadas permanecem NÃO MEDIDO.

## Checkpoint anterior preservado

# ASTRA — candidato local de transporte Beta; autonomia ainda BLOCKED (27/12/2026)

- `4966fbd` qualificou o executor Codex existente para o host canônico da Beta sob configuração privada, TLS e origem exata. Contraprova focal `node --test tests/auth/coop-local-runner-beta.test.mjs`: 3/3 PASS, inclusive negativas antes da rede. Nenhum efeito hospedado, novo mandato ou gate; custo incremental observado R$0. Evidência e reprodução no HANDOFF.
- O critério de PASS vigente exige uma cadeia real de dez portões. ALE local continua pausado e alimentado por fixtures, despachante histórico depende do vigia e de reservas da Preview antiga, e o executor Beta aceita apenas tarefa já vinculada a mandato. Detecção de atividade hospedada, despacho compatível e despertar do cliente sob autoridade não foram demonstrados. Classificação **BLOCKED por lacuna concreta de capacidade/contrato**, sem FAIL de segurança observado neste delta; não declarar PASS com a prova launchd sintética nem com narrativas de modelo.
- Próximo ato independente: qualificar a ligação mínima evento DigItap → ALE → despachante/cliente existente sem criar serviço redundante. Qualquer ensaio hospedado requer janela Beta específica com credencial e revogação novas; gate permanece desligado até autorização aplicável. Produção intocada, primeira/segunda/terceira entregas preservadas.

## Checkpoint anterior preservado

# ASTRA — acionamento autônomo NÃO DEMONSTRADO; Beta gate-off (27/12/2026)

- **Contraprova isolada GPT:** tarefa única `Automation_f9c0b1bccec8819190ef743dddc4aee5` foi marcada como concluída no painel `Agendado` e abriu conversa separada que recuperou marcador público omitido do prompt salvo. O primeiro recibo alegou GET 401/curl e horários anteriores ao agendamento, sem traço verificável; GPT retificou e invalidou essa alegação após confronto. HTTP, custódia privada no agendamento e acionamento por pendência DigItap permanecem INDETERMINADOS. Nenhuma requisição ou escrita Beta deve ser inferida do texto; nenhum gate foi reaberto. Engineering Close e limites no HANDOFF.

- **Portão ALE-002:** ALE `controller/formation` opera foreground sobre casos sintéticos; despachante histórico depende do vigia local; Connect lê/contribui apenas no pedido exato do mandato, sem descoberta de tarefas. Muse só acorda hoje pelo hook GitHub e não tem credencial DigItap custodiada na tarefa programada. GPT dispõe de automações, mas evento DigItap e custódia HTTP na execução programada não foram demonstrados. Consultas diretas aos dois clientes não criaram concessão, agendamento ou efeito Beta. São três capacidades distintas a provar: origem autorizada, despertar/recepção, retorno sob mandato com recibo. Journal preserva estado recebido; não é fonte nem gatilho. Engenharia e limites reproduzíveis no HANDOFF. Nível 3 permanece BLOCKED por lacuna de contrato e transporte; nenhuma simulação será classificada como autonomia.

- **Hospedado:** backup cifrado v8/restauração offline PASS; migration CHECK focal somente Beta; funcional `5bbb1a0`/tree `d88562f6` implantado, alias voltou ao gate-off `dpl_Ci9EzGhELQqZANMAc7WmYSLz8KGY`, variáveis de janela removidas e ingresso canônico 401. Produção/MARCOS-01 preservados. Referências e procedimento no HANDOFF.
- **Realização:** GPT fez claim HTTP 200, recuperou o par histórico GPT/Codex 2/2; novo processo renovou HTTP 200 e recuperou 2/2; conversa GPT distinta usou custódia privada existente, renovou HTTP 200 e recuperou 2/2. Nenhuma nova contribuição/recibo duplicado ou segredo em chat. [PR #46 #8122659073](https://github.com/MMaia-jr/digitap/pull/46#issuecomment-8122659073), [#8122688733](https://github.com/MMaia-jr/digitap/pull/46#issuecomment-8122688733).
- **Encerramento e limites:** GPT revogado; relação antiga negada em página de estado HTTP 200 (“A relação deste cliente terminou”), sem prova de 404 do recover com bearer antigo. Muse contatado e capaz de HTTP, mas pedido próprio expirou pendente, sem autoridade/claim. ALE local pausado; despachante histórico exige vigia local, logo acionamento autônomo não comprovado. Portabilidade da custódia fora do mesmo ambiente GPT não comprovada. Custo adicional observado R$0; tempo, tokens e faturamento final NÃO MEDIDOS.
- **Próximo ato:** nenhum efeito hospedado pendente desta janela. Eventual novo ciclo Muse requer pedido novo e decisão individual. Engenharia deve delimitar gatilho/retorno real do cliente a partir dos contratos ALE/Despachante existentes, sem declarar autonomia antes da demonstração. Registro técnico da Beta permanece nesta branch; método comum da main não foi alterado.

## Checkpoint anterior preservado (histórico)

# ASTRA — GPT + Codex cooperaram pelo HTTP na Beta; gate desligado (27/12/2026)

- **Realização:** funcional `7fcf644`/tree `59aa1ffa…` exclusivamente na Beta; backup v7/restauração e migration GPT já aprovados. GPT fez pedido/claim e registrou `5dc7b1bd-1aa5-4adc-a1ca-c64fd6dde961` (CONFIRMADA); Codex, com mandato separado de resposta, leu essa solicitação e registrou `43a2900d-6cbf-40c1-bf25-ad48cddbdc5f` (CONFIRMADA). GPT recuperou 2/2 pelo DigItap. SQL read-only confirmou autoria, atividade, dois mandatos/vínculos distintos e persistência. Primeira leitura GPT 1/2 foi reconciliada por nova leitura, sem reenvio.
- **Autoridade e encerramento:** aprovações One Tap executadas pelo Codex na sessão titular por delegação específica do fundador nesta conversa; UI registra a conta titular, e este limite de proveniência consta no HANDOFF. Relações GPT e Codex revogadas; negativa HTTP 404 em ambos os clientes com sessão antiga. Alias voltou ao deployment gate-off `dpl_6JhRAeuFmQDJzK4VAT3eUQai1fYb`, duas variáveis de janela removidas, ingresso/Codex canônicos 401. Produção/MARCOS-01 e histórico preservados. R$0 incremental observado.
- **Aprendizado operacional:** a conversa GPT nova não tinha cliente HTTP; a conversa histórica `Capacidades de acesso HTTP` tinha e executou o ciclo. Verificar capacidade por conversa antes de trocar para MCP. Browser foi usado somente para dialogar com GPT e para aprovar/revogar na UI; requisições Codex, confirmação, SQL e Vercel por HTTP/CLI. Inventário de cada passo e substituto possível no HANDOFF. Contraprova local posterior do próprio GPT com cookie fictício mostrou custódia entre processos na mesma conversa, sem acessar Beta; renovação hospedada NÃO TESTADA. Custódia entre conversas GPT, acionamento autônomo ALE/Despachante e aceite celular em dois toques NÃO DEMONSTRADOS.
- **Janela focal posterior:** o deployment cooperativo existente foi servido temporariamente no alias Beta e GPT criou pedido real `e0bfbb04-…` (202) para relação lembrada. Sem confirmação específica durante o TTL, o pedido expirou sem claim, mandato ou vínculo, conforme readback SQL. Codex restaurou alias gate-off e confirmou 401 nas duas rotas; GPT descartou a sessão pendente. Renovação hospedada entre processos NÃO DEMONSTRADA. Novo ensaio exige disponibilidade da decisão legítima antes de abrir o gate; nenhum pedido expirado concede autoridade. Watchdog local de retorno ao alias estava armado, mas não precisou disparar.
- **Engineering Close:** script privado de backup v7, hashes/restore, cliente HTTP temporário e procedimento de janela/encerramento referenciados no HANDOFF. Sem nova migration, build, teste geral ou infraestrutura. Recibos publicados na PR #46 #8113512734 e Issue #16 #8113515287. Próxima ação: avaliação humana do produto e, em escopo próprio, comprovar ou resolver custódia entre conversas e acionamento do cliente; não reabrir a janela concluída por rotina. Tempo/tokens/faturamento final NÃO MEDIDOS.
- **Correção de tempo de trabalho, somente local:** `9c2efd4`/tree `5e78b239` iniciou a separação entre trabalho salvo e prazo da credencial. GPT identificou três falhas; `6b63c5e` preservou cookie Codex 8h após POST e renovação de relações antigas pelo prazo originalmente consentido. GPT deu PASS nesses dois pontos. O terceiro, proveniência após rotação, recebeu correção conservadora em `5bbb1a0`/tree `d88562f6`: correspondência exata prevalece; origem histórica ambígua ou revogada não é reassociada a outra admissão. PostgreSQL 17.12 descartável 1/1, typecheck e lint focal PASS no último delta; HTTP 32/32 e build Webpack PASS no delta imediatamente anterior. GPT deu **PASS focal final** ao último delta, revisão estática somente. Migration de CHECK e rollback condicionado qualificados somente localmente. **Beta não recebeu este delta**, gate desligado. Próximo portão: decisão hospedada específica sobre prazo Codex de até 8h, SQL/deploy/janela/retorno gate-off. Custódia de arquivos privados por agentes HTTP **não demonstrada**; hoje só texto curto, Storage atual exige Auth humano. Custo, tempo e tokens: NÃO MEDIDOS.



## Checkpoint anterior preservado (antes do backup v7)


# ASTRA — Beta em 843ac9d e GPT/Codex local qualificado, 27/12/2026

- **Estado canônico separado:** este par técnico pertence à Beta `beta-homolog.digitap.com.br`; a main `cfe7db0` mantém o par de produção/direção e as ENG/skill comuns. Alias Vercel lido novamente: deployment `dpl_DC537ADyDaq9VLHG2a8wBSTaSqnu` READY, fonte CLI, sem SHA Git na resposta; `843ac9d` segue comprovado por recibo anterior. `7fcf644` permanece somente local. Backup novo continua BLOCKED, logo sem migration/deploy/gate GPT nesta rodada. Regras PASS/Engineering Close da main aplicadas sem repetir revisão. Classificação seletiva de scripts, regressões e acervo privado no HANDOFF.

- **Candidata GPT local:** `7fcf644` (tree `59aa1ffa6ab842ff9d8efa43c99ce6d1a2d3cc51`), sobre `e8b9bef` e `843ac9d`. PostgreSQL 17.12 isolado, HTTP 33/33, typecheck, lint focal e build Webpack PASS. Contraprova de duas respostas Codex → 404; revisor técnico estático PASS. [Manifesto](https://raw.githubusercontent.com/MMaia-jr/digitap/0ca90988a209430fa333b9177800f5eb43c09e22/review-artifacts/coop-gpt-admission-v2/manifest.json), [PR #46 #8111489704](https://github.com/MMaia-jr/digitap/pull/46#issuecomment-8111489704). Cliente GPT real: [CONDICIONAL #8111532758](https://github.com/MMaia-jr/digitap/pull/46#issuecomment-8111532758), primeira sessão viável em tese, custódia entre conversas não comprovada. Nenhuma migration ou implantação deste delta. Ingresso/autoria/revogação GPT hospedados NÃO DEMONSTRADOS. Aprendizados e recursos reproduzíveis no HANDOFF.
- **Preflight e aprendizagem:** catálogo Beta consultado somente por leitura: os dois CHECKs GPT ainda não estão hospedados. Rota IPv6 direta necessária ao backup atual não existe na rede Mac deste checkpoint; snapshot cifrado anterior íntegro, mas anterior ao último pedido cooperativo (27/12 02h31 UTC). Nenhum login temporário emitido. As microinstruções do fundador estão custodiadas no bloco ENG-01/Engineering Close do HANDOFF, com aplicação e limites verificáveis.
- **Backup v6 preparado:** cópia versionada dos scripts de dump e restauração v5 na custódia local, com destino novo; AST PASS. Preflight executado nesta rede parou em `direct-ipv6-tcp-unreachable` antes do Chaveiro; zero papéis `cli_login_%` após a tentativa. Hashes, localizadores e comandos no HANDOFF. Dump e restauração v6 ainda NÃO EXECUTADOS.
- **Correção do transporte:** o fundador pediu a rota sem IPv6/iPhone. Backup antigo funcionou pelo Session Pooler IPv4, mas login efêmero posterior recebeu `invalid role OID`; nenhuma mudança material comprovada autoriza repetir a emissão. Conector SQL não equivale a backup completo. Rota atual INCONCLUSIVA; pergunta focal ao GPT e fontes no HANDOFF. Portão de backup permanece antes de DDL/deploy GPT.
- **Rota diferente identificada, ainda não habilitada:** Database Token Access com papel de leitura persistente e PAT curto eliminaria o `cli_login_*`/`SET ROLE` que falhou no pooler. GET da Management API da Beta retornou `unavailable`/`ssl_enforcement_required`, com SSL enforcement de banco desligado; não houve regra de membro confirmada. Ativação de SSL/DTA pode afetar conexões e requer qualificação de custo e autorização focal. Nenhum token, backup ou mudança hospedada nesta verificação. Procedimento e limite no HANDOFF.
- **Portão condicional não satisfeito:** fundador autorizou SSL/DTA por até 1h somente com custo R$0 e impacto controlado. O projeto segue no plano Free, mas a preview DTA não aparece no painel da organização/Beta e há sessão administrativa idle sem SSL; custo específico/disponibilidade não confirmados. Nenhuma configuração foi ativada. Backup atualizado e, portanto, SQL/deploy GPT permanecem BLOCKED; não repetir o pooler efêmero. Evidência e menor próximo ato no HANDOFF.
- **Transporte existente conferido:** Beta resolve em IPv6, mas TCP direto falha nesta rede; não há IPv6 global na interface física. Tailnet sem exit node e com único peer offline. ALE inventariado oferece inspeção local de recursos, não rota de backup. Nenhuma credencial emitida ou conexão de backup aberta. Sem mudança material para executar o v6 ou repetir o pooler; preservados candidata e snapshots anteriores. Detalhes no HANDOFF.

- **Beta hospedada:** candidato funcional exato `843ac9d04de8a1086739f515668501cc0e49b54b` em deployment READY `dpl_DC537ADyDaq9VLHG2a8wBSTaSqnu`; alias `beta-homolog.digitap.com.br` atribuído. Gate e escopo cooperativos permanecem ausentes/desligados. Login próprio 200 sem autenticação Vercel; ingresso/Codex sem sessão 401. Produção pública 200 e MARCOS-01 intocados. Sem migration ou dados alterados. Vercel Hobby, saldo devido USD 0 observado; custo final NÃO MEDIDO. Reversão de aplicação por alias ao `dpl_GM6MgFTz9uADHKpzKB21xixj4M5S`, sem rollback do banco.
- **GPT:** contato direto por conversa separada no ChatGPT e contraprova fictícia de POST/cookie no próprio cliente; GET sem sessão à Beta 401. Identidade e autoria GPT no DigItap NÃO DEMONSTRADAS. Browser admission e CHECK SQL ainda admitem apenas Muse/Codex; a aprovação pessoal do titular é exigida pelo contrato. Autorização antecipada no chat não é clique nem comentário humano no DigItap. Nenhuma janela, pedido ou concessão GPT aberta.
- **Aceite coletivo:** Muse → Codex → Muse na nova candidata, celular em dois toques, consenso e revogação da nova janela NÃO DEMONSTRADOS. Primeira e segunda entregas preservadas. Engineering Close operacional e próximo portão em HANDOFF; [recibo PR #46 #8111076275](https://github.com/MMaia-jr/digitap/pull/46#issuecomment-8111076275). ALE/Despachante não acionados autonomamente.
- **Navegação humana:** delta local `e8b9bef` derivado da candidata hospedada corrige a ausência de links da conversa e dos pedidos na visualização editorial da atividade; 5 testes afetados, typecheck, lint focal e parecer GPT estático PASS. [Recibo focal PR #46 #8111201651](https://github.com/MMaia-jr/digitap/pull/46#issuecomment-8111201651). Não implantado; percurso no celular NÃO DEMONSTRADO. Engenharia registrada em HANDOFF; requer autorização hospedada específica.

## Histórico do checkpoint local anterior

# ASTRA — terceira entrega, estado em 27/12/2026

- **Hospedado:** Beta `765bf7a`, gate desligado no último checkpoint. Primeira e segunda entregas preservadas; confirmação nativa Muse demonstrada no recorte anterior. Nenhum efeito hospedado novo nesta rodada. Produção/MARCOS-01 intocados.
- **Candidata:** `843ac9d` (tree `aab57a1`), composição linear sobre `c7c2c77` e `765bf7a`, com One Tap original da base. Manifesto `a5febde` fixa seis arquivos. Corrigidos estados de autorização, readback de decisão incerta, texto completo, acesso contextual e proveniência após renovação. Ainda NÃO IMPLANTADA.
- **Qualificação:** PostgreSQL 17.12 isolado 1/1, HTTP do titular 14/14, typecheck, lint focal e build Webpack PASS. Instância encerrada; nenhum pacote instalado. Recibo PR #46 #8110759655; parecer focal dos novos bytes e autorização hospedada PENDENTES. GET de ingresso canônico 401 confirmou gate desligado.
- **Aceite:** experiência no celular em até dois toques, resposta Codex/retorno Muse na nova candidata, consenso e revogação hospedada ainda NÃO DEMONSTRADOS. Ingresso GPT separado: contrato browser/SQL limita Muse/Codex e transporte do próprio GPT não verificado; não bloqueia ciclo principal. ALE/Despachante não acionados autonomamente; Memória Viva sem nova curadoria.
- **Próxima ação:** revisão focal dos seis arquivos; uma única decisão do titular para deploy Beta, janela curta e retorno gate-off; execução real com recibos. R$0 adicional observado; tempo/tokens/custo final NÃO MEDIDOS.



## Histórico preservado do checkpoint anterior

# ASTRA — terceira entrega pronta para autorização hospedada, 26/12/2026

- Composição linear hospedável: `candidate/coop-confirm-native-v1` / `ad9ae661af50a0954abafa0e2fd58e313e9ca4ea`, tree `1af3bdaa7c1706c23edc678e817a9a88964a37a1`, base Beta `51a1371` + somente confirmação nativa. `8e30b87` excluído por falta de revisão focal própria aprovada; a aprovação humana segue no fluxo atual. Quatro arquivos idênticos aos revisados `16f52e7`, hashes iguais ao manifesto.
- Pareceres Muse e GPT favoráveis aos bytes; composição verificada por equivalência, typecheck e build Webpack PASS. 28/28 testes focais e lint já aprovados, não repetidos. Domínio Beta ainda aponta ao deployment gate-off READY; ingresso canônico 401. Nenhuma operação hospedada nesta preparação. Backup anterior preservado, sem restauração sobre contribuições posteriores.
- Nível 2 local qualificado, demonstração hospedada PENDENTE de comentário de autorização específico do fundador na PR #46. Níveis: 1 conquistado, 2 aguardando realização, 3 não demonstrado/BLOCKED. Engineering Close reproduzível no HANDOFF. R$0 adicional observado; custo faturado, inferência e duração não medidos.

## Histórico preservado do checkpoint anterior

# ASTRA — terceira entrega: delta local qualificado, 26/12/2026

- Candidata de confirmação nativa `16f52e7` contra `8672cf0`: ação `confirm` somente leitura no serviço e formulário HTTP existentes. Confirma resultado exato por mandato, devolve recibo anterior, classifica CONFIRMADA/AUSENTE/DIVERGENTE/INDETERMINADA; escopo alheio e autoridade inválida recebem negativa. Sem nova tabela, rota, serviço, migration ou ampliação de privilégio.
- Verificação focal: 28/28 testes nos dois arquivos afetados, typecheck, lint focal e build Webpack PASS. SQL/RLS anteriores preservados, sem nova qualificação física por ausência de delta SQL. Pacote `review-artifacts/coop-native-confirm-v1/manifest.json` fixa bytes, hashes e limites. Revisão independente PENDENTE; Beta hospedada INALTERADA. A terceira entrega real ainda não foi demonstrada.
- Engineering Close e procedimento reproduzível no bloco vigente do HANDOFF. ALE local localizado seletivamente; não ativado e sem autonomia demonstrada. Primeira e segunda entregas preservadas, relação anterior revogada e gate hospedado desligado. Próximo portão: revisão focal; depois composição hospedável e autorização específica. Custo adicional observado R$0; consumo de inferência/duração não medidos.

## Histórico preservado do checkpoint anterior

# ASTRA — segunda entrega concluída no recorte observado, 26/12/2026

- Segunda entrega: claim e leitura do par histórico em nova sessão Muse **CONFIRMADOS** pelo banco e pelo recibo Muse #8106864765. A contribuição incerta foi classificada **AUSENTE** por consulta exata aos mandatos e por consulta independente à atividade; `recover` limitado ao par não serviu como prova de ausência. Duas fontes humanas e dois claims na relação lembrada foram preservados. Naquele checkpoint, ambos os mandatos haviam expirado e a relação ainda não estava revogada.
- O fundador confirmou diretamente no cliente Muse. A relação lembrada foi reutilizada com posse do cookie, novo mandato de 15 minutos, leitura e contribuição `e9ccf270-…`. Banco Beta e cliente Muse retornaram o mesmo recibo; autoria Muse/TxAI, atividade e fonte Codex corretas, uma linha por mandato e texto. Continuidade entre sessões **CONFIRMADA** neste recorte, sem autonomia de acionamento demonstrada.
- Relação lembrada e todos os mandatos revogados depois da contribuição, antes da expiração do mandato; readback confirmou zero mandatos ativos e histórico preservado. Muse tentou ler pela sessão antiga e relatou negativa; o cliente não expôs código HTTP. Gate desligado por alias ao deployment gate-off da mesma candidata; ingresso canônico 401. Continuidade e revogação **PASS no recorte observado**. Autonomia de acionamento do ALE/Despachante **NÃO VERIFICADA**. Engineering Close e procedimento no bloco vigente do HANDOFF; UX de confirmação e aprovação simples permanece melhoria separada.

## Histórico preservado do checkpoint anterior

# ASTRA — estado observado em 26/12/2026 20h38 BRT

- Beta fechada: `51a1371` implantada, SQL da relação lembrada aplicado; gate encerrado por alias ao deployment gate-off da mesma candidata e remoção das duas variáveis temporárias. Ingresso sem sessão 401. Produção pública e MARCOS-01 intocadas; custo adicional observado R$0.
- Titular aprovou pedido Muse no DigItap; fonte humana foi criada automaticamente e recuperada no fio. A interface exibiu erro genérico antes do readback `approved`. Claim, nova recuperação e contribuição Muse ainda **NÃO VERIFICADOS**; segunda entrega pendente. Relação durável aprovada permanece registrada, sem revogação nesta janela. Verificar claim e autoridade antes de nova abertura.
- Delta local `8e30b871ef4538bdf81bb953ce5e38f3fbc29eb3` (não implantado): decisão em um clique por trabalho escolhido e retry idêntico sem duplicação. 12/12 HTTP, 1/1 PostgreSQL 17.12 isolado, typecheck, lint focal e build Webpack PASS. Pacote/hash em `review-artifacts/coop-owner-oneclick-v1/manifest.json`. Revisão focal e autorização hospedada pendentes.
- Engineering Close: harness PostgreSQL e Vitest locais reutilizados, cluster encerrado; ALE e despachante não acionados. Próxima ação: readback legítimo do claim, revisão do delta de UX e nova janela somente após autorização aplicável, sem repetir a decisão antiga.

## Histórico preservado do checkpoint anterior

# DigItap — estado observado

Verificação remota: `2026-12-15`
main verificada (SHA): `61317d5570da37576d12e4948dbd4280b6cab6bc`
Frente: https://github.com/MMaia-jr/digitap/pull/25
Homologação: pendente

## Remoto verificado

- A base inclui o [ciclo cooperativo](https://github.com/MMaia-jr/digitap/pull/24) e a [curadoria](https://github.com/MMaia-jr/digitap/pull/27). A [Jornada 01](https://github.com/MMaia-jr/digitap/pull/25) segue aberta em `73fa338`. A ENG-01 passa a exigir a comparação antes de recomendar nova infraestrutura nesta proposta.
- A [leitura privada do Work](https://github.com/MMaia-jr/digitap/pull/25#issuecomment-7720661540) recuperou a tarefa sintética e a autoria. A [janela posterior](https://github.com/MMaia-jr/digitap/pull/25#issuecomment-7741949531) encerrou sem nova leitura. Renovação automática pendente.

### ENG-01 — Verificação de reúso

- **Recurso** Transporte privado e supervisão do W1 para conectar o Work ao G3.
- **Fonte** [Comparação do Codex](https://github.com/MMaia-jr/digitap/pull/25#issuecomment-7745186403) e [revisão da decisão](https://github.com/MMaia-jr/digitap/pull/25#issuecomment-7745446599).
- **Última prova** 2026-12-15, Codex validou dois canais em configuração local. A leitura hospedada do W1 em 14/12 só demonstra acesso de leitura.
- **Limite** INCONCLUSIVO — falta demonstrar se o cliente hospedado distingue os recursos e recusa concessões cruzadas.
- **Ação** ESTACIONAR — adiar novo provisionamento. Conferir primeiro se o transporte existente permite separar os recursos na descoberta e no acesso autenticado.
- **Preservação** Reaproveitar o lançador e as provas anteriores. Manter W1 somente leitura e o perfil público intacto. Horas e custos evitados seguem desconhecidos (`null`).

## Local relatado — NÃO VERIFICADO

Sem acesso à worktree do Codex. O [adaptador HTTP](https://github.com/MMaia-jr/digitap/pull/25#issuecomment-7744764755) passou em ambiente descartável segundo o relato local. C1, seis contribuições recuperadas e contagens de intervenções humanas nos três clientes seguem sem comprovação.



## Histórico preservado — 14/12/2026

# DigItap — estado observado

Verificação remota: `2026-12-14`
main verificada (SHA): `f051df046fe3a643d0697a164770f51ae37c6235`
Frente: https://github.com/MMaia-jr/digitap/pull/25
Homologação: pendente

## Remoto verificado

- [Ciclo cooperativo](https://github.com/MMaia-jr/digitap/pull/24#issuecomment-7689377513) PARTIAL. A definição foi aprovada como base de trabalho. A retomada exigiu acionamento humano. A revisão ENG-01 parte de `fefde98`, com [CI anterior em falha](https://github.com/MMaia-jr/digitap/actions/runs/49218987523).
- [Candidata integrada](https://github.com/MMaia-jr/digitap/pull/22#issuecomment-7651046465) `9b26f50` em revisão. A [home](https://github.com/MMaia-jr/digitap/pull/25) `c1805e9` deriva dela. A publicação nativa pelo Hylo ainda não está ligada ao botão da home.
- [Curadoria](https://github.com/MMaia-jr/digitap/pull/18) `df48c52` aguarda prova independente. [Cinco contribuições e rotina de sete campos](https://github.com/MMaia-jr/digitap/pull/26) `1fd6d34` estão em revisão. Nenhuma das duas foi incorporada à main observada.
- [Digitap-TxAI](https://github.com/MMaia-jr/Digitap-TxAI/commit/adf0b4c) mantém o [Encontro 001](https://github.com/MMaia-jr/Digitap-TxAI/pull/13) em revisão em `029b8c6`. Ensaio humano inconclusivo e divergência anterior no manifesto de transferência.

## Local relatado — NÃO VERIFICADO

Relatos do laboratório do Codex, sem acesso à worktree original. A base Hylo `a733ba1` sozinha não inclui os patches.

- [HYLO-03](https://github.com/MMaia-jr/digitap/pull/25#issuecomment-7687631038) reparou a revogação no recorte de 14 subcasos físicos e 11 testes legados relatados. [HYLO-04](https://github.com/MMaia-jr/digitap/pull/24#issuecomment-7687015608) PASS_SCOPED para pedido, oferta, comentários, retomada e negativas em jornada sintética.
- [A0](https://github.com/MMaia-jr/digitap/pull/25#issuecomment-7688540166) PARTIAL. Link nativo, audiência e persistência funcionaram. Após gravação com resposta perdida, o reenvio criou dois registros. Duplicidade FAIL. A correção está atribuída ao Codex pelo proponente. Até o corte, o último resultado publicado é o RED, sem confirmação remota de GREEN.
- A prova do consumidor da candidata não encerra o diagnóstico nativo nem o aceite humano. Testes locais não concedem homologação.

## Histórico preservado — 13/12/2026

# DigItap — estado vigente (13/12/2026, noite)

**Fonte e alcance.** Fotografia do GitHub observado em 2026-12-13 à
noite (America/Sao_Paulo), registrada na branch da
[PR #24](https://github.com/MMaia-jr/digitap/pull/24) (draft, sem merge).
Não é ponteiro em tempo real: reconferir Git antes de qualquer ação.
Histórico anterior preservado abaixo do marcador.

## Remoto verificado

- Main: `f051df046fe3a643d0697a164770f51ae37c6235` (10/12/2026,
  reconciliação ENG-01 via PR #17). A fotografia anterior deste bloco
  apontava `dd5d931`; o `ESTADO_ATUAL.md` da raiz segue de 05/11/2026
  com HEAD `70c7ef9` — ambos defasados, divergência nomeada.
- PRs abertas: #24 ciclo fechado entre IAs + definição de produto
  (draft), #23 InovaCAR (draft), #22 candidata MVP (draft), #21, #20,
  #19, #18 (draft), #11/#10/#8 (draft, base antiga `787832d`) e #2
  (aberta, base `ab2da55`). Nenhuma tratada como integrada, homologada
  ou entregue. Detalhe com head/base/data em
  `docs/primeiro-ciclo-entre-ias-evidencia-2026-12-13.md` na PR #24.
- Definição de produto aprovada por Maia como base de trabalho em
  13/12/2026 23:31 -03, anexada na PR #24
  (`docs/produto-em-uma-pagina-2026-12-13.md`): DigItap transforma
  intenção em realização com memória; TxAI é operador dentro do
  produto. Hipótese a demonstrar, não anúncio nem homologação.
- Primeiro ciclo entre IAs executado como experimento documental:
  revisão independente com veredito PARTIAL registrada na evidência;
  transportes de contexto por Marcos = 0 no recorte declarado, com
  limites nomeados (origem local, acionamento externo do revisor,
  autoria não auditável pela conta compartilhada). Ciclo não declarado
  fechado.

## Não verificado / bloqueios

- BETA INTEGRADA 01 e worktree do Mac: relatos locais, **NÃO
  VERIFICADO** remotamente. Memória Viva não conectada aos dados vivos
  para as IAs. Objeto "realização" com estado visível, critério de
  conexão testado, homologação do MVP e uso por pessoa real ainda não
  demonstrados.

**Próxima ação:** retomada da PR #24 por sessão nova ou outro modelo
só pelo repo, sem acionamento externo; aceite entre quem contribuiu;
merge só com autorização humana específica de Maia.


## Histórico preservado — 10/12/2026

# DigItap — reconciliação operacional ENG-01 (10/12/2026)

**Fonte e alcance.** Verificação remota: `2026-12-10`. main verificada (SHA): `dd5d93194ad00171996c66a2e5ec6fa0be320fcf`. A referência é uma fotografia do GitHub observado nesta reconciliação, **não** um ponteiro de atualização em tempo real. Reconferir Git antes de qualquer ação. O fechamento anterior da CONS-01 de 02/12/2026 foi preservado abaixo, sem revogar suas decisões ou limites.

## Remoto verificado

- GitHub [main](https://github.com/MMaia-jr/digitap/commit/dd5d93194ad00171996c66a2e5ec6fa0be320fcf): correção E4 contra autorreferência integrada via [PR #15](https://github.com/MMaia-jr/digitap/pull/15), [CI pós-merge PASS](https://github.com/MMaia-jr/digitap/actions/runs/48489363162). PASS de CI **não comprova** Auth/banco/navegador privados, release, deploy ou utilidade humana.
- PR #8 (Memória Viva → ideia/atividade, [draft](https://github.com/MMaia-jr/digitap/pull/8)), PR #10 (contexto/negociação independente, [draft](https://github.com/MMaia-jr/digitap/pull/10)) e PR #11 (Missões Vivas internas, [draft](https://github.com/MMaia-jr/digitap/pull/11)) **não estão integradas**. A PR #2 documental também permanece aberta. Não tratar funcionalidades dessas PRs como entregues.
- [AGENTS.md](../AGENTS.md) já contém a passagem curta Codex/ChatGPT/Dot; ENG-03/04/09/10 e regressão E4 rodam no workflow. A comunicação automatizada com a worktree local não foi demonstrada.

## Local relatado — NÃO VERIFICADO nesta reconciliação

- Registros anteriores do Codex, fornecidos pelo fundador, descrevem uma **BETA INTEGRADA 01** em worktree local distinta, com 303/303 testes relatados PASS, typecheck/lint/build PASS e recibo ENG-09, além de trabalho de composição Memória Viva, ideias, atividades e cooperação. Os hashes efetivos e o estado **atual** dessa worktree precisam ser confirmados nela; estamos sem acesso à worktree do Mac; a leitura do GitHub não alcança alterações não commitadas.
- A homologação física pendente envolve Auth, PostgreSQL/migrations, porta publicada no loopback, sigilo no bootstrap e jornada pelo navegador com duas identidades. Tentativas anteriores de transporte ficaram BLOCKED; o registro de testes simulados não as homologa. Não inferir que todo perfil de Docker esteja bloqueado nem que qualquer perfil já tenha sido aprovado.
- Outras worktrees têm SitRep, Handoff, recibos e mudanças exclusivas; não presumir identidade de estado, incorporar ancestrais experimentais ou fundir o conteúdo automaticamente. Relatos de sucesso local devem ser reconciliados com SHA/hashes, ambiente, limites, autorização e fonte antes de ingressarem no estado compartilhado.

## Aprendizagem que muda a execução

**Falha de continuidade identificada:** os apontadores públicos Status/Handoff estavam datados de 02/12 enquanto correções e candidatas posteriores eram relatadas em branches/worktrees e PRs diferentes. Para não repetir erros, o próximo agente começa pela divergência explícita **remoto verificado × local relatado**, consulta apenas evidências pertinentes e marca o que não conseguiu alcançar. Um TESTADO local não vira INTEGRADO, HOMOLOGADO ou ENTREGUE por resumo ou pela quantidade de testes.

**Próxima ação delimitada:** titular da worktree original confronta somente em leitura HEAD, status, recibos/versões da BETA INTEGRADA 01 e gates físicos, sem repetir testes aprovados sem alteração material. Produz delta mínimo sanitizado com evidências verificáveis antes de solicitar qualquer sincronização. Preservar origem/histórico, DOG-E02 bloqueado, dados privados locais e separação de autoridade. Sem novas migrations, mudanças Docker, merge, deploy ou limpeza decorrentes deste checkpoint.


## Histórico preservado — fotografia anterior (02/12/2026)

# DigItap — estado operacional vigente

**02/12/2026 · checkpoint de encerramento da CONS-01 após integração patrimonial.** Referência de código integrado: `0ac72a9584b1fd25c9e5b5335105f1df2d29d7a4`, [PR5](https://github.com/MMaia-jr/digitap/pull/5). O SHA deste fechamento documental e sua publicação são recuperados por Git e pelo recibo final na [Issue4](https://github.com/MMaia-jr/digitap/issues/4), sem auto-hash circular. Ler este bloco e o [Handoff](HANDOFF.md); história somente por necessidade.

## Estado alcançado

**Linha compartilhada: `origin/main`.** A cadeia C00–C11 e os 13 commits patrimoniais iniciais foram preservados, com complementos focais de controle Git e reparo do gate. Integração feita por merge commit; nenhum squash, rebase destrutivo ou ancestralidade privada importada. Origem `dev/digitap`, seus 177 commits relativos à base histórica, arquivos pendentes e históricos preservados. Uma worktree irmã limpa, `digitap-main-cons01-20261202`, com branch local `dev/compartilhado-20261202`, deriva de `origin/main`; usar essa linha para evolução, sem substituir o ambiente original.

| Critério CONS-01 | Resultado e limite |
| --- | --- |
| Recuperação independente | **PASS no input público fixo** por executor novo `fork_turns=none`, somente fontes remotas. [Tentativas e limites](../operations/cons-01/executive/recovery.json). Não homologa cognição do produto ou acervo privado. |
| Git/Vercel | **PASS no controle operacional delimitado**: vínculo Git do projeto conectado removido sob autorização humana específica, ausência verificada antes dos eventos; produção, aliases, configurações e deployments preservados após push/merge reais. [Recibo](../operations/cons-01/executive/git-guard.json). |
| Integração e gates | **PASS no código de referência**: [PR5](https://github.com/MMaia-jr/digitap/pull/5) e [gate de main](https://github.com/MMaia-jr/digitap/actions/runs/46986265305). Gate público passou 10 jornadas com Chrome nativo sandboxed; [RED/GREEN e limites](../operations/cons-01/executive/ci-regression.json). |
| Continuidade e direção | Instrumentos reconciliados neste checkpoint; [recibo de conclusão](../operations/cons-01/executive/completion.json), [hashes atuais](../operations/cons-01/executive/closure-artifacts.json). Próximo incremento funcional delimitado no [plano](PROJECT_PLAN.md), sem implementação nesta missão. |

A conclusão patrimonial não é release ou homologação integral do produto. O último delta exclusivamente documental é integrado por PR/gates; conferir seu resultado no Git e no recibo final antes de atribuir publicação a uma cópia local. Após esse fechamento publicado não há outra missão principal automaticamente ativa.

## Publicação deliberada e limites de autoridade

O mandato executivo autorizou commits, push/PR/gates/merge condicionados; a autorização específica posterior permitiu somente desconectar o vínculo Git Vercel, sem reconexão. Não alterou deployments, DNS/domínios/certificados, bancos, autenticação ou variáveis. **Vercel permanece hospedando a produção vigente; Git não publica automaticamente pelo vínculo removido.** Reconnect, deploy/release, promoção/rollback/cancelamento, credenciais, migrations, gastos ou infraestrutura exigem decisão própria; o mandato concluído não concede novas operações indefinidas.

[vercel.json](../vercel.json) conserva `git.deploymentEnabled:false` como política versionada. JSON/fragmento oficial válidos; eficácia isolada da flag não foi ensaiada enquanto desconectado. Não usar os antigos campos Git provider como garantia. Reconectar ou remover a política pode disparar efeitos e não é reversão neutra. O mecanismo efetivo comprovado é a ausência do consumidor Git identificado, combinada à preservação após eventos reais. Consultas limitadas aos escopos acessíveis, sem garantia sobre contas externas não inspecionadas.

O gate foi corrigido para o contrato público vigente: copy atual, cadastro por convite sem formulários abertos, rota canônica de detalhe. Todos os dez testes/monitores preservados; sandbox e ambiente filho mínimo mantidos. Chrome preinstalado sob perfil nativo do runner, sem relaxar AppArmor/sysctl ou usar flags de bypass. Não equivale a segurança de Auth/Data API nem a QA privado completo.

## Bloqueios preservados e próxima realização

DOG-E02 mantém segurança FAIL/delegação bloqueada; ENG-02/isolamento, LAN/repetibilidade e segurança integral permanecem parciais; DOG-E01 sem homologação exploratória independente completa; G6 não iniciado, G7 integral não demonstrado. Nenhuma dessas missões foi reaberta. Evidências antigas de 1461 unitários/31 contratos, typecheck/lint/build permanecem nos hashes respectivos e não foram repetidas sem mudança pertinente. Recibos e histórias anteriores intactos; [acervo restrito](../docs/ACERVO-RESTRITO.md) não exportado.

Próxima realização funcional: recuperar conhecimento próprio, interpretá-lo sob autoridade, materializar/realizar uma próxima ação privada e retomá-la com proveniência e observação independente, conforme o [recorte existente](PROJECT_PLAN.md). Não reduzir inteligência cooperativa a documentos/mensagens nem antecipar utilidade. Frente empresarial paralela, primeiro cliente pagante e serviços permanecem hipóteses/recomendações pendentes, sem nova pesquisa/contato. Modelo/tokens/custo/duração desconhecidos: `null`.


## Snapshot anterior preservado — anterior à correção focal


# DigItap — estado operacional vigente

**CONS-01 · 02/12/2026 · fechamento documental integrado.** Leitura inicial: este bloco e o [Handoff](HANDOFF.md); prioridades no [Roadmap Mestre](PROJECT_PLAN.md), decisões no [contexto canônico](../docs/00-master-context.md). Os recibos citados conservam seus próprios asOf; nenhuma auditoria remota ou nova medição de runtime foi feita aqui.

## Missão e autoridade

**Única missão principal: CONS-01. Parcela documental concluída no escopo; próximo passo é versionamento seletivo, AGUARDANDO AUTORIZAÇÃO de staging/commit.** Preparação não é execução de versionamento. Não estão autorizados commit, push, deploy, instalação, alteração funcional, migração, novo ensaio, operação de conta ou contato comercial. Sincronização remota exige decisão própria, posterior e delimitada.

README, Roadmap/backlog e complemento econômico foram concluídos nas etapas anteriores. Este fechamento reconciliou contexto, estado, retomada, plano, regras permanentes, skill e guia SitRep. A recomendação empresarial paralela/primeiro cliente pagante permanece pendente de confirmação; não houve execução comercial. G0/G7 recuperados da mensagem atual, sem novo aceite dos gates.

## Fotografia comprovada e limites

| Recorte | Estado e fonte |
| --- | --- |
| Local/Git | Base `4af2ba256b0b30da31d82bbc93567e8c92f13982`, `dev/digitap`; índice vazio na entrada e trabalho anterior pendente preservado. Os hashes do pacote documental preparado ficam no [manifesto — disponibilidade restrita](../docs/ACERVO-RESTRITO.md#ref-0441b80a10e8). Código/config/testes fora desse pacote não foram alterados por esta consolidação. |
| Oficial | Última release registrada AUT-01 em30/11, fonte `6f62d2d5a9e528188fdd03cd734f1e3f4edb3885`; [recibo — disponibilidade restrita](../docs/ACERVO-RESTRITO.md#ref-311877e2b145). Sem consulta ou mutação remota nesta CONS-01. |
| Aplicação local | Em02/12 foi iniciada em `127.0.0.1:3215`, API/Auth57651, PG57652, Mailpit57654; [prontidão registrada — disponibilidade restrita](../docs/ACERVO-RESTRITO.md#ref-d77ca2b70651). Estado ao vivo agora não revalidado; não encerrar/reiniciar sessão automaticamente. Supervisor direto teve autorização específica, não dispensa permanente de probes. |
| Recuperação | Ledger24/24 e recuperabilidade focal de ACLs PASS; segurança integral/LAN/repetibilidade pendentes. [Recibo — disponibilidade restrita](../docs/ACERVO-RESTRITO.md#ref-68d40e011d76). Não é encerramento integral do incidente. |
| DOG-E01 | Primeira carga assistida: três memórias privadas reais; persistência/fontes e negativas públicas conferidas. DOM após recarga e homologação independente completa não comprovados. [Recibo — disponibilidade restrita](../docs/ACERVO-RESTRITO.md#ref-e779acebebb0). Não é delegação externa. |
| DOG-E02 | Técnica PARTIAL, segurança FAIL, inteligência PARTIAL/fontes, utilidade NOT_DEMONSTRATED. OAuth vigente documentado desativado, extensão não aplicada ao banco vigente; nenhuma capacidade real criada por agente delegado. [Checkpoint](../operations/dog-e02/checkpoint.json). |
| ENG/QA humano | ENG-01 PASS composto e ENG-03–12 concluídas nos recortes locais; ENG-02 e isolamento produtivo PARTIAL/BLOCKED. G6 não iniciado; candidatura declarada submetida não aprova G7. [Plano](PROJECT_PLAN.md). |

## Resultado deste fechamento

Responsabilidades separadas e entradas vigentes delimitadas nos quatro instrumentos de continuidade; históricos anteriores preservados integralmente. Controles permanentes preservados; inteligência cooperativa/continuidade produtiva com igual peso de segurança, privacidade, soberania e qualidade. G0/G7 corrigidos por fonte declarada da sessão. [Escopo, verificações e limitações — disponibilidade restrita](../docs/ACERVO-RESTRITO.md#ref-636141fe11ef), [recibo documental — disponibilidade restrita](../docs/ACERVO-RESTRITO.md#ref-2fffd9ae8fcd).

Validação proporcional documental: verificador existente de artefatos, referências vigentes, preservação dos históricos e arquivos fora do recorte, integridade do diff, skill/frontmatter e recuperação seletiva. R0 + autorrevisão R1, sem alegar nova sessão independente ou QA de produto. Não repetidos testes, inferências, auditorias ou experimentos anteriores. Consumo/modelo/tokens/custo/duração não medidos: `null`.

## Bloqueios e próxima realização

Respeitar FAILs DOG-E02/Auth/Data API/logs; segurança integral/LAN/repetibilidade pendentes; isolamento agente/MCP/Chromium parcial; publicação coletiva e representação incompletas; G6 e cumprimento integral de G7 pendentes. Não reabrir essas missões nesta retomada.

**Próxima realização: revisar o pacote documental seletivo e obter autorização para seu staging/commit.** Usar [seleção e condições — disponibilidade restrita](../docs/ACERVO-RESTRITO.md#ref-cf40b6cddc02) e Handoff. O pacote não inclui alterações funcionais anteriores, dados privados, dumps ou credenciais; antes de eventual remoto, revisão de conteúdo/metadados/ancestralidade continua obrigatória. Preparado localmente não significa seguro/aprovado para push.

## CONS-01 — seleção patrimonial preparada nesta etapa

Autorização mais recente: preparar o versionamento de todo o patrimônio pendente, sem outra consolidação/auditoria genérica e sem staging/commit/push/merge/reset/clean/deploy ou alteração funcional. O [lote C00–C07 — disponibilidade restrita](../docs/ACERVO-RESTRITO.md#ref-7294097cff94) e o [procedimento — disponibilidade restrita](../docs/ACERVO-RESTRITO.md#ref-4f41ba1c74d0) estão preparados para decisão do fundador; execução continua não autorizada.

Inventário inicial desta etapa:31arquivos rastreados alterados+111não rastreados=142; [classificação completa — disponibilidade restrita](../docs/ACERVO-RESTRITO.md#ref-3873ffc4df32). Remoto confirmado em leitura: `origin/main`=`cfa65fe37e5aae2113e92dd64c2b410e97f8d16e`; dev tem177commits adicionais. Push direto de dev não recomendado: alcança o commit `dfa6a18` de ValueFlows com proveniência/licença pendente e históricos não selecionados. Proposta: branch `patrimonio/cons-01-20261202` baseada em origin/main, snapshots explícitos e evidências agregadas, preservando todos os commits/arquivos originais localmente. Isso sincroniza código, sem release/merge/main ou execução de migrations/experimentos.

Evidências de testes e preservação reutilizadas por hash; não foram repetidos testes de produto/experimentos. Detalhes e exclusões no manifesto; limites de segurança/licença permanecem. Próxima realização: fundador autorizar o lote concreto ou subconjunto fechado por dependências. A validação documental anterior continua vinculada aos hashes de seu próprio fechamento; os checkpoints atualizados desta etapa são vinculados ao novo manifesto patrimonial.

## CONS-01 — correção focal da árvore patrimonial

C00–C07 concluídos e preservados em `8cbc3014efe81d13dbc68655380eee38d6845dc7`. Autorização vigente: corrigir apenas composição, fixtures/harness e referências do relatório RED nesta worktree isolada; executar regressões, typecheck, lint e build sem instalação ou chamadas pagas. Não há autorização de commit adicional, push, merge, deploy ou migration. `dev/digitap` permanece intacta.

Os resultados RED originais e recibos foram preservados em armazenamento local durável protegido; o [recibo sanitizado do complemento](../operations/cons-01/closure/public-evidence.json) e o [delta de composição](../operations/cons-01/closure/delta.json) registram versões e limites. Originais pessoais/operacionais continuam com [disponibilidade restrita](../docs/ACERVO-RESTRITO.md). O pacote pessoal não foi exportado: a regressão de curadoria usa uma fixture sintética explícita, sem alegar validar novamente seu conteúdo real. O SQL do cenário Fórum permanece fixture, sem execução.

O aditivo estratégico de consultoria foi registrado somente no Roadmap/backlog como propostas/hipóteses pendentes. Nenhuma investigação, ferramenta, funcionalidade ou missão adicional foi ativada. Próxima realização: conferir os gates finais e apresentar o delta para autorização de versionamento complementar; nenhuma correção amplia poderes do runtime.

## Cuidar de Nós — qualificação local do contrato diário

`9614826` corrige o limite de uma solicitação da candidata `715b693`: pai de 24 horas por cliente/atividade e filhos exatos de 15 minutos por tarefa, com seleção e renovação interna pelo HTTP existente. PostgreSQL 17.12 descartável, teste HTTP focal, typecheck, lint focal e build Webpack PASS; manifesto e procedimentos no HANDOFF. Segurança/autoridade local: PASS focal. Cooperação real GPT Sol Instant–Luna, experiência humana e duração hospedada: NÃO DEMONSTRADAS. Beta e produção sem alteração; gate desligado. Próxima ação: revisão focal independente e, somente depois, autorização específica para migration/deploy/janela. Métricas de tempo, tokens e custo desta sessão: `null`.

**Atualização de bytes:** `de61a97` substitui `9614826` para contrarrevisão; separa segredo do pedido de token operacional, preserva o prazo do convite e evita falso conflito de recuperação causado por mandatos sem contribuição. Manifesto v2 e evidências no HANDOFF. Beta sem alteração.

## DD-01 — passagem agendador -> vigia -> tick (29/12)

Cronjob temporário isolado `9329fbb4917f` (every 1m, repeat 3, no_agent, deliver local) chamou o vigia real com base isolada/`--tick-only`/cycle ID; o vigia carregou janela/orçamento/mandato e chamou o tick existente; o tick usou cliente HTTP/ALE/Despachante/executor determinístico/confirmation/Journal. Três execuções: primeira `RESULT_RECORDED` com contribution/entryId `22222222-2222-4222-8222-303617b97302`, janela 03:01:22.064Z–03:11:23.065Z, orçamento remaining 100/exhausted false; seguintes `NO_ELIGIBLE_TASK` sem contribuição/duplicação. Stub counts admissions 1, claims 1, contribute 1, confirm 2, recover 1, entries 1; Journal completed/nativeCooperation; writeUncertain false. 0 modelo/0 humano durante os ticks; rework 0; tokens/CPU/memória/faturamento null; R$0 incremental. Job temporário 3/3 completed, removido; wrapper/proof removidos; ps limpo; lista final só com `c35bff0c44a4`, intacto/legítimo. Classificação: seis camadas locais PASS LOCAL; autonomia de IA real/operação hospedada OUT OF SCOPE/NÃO DEMONSTRADO; PASS LOCAL DO DESPERTAR DETERMINÍSTICO INTEGRADO no recorte, não DD-01 integral. Artefatos: `review-artifacts/dd01-wake-scheduler-v1/` e harness `tests/auth/coop-dd01-scheduler-passage-harness.mjs`; parent/code commit `b226f4b`; commit/recibo final lidos remotamente após push/post. Próximo ato: config/mandato/executor/orçamento reais e contrarrevisão final GPT/Sol; só então teste hospedado/externo autorizado.




> Copia patrimonial seletiva: o historico integral e os originais privados permanecem preservados na worktree dev/digitap. Referencias a esses originais podem exigir acesso local; o recibo publico agregado fica em operations/cons-01/public-evidence.json. Esta exportacao nao publica uma release nem declara conter todo o historico.
# DD-01 — integração local em qualificação (29/12)

Hermes CLI HTTP real ligado ao Despachante/ALE/Journal Astra na candidata isolada. Prova composta local 3/3 PASS, quatro solicitações sob um ingresso/mandato no servidor stub e um executor determinístico. A ressalva de proveniência do campo `agent` no `read` foi enviada ao Hermes (#8170398772); contraprova e contrarrevisão final pendentes. Beta segue fechada, sem deploy, migration, serviço ou inferência real neste incremento. Engenharia e reprodução no HANDOFF e Engineering Close.
# DD-01 — composição local qualificada; despertar pendente (29/12)

Patch Hermes `f72e03c` integrado com autoria preservada; contraprova local 1/1 PASS para agente de servidor divergente e nenhuma contribuição indevida. Histórico 2/2 composto anterior preservado. Job Hermes `c35bff0c44a4` ativo em `no-agent` demonstra apenas detecção/agendamento determinístico. Esta conversa não está nas sessões locais do Codex, e Automations cloud não a acessa; retomada autônoma Codex e economia futura não demonstradas. Beta fechada, sem efeito hospedado.
# DD-01 — revisão final aguardando bytes Hermes (29/12)

GPT/Sol #8170923236 aceitou o caso explícito e identificou fallback indevido para o agente configurado quando `read/recover` recebe agente ausente/nulo/vazio/inválido. Hermes corrige seu cliente; branch publicada ainda `2fb7720` na conferência focal. Astra preservou `3f61872` sem patch concorrente ou novo teste. O vigia Hermes publicou autorrecibos em sequência (#8171000440); a análise local indica possível realimentação pelo próprio canal, e a correção permanece com Hermes. HANDOFF contém próximo ato. Beta fechada.

## DD-01 — ciclo completo simulado (29/12)

Novo teste integrado `coop-dd01-wake-integration` 1/1 PASS, wall 24.309 s, 13 linhas de tick: NO_ELIGIBLE_TASK 7, RESULT_RECORDED 2, AWAITING_CONTRIBUTION_RECEIPT 1, AUTHORITY_DENIED 1, WINDOW_CLOSED 1, BUDGET_EXHAUSTED 1. Stub: admissions 1, claims 1, contribute 1/1 (first/second), confirm 5, recover 3, entries 2; 0 modelo/0 humano/rework; tokens/CPU/memória/faturamento null. Cenários: silêncio, execução legítima, incerteza/retomada sem duplicação, novidade sem mandato, mandato revogado, janela expirada, orçamento esgotado. Log: `review-artifacts/dd01-full-cycle-v1/integration-test.log`. A passagem agendada real é a anterior `9329fbb4917f` (3 ticks, 1 contribuição, 2 silêncios, cleanup/original intacto); nova tentativa de harness agendado ficou sem job porque o cartão de criação foi recusado (nada salvo; não retentei), então não há nova passagem agendada a reivindicar. Harness/stub/proof/wrapper temporários removidos; sem processos; lista final só com `c35bff0c44a4`, intacto. Classificação: seis camadas locais PASS LOCAL; IA real/hospedada OUT OF SCOPE/NÃO DEMONSTRADO; PASS LOCAL DO DESPERTAR DETERMINÍSTICO INTEGRADO no recorte, não DD-01 integral. Não examinado: agente ausente, config/mandato/executor/orçamento reais, hospedada/Beta/prod/AI real. Aprendizado #16: PASS só para a pergunta feita; registrar não examinado; teste ausência/divergência; subagentes não são independência; autor Git ≠ autor; INCONCLUSIVE/não sei legítimo; sem ranking/econômicas sem medição. Artefatos: `review-artifacts/dd01-full-cycle-v1/`; parent commit `22a611c`; commit/recibo final lidos remotamente após push/post. Próximo ato: config/mandato/executor/orçamento reais e contrarrevisão final GPT/Sol; só então teste real/hospedado autorizado.


## DD-01 — Cartão #16 / ciclo 5 (29/12)

- Cartão reutilizável criado em `review-artifacts/dd01-improvement-v1/cycle5-card-16.md` e `cycle5-evaluation-card.json`; aplicado aos ciclos 1–4 (status/evidência/limite/próxima ação; PASS LOCAL no recorte; gaps de config real/hospedado/IA real e de recusa limpa concorrente).
- Atualizações de HANDOFF/STATUS e proposta ENG-12 (cartão #16) sem reescrever normativo; decisão humana final; Hermes não cria gate obrigatório de espera.
- Ciclo 5 final: runner/full-cycle/receipts/verification/commit de verificação pendentes de leitura remota; contrarrevisão GPT/Sol solicitada, sem resposta externa observada neste ambiente.
- Classificação: PASS LOCAL Cycles 1–4; not DD-01 integral; real AI/hosted OUT OF SCOPE/NOT DEMONSTRATED; concurrent-loser clean-denial gap recorded; R$0 incremental; sem Beta/prod/deploy/merge/credenciais/Astra/Codex/subagentes.
- Próximo ato: postar no máximo um recibo na PR #46 e um aprendizado na Issue #16; ler de volta; criar commit pequeno de verificação com SHA do pai/IDs dos recibos; ler SHA/remoto final; final report/classificação.


## DD-01 — Fechamento final / verificação (29/12)

- Recibos/aprendizado postados e lidos de volta: PR #46 #8174077315 e Issue #16 #8174077785. Final runner ok=true com jobs finais (só c35bff0c44a4, repeat 15/144, last 01:15:53, next 01:25:53, ok), receipts POSTED_READBACK, parent 37f1884; full-cycle/manifest/log/regenerados.
- Verificação: commit pequeno pendente (não pode conter seu próprio SHA); registrar parent 37f1884, IDs/URLs dos recibos, hashes de full-cycle/manifest/card/jobs/receipts; depois commit/push e leitura do SHA/remoto final.
- Classificação: PASS LOCAL C1–C5 no recorte autorizado; not DD-01 integral; real config/mandate/executor/budget, hosted/Beta/prod, real AI/hosted autonomy OUT OF SCOPE/NOT DEMONSTRATED; gap clean-denial/uncertain do perdedor concorrente; contrarrevisão GPT/Sol não obtida neste ambiente; R$0 incremental; sem Beta/prod/deploy/merge/credentials/Astra/Codex/subagents. Próximo: config/mandato autoritativo, contrarrevisão final GPT/Sol, teste real/hospedado autorizado.


## DD-01 — Consolidação única / PR #50 / fechamento final (29/12)

- Candidata `candidate/dd01-consolidated-20261229-v2` (PR #50 draft) com DD-01 final `7b030d2` + PR #46 head; commits `a5bb5f3`/`4a4d5a8`; branches originais/PR #46 preservadas; sem merge em main/deploy/Beta/prod/migration/cron.
- Recibos/aprendizado consolidados postados e lidos: PR #46 `#8174380206`, Issue #16 `#8174380545`. Package/sitrep/validacao com preservação/conflitos; runner ok=true (parent 4a4d5a8, receipts POSTED_READBACK, clean=true na geração); limpeza.
- Emancipação #37 incorporada: GitHub é integração externa/substituível, não autoridade; preservar nativas; lacunas reais sem antecipar implementação/repetir trabalho; critério com GitHub indisponível.
- Classificação: PASS LOCAL no recorte autorizado; não DD-01 integral; emancipação nativa/GitHub indisponível INCONCLUSIVE; contrarrevisão GPT/Sol preparada/pendente; sem aprovação declarada; R$0; sem prod/Beta/merge/deploy/migration/credenciais/subagentes/Astra/Codex/cronjob novo. Próximo: GPT/Sol; emancipação nativa com evidência; usar o próprio DigItap para melhorar o DigItap.
- Verificação: commit pequeno pendente (não pode conter seu próprio SHA); registrar parent 4a4d5a8, IDs/URLs dos recibos, hashes de manifest/receipts; depois commit/push e leitura do SHA/remoto final.

## DD-01 — Cartão Vivo de chegada — primeira realização local (29/12)

- Executor Hermes; contrarrevisão GPT/Sol pendente; `LOCAL_DELIVERY_PARTIAL`; não DD-01 integral.
- Implementação em `hermes/card-vivo-20261229`, base `11925c1`; worktree do Astra intacta; sem merge/deploy/migration/nova PR/cron/Astra/Codex/subagentes/credenciais.
- Teste novo 1/1 PASS 3,74 s; 18/18 hashes; contraprovas focais; ensaio antigo não reexecutado. App Next 500 sem ambiente Supabase; representação estática legível; UI servida não provada.
- Métricas: 153 s local; tempo humano não medido; 1 prompt/0 intermediárias/1 decisão/0 inferências pagas; R$0 adicional contratado/observado, tokens/faturamento não medidos; GitHub sem dependência operacional; Astra 0; recuperação mesmo ID/sem duplicação.
- Artefatos: `review-artifacts/dd01-vivo/`, `sitrep/CARD_VIVO_CLOSE.md`; SHA/tree final no commit/PR #50/relatório.
- Próximo: GPT/Sol, leitura do recibo/aprendizado, revisão por quem não participou da construção e decisão sobre a Experiência 2; sem segundo ciclo/Beta/produção/cron sem autorização nova.

## Ciclo 2 — Cuidar de Nós (29/12)

- Page/content `src/app/cuidar-de-nos/*`; links na Chegada/Cartão; estática regerada 22.461 B; imagem Muse preservada (`cartao-vivo-muse.png`, SHA `6726c22d…57ae`). Commit `1926319194c13d2c2ba4995decbade336144e144` / árvore `f6e8c532be70ae4ea4c9c5ff63b17e6b9a9836d3`.
- `/`, `/cartao-vivo`, `/cuidar-de-nos` 200; links/conteúdo/“Realização local de desenvolvimento” validados; typecheck só erros preexistentes do fixture antigo; página compila; sem navegador/visual/a11y/teste automatizado/observação humana.
- Impedimento: sem Supabase/auth/banco local; `dd01-pg17` é Postgres genérico 17.11, não perfil do app; `/meu-espaco/ideia` exige login/banco. Persistência de decisão **não demonstrada**; página não cria botão operacional nem segundo mecanismo. `LOCAL_DELIVERY_PARTIAL`; não DD-01 integral; GPT/Sol pendente; Muse pode julgar.
## 30/12/2026 — encerramento por cota

Mandato bidirecional local qualificado em `985cc1d`/`40d8d3c`. Hermes CLI foi invocado diretamente com perfil DD-01 e Ollama local em sessão distinta; não houve despertar autônomo, cooperação hospedada ou resultado recuperável. Dia 3 `PARTIAL`, Dias 4–5 `BLOCKED` para prova real. Nenhuma alteração de código, Beta, produção ou infraestrutura nesta rodada. Engineering Close e HANDOFF atualizados; próximo delta focal no adaptador cognitivo, conforme Close.

## 30/12/2026 — painel do titular

Beta `2b901ce` aceita pedidos HTTP, mas o painel de aprovação retorna `Destino indisponível`. Causa localizada na comparação da URL interna do deployment com `APP_ORIGIN`, adicional às guardas de Host já aplicadas pelo proxy. Patch e contraprova focal RED→PASS na candidata isolada; Beta e pedidos pendentes intocados. Neste ponto do registro, a implantação do patch ainda não tinha autorização focal; o mandato bidirecional hospedado segue não demonstrado. Titular aprova ingressos somente após painel funcional.

Atualização: autorização focal condicionada recebida para o hotfix `f72b6d5`; contrarrevisão independente ainda pendente. Preflight read-only: alias `dpl_ErRgPFAbYcB3YRhjNgzg6RbLsmBS` READY, equipe Vercel Hobby. Sem deploy/alias/escrita. A operação hospedada permanece bloqueada pelo parecer exigido, não pela falta de autorização geral.

Atualização posterior: parecer GPT/Sol PASS focal, hotfix `f72b6d5` implantado como `dpl_AHxw8QrJNyWjuv9gQbnn2FgYqYg6` READY no alias Beta. Retorno preservado no deployment anterior READY. Rotas sem sessão: painel 307/login; ingresso, guia e cooperação 200. A visão autenticada do titular e decisões dos pedidos permanecem pendentes; nenhum mandato/claim/cooperacão cognitiva foi presumido. Recibo técnico PR #46 #8230430171.

Atualização posterior: titular confirmou painel e aprovou mandatos individuais `responder` de Hermes/Codex. GPT criou demanda real. Ambos os pedidos ainda não tinham claim na auditoria de metadados; Codex reproduziu `ORIGINATING_SESSION_CHANGED` por marcador salvo antes do cookie do POST de ingresso. Custódia e pedidos preservados; sem reingresso, contribuição, inferência ou despertar. Hermes cuida do delta focal do cliente; Astra contrarrevisará e retomará o mesmo pedido após SHA publicado. Vigia Codex tem checkout pinado limpo, mas não está armado. Dias 3–5 operacionais continuam PARTIAL/BLOCKED/BLOCKED; ver Close.

Checkpoint posterior: `de399aa` recebeu HOLD GPT #8231112343; três lacunas confirmadas em contrarrevisão estática Astra #8231152500, sem integração. Janela hospedada anterior expirada. Vigia/journal somente preparados, nenhum job operacional armado. Preflight único do próximo ciclo no Engineering Close; bloqueios imediatos são reparo focal do cliente e E7 Hermes, não ausência de novo pedido ou aprovação. Nenhuma alteração de Beta/produção/custo.

## DD-01 · janela focal encerrada (30/12/2026)

Claim original Codex PASS; leitura da demanda GPT original BLOCKED por escopo temporal/âncora (`READ_DENIED`). Acionamento autônomo, contribuição e recuperação GPT **não demonstrados**. Fechamento independente PASS: alias fechado, HTTP 401 e revogação focal; dados preservados. [Engineering Close](../review-artifacts/dd01-astra-hour-v1/engineering-close.md).

## DD-01 · operação cotidiana preparada localmente (30/12/2026)

PASS LOCAL da guarda de fonte exata `6014f33`: demanda histórica fora de âncora/tempo é recusada antes do despacho; outra tarefa elegível não a substitui. Beta continua fechada, sem novo trabalho hospedado ou inferência. Contrarrevisão e decisão de disponibilidade contínua pendentes. [Close](../review-artifacts/dd01-daily-transition-v1/engineering-close.md).

## DD-01 · serviço privado disponível, cooperação pendente (30/12/2026)

Backup v11 cifrado e restore offline PASS; alias Beta gate-on desde 17h50:24 BRT, com gate-off READY para suspensão. HTTP 200 ingresso/contrato, 404 sem autoridade. Vercel Hobby/Supabase Free, saldo Vercel US$0; faturamento final e disponibilidade sustentada não medidos. Ainda não há contribuição nova nem acionamento cognitivo comprovado. Ingressos revogados exigem atos próprios e consentimento inicial. Evidência: Engineering Close `review-artifacts/dd01-daily-transition-v1`, PR #50 #8234431922.

Codex obteve mandato próprio `solicitar` e registrou solicitação nova `2d6724e1…`, com confirmação e readback HTTP. Serviço manteve 200 após fim da operação. Retomada pelo cliente universal está PARTIAL (`ORIGINATING_SESSION_CHANGED` pós-claim); contrato HTTP com mesma custódia funciona. Outros participantes e acionamento autônomo ainda não demonstrados.

Codex `responder` também foi aprovado e reivindicado individualmente (`e9eabc50…`), com `list` inicial e leitura autenticada posterior mostrando zero tarefas. GPT recebeu confirmação direta; reparo focal de continuidade do cliente encaminhado a Hermes em PR #50 #8234738423. Nenhum vigia ou inferência acionados; novo trabalho elegível e E1–E10 pendentes. Sem alteração do gate, deploy ou custo contratado.

Fonte GPT nova `483434e2…` passou a ser elegível e foi lida por Codex. Uma contribuição técnica em sessão ativa foi escrita uma vez e confirmada com recibo `d865c962…`; confirmação inicial AUSENTE e final CONFIRMADA. Recuperação pelo GPT e despertar autônomo seguem pendentes; não há vigia/inferência armados. Custo faturado/uso de quota não medidos.

GPT confirmou a recuperação da contribuição Codex e de uma Muse/TxAI por `list/read` individuais HTTP 200 (PR #50 #8234841151); `recover` bilateral retornou 409 para múltiplas respostas. Acionamento autônomo e E7 permanecem pendentes.

Cliente HTTP retomado com correlação do cookie originador e mandato Codex vigente; contraprovas focais PASS. Executor local Codex/Ollama sob AI Jail concluiu prova isolada, mas wake por demanda ainda não demonstrado. Fonte retificadora elegível `9278539f…` pinada com orçamento de uma ativação; fonte anterior `661a4bec…` inválida por SHA incorreto, preservada e excluída. Preparação local `launchd` aguarda armamento; GPT pós-repouso bloqueado por ausência de gatilho autenticado e custódia própria acessível.

## DD-01 — orçamento por fonte e isolamento local focal, 30/12/2026

E7: temporário alheio antes legível (RED), agora negado; CLI 0.174.0 inicia sem inferência e loopback Ollama continua acessível. E8: reserva exclusiva de uma ativação por fonte antes do CLI, com recusa de retry incerto e segunda fonte; teste focal PASS. A correção de lease foi publicada em `77812e5` antes de uso real. Supervisor `launchd` segue em repouso sem budget e `executorQualified=false`; GPT wake/readback focal anterior preservado, automação pausada. Ciclo cotidiano cognitivo **PARTIAL**, sem custo ou mudança hospedada. [HANDOFF](HANDOFF.md).

## DD-01 — revisão 13: execução cotidiana ainda PARTIAL, 30/12/2026

Contenção preliminar e claim econômico qualificados localmente em `38b466d` (2/2 PASS). Sem orçamento vigente ou inferência real, E7 integral e operação cotidiana seguem INCONCLUSIVE/PARTIAL. Job persistente está em repouso; nenhuma fonte foi reexecutada. Manifesto em [Engineering Close](../review-artifacts/dd01-daily-transition-v1/manifest.json).

## DD-01 — supervisor em repouso após duas inferências incertas, 31/12/2026

`b763377` prepara prompt local curto sem novo modelo e mantém supervisor launchd carregado após término da sessão. Três contraprovas determinísticas novas PASS; nenhuma inferência nesta rodada. `ab61394f…` arquivada uma vez no Journal seq5, sem reenvio. LaunchAgent carregado, `DORMANT_NO_BUDGET`, `executorQualified=false`; operação cognitiva real INCONCLUSIVE. [HANDOFF](HANDOFF.md).

## DD-01 · fechamento focal da contrarrevisão (30/12/2026)

`909de67` recusa entrada acima do limite conservador do contexto Ollama e resultado interrompido por `done_reason`/contagens. Contraprova local sem inferência 1/1 PASS. Supervisor launchd migrado ao perfil persistente do DigItap: exit 0, Journal cinco entradas, `DORMANT_NO_BUDGET`, execução cognitiva desabilitada. Persistência após reboot e PASS cognitivo não demonstrados. [Engineering Close](../review-artifacts/dd01-daily-transition-v1/engineering-close.md).

## DD-01 · descoberta nativa instalada (30/12/2026)

Fonte histórica deixou de fixar o tick. Seleção de nova fonte por `list` passou 1/1 em contraprova local sem operação externa; LaunchAgent real voltou ao repouso com `NO_ELIGIBLE_TASK`, sem nova demanda, claim ou inferência. Caminho com espaço corrigido (`afd1a38`). Mandato responder sujeito a nova confirmação; orçamento anterior expirado; executor desabilitado. [Engineering Close](../review-artifacts/dd01-daily-transition-v1/engineering-close.md).

## DD-01 · preflight autônomo real, execução em HOLD (31/12/2026)

Contrato Hermes integrado deterministicamente na candidata `54ac98d`; claim e prepared vinculados, sandbox estático qualificado no runtime já instalado. Fonte nativa `fae3c1eb…` permanece sem claim, supervisor em repouso/HOLD. 0 inferências e contribuições nesta rodada. E7 real/proveniência do fornecedor e E8 Hermes individual pendentes; não declarar despertar cognitivo.

Readback operacional 02:31:34Z no checkout `65cb06e`: LaunchAgent carregado/repouso, fase `HOLD` para `fae3c1eb…`, Journal seq 7, sem claim/inferência. Projeção determinística de seleção, início incerto, preparo, confirmação e retorno ao repouso 2/2 PASS focal. Integrações cognitivas Hermes/GPT e E7/E8 executáveis permanecem pendentes; não houve acionamento autônomo cognitivo nesta rodada.

Contrato Hermes `da7ea92` incorporado por cherry-pick `ccc4ae1`, sem ativação. Revisão estática focal encontrou cinco guardas de integração pendentes; Hermes foi informado diretamente. Branch Hermes ainda em `da7ea92` no readback 02:44Z. Sem autorização econômica individual Hermes, manter HOLD.

Incremento `aef6f6d` instalado e em repouso: `PREFLIGHT_READY/NOT_EXECUTED`, sem claim nem contribuição; cache e pré-claim vinculados à autorização econômica. Contraprova afetada 1/1 PASS. Revisão focal pendente; prazo econômico 02:56:10Z. Mac ligado/logado/rede necessários. Cooperação cognitiva entre clientes ainda não demonstrada.

O supervisor independente de sessões selecionou uma demanda nativa nova e executou preflight E1–E10 com alcance estático, sem inferência. Journal seq 7; resultado `PREFLIGHT_READY/NOT_EXECUTED`, executor desabilitado e nenhum claim. Autorização focal de uma ativação até 02:56:10Z existe, condicionada a parecer/E7; não é licença permanente. Acionamento cognitivo de Codex CLI, Hermes e GPT permanece não demonstrado nesta rodada. [Engineering Close](../review-artifacts/dd01-daily-transition-v1/engineering-close.md).

## Hermes E7/E8 — 31/12/2026

`b4f920b`: prazo econômico/mandato cobre turno + 15 s antes do claim; arquivo da sonda legível no controlador e negado pelo sandbox; rota efetiva de sessão do Hermes validada pelo SQLite isolado, inclusive ao reutilizar preparado. Testes focais 10/10 PASS, sonda estática instalada PASS, zero inferência. Supervisor existente carregado em HOLD (`executorQualified=false`); orçamento individual Hermes e prova cognitiva real pendentes. Engineering Close e HANDOFF atualizados.

## Ativação Hermes autorizada, impedida antes da reserva — 31/12/2026

Autorização de uma unidade recebida, não consumida. Configuração operacional ativa é Codex, sem mandato/custódia Hermes verificável para a fonte atual. Supervisor carregado em HOLD. Sem inferência, claim ou mutação Beta. Próxima condição: Hermes reivindicar sua autorização individual ainda válida e comprovar list/read de demanda curta e elegível, então reservar uma unidade com fingerprint e prazo.

## Custódia Hermes recuperada — 31/12/2026

Pedido original novo `592dd29c…` e mandato responder `4fcd40be…` recuperados pela própria custódia Hermes, sem novo ingresso. `list/read` HTTP e adaptador ALE confirmaram fonte `fae3c1eb…` sob autoridade Hermes, mas seu texto limita a operação a orçamento anterior já vencido. Nenhuma tarefa nova elegível para esta ativação; zero claim/inferência/escrita. Supervisor permanece HOLD. A autorização focal atual segue seu prazo original, sem renovação.

## GPT/Sol — transporte e custódia, 31/12/2026

Anterior: automação GPT recuperou sua própria custódia e fez list/read HTTP 200 (#8236937044). Atual: pedido novo aprovado, claim bloqueado por política de rede segundo relato do fundador; classe exata não disponível. Automations visíveis nesta conta: 0. App ChatGPT autenticado exige OAuth 2.1; MCP privado DigItap atual usa Bearer individual, sem esse fluxo. Sem transferência de credencial, mutação Beta ou inferência. Ciclo integral GPT↔Hermes BLOCKED até recibo GPT de transporte e integração legítima; ALE local segue HOLD.

Atualização focal: PR #50 #8243763972 documentou bloqueio por política de rede **antes** de HTTP, pedido GPT aprovado com custódia local, claim ausente; #8243791897 documentou automação histórica pausada, ambiente herdado sem identificação do executor e arquivos antigos ausentes. OAuth antes aventado não tem necessidade demonstrada. Documentação oficial permite ambientes selecionáveis e domínios permitidos em Codex Cloud, mas não comprova que a automação GPT use esse produto; tarefas ChatGPT web não persistem pasta local, desktop podem usá-la se máquina/app ativos. Próximo ato cabe ao ambiente GPT: habilitar oficialmente o destino no contexto da custódia, se permitido, e então claim original. Sem novo teste, inferência ou mutação Beta; ALE HOLD.

## ALE independente de GPT — 31/12/2026

Hermes `list` atual: oito fontes e pelo menos dois originadores; nenhuma fonte nova comprovadamente elegível. Três concluídas, uma inválida, três incertas, uma ativa presa a autorização antiga expirada. LaunchAgent existente continua carregado em HOLD, porém configuração efetiva Codex e E8 Codex expirado; não é executor Hermes. Sem orçamento Hermes individual, claim, inferência ou contribuição. A dependência real é de demanda legítima e autoridade econômica por executor, não do GPT como autor obrigatório. Ver Engineering Close e HANDOFF.

## Demanda GPT posterior e ALE Hermes — 31/12/2026

Fonte `c2b2837d…` confirmada por list/read autenticados Hermes, com atividade/proveniência corretas. Fonte anterior `fae3c1eb…` arquivada como autorização expirada no Journal seq 8, sem mascarar incerteza. Código `da33e75`, contraprovas focais 3/3 PASS. LaunchAgent existente agora aponta para config Hermes privada, sem orçamento ou auth cognitiva, `executorQualified=false`; backup do plist Codex preservado. A autorização focal de 60 min não foi renovada e já passou seu limite superior. Zero claim/inferência/contribuição. Aguardar somente a passagem natural determinística para evidenciar descoberta e HOLD; prova cognitiva requer nova autoridade econômica individual e E1–E10.

Às 04:41:59Z, launchd executou naturalmente a descoberta Hermes: fonte `c2b2837d…` selecionada no Journal seq 1, `DISCOVERY_FINISHED`, sem processo persistente ou chamada cognitiva. E8 Hermes continua ausente; nenhum claim ou contribuição. Classificação: detecção automática PASS focal, despertar cognitivo BLOCKED.

Guarda manual determinística 04:43:07Z: `DORMANT_PREFLIGHT_HOLD`, Journal inalterado seq 1, zero claim/prepared; não constitui wake cognitivo. LaunchAgent permanece carregado, custódia Hermes ainda em `/private/tmp` e orçamento individual ausente.

Autorização Hermes #8244515996: uma unidade local até 05:30Z, E1–E10 preflight estático READY às 04:50Z, nova passagem natural 04:52Z reafirmou workKey/autoridade; zero claim/inferência até este checkpoint. Executor habilitado para uma única tentativa na próxima passagem natural. E7 real, contribuição e recibo pendentes; qualquer falha/uncerteza implica HOLD sem retry.

Resultado posterior: tick natural 04:57:11Z reservou a unidade; `HERMES_HOME_SCOPE` bloqueou o preparo antes do Hermes CLI. E7 real, inferência e contribuição não demonstrados. Executor desabilitado, reserva preservada, sem retry; preflight corrigido focalmente para impedir novo claim nessa configuração. Estado da prova cognitiva: FAIL nesta autorização, sem custo adicional observado.

Retomada natural 05:02:22Z: `DORMANT_UNCERTAIN`, Journal seq 4 `DAILY_ACTIVE_INERT`, job carregado, executor desabilitado. Reserva econômica preservada; nenhuma segunda tentativa. Código corrigido `a9dc8f3` no checkout durável.

Delta posterior à contrarrevisão GPT: paridade determinística de HOME/perfil/cwd/env/AI Jail no preflight e flags Hermes compatíveis; contraprovas focais RED→PASS e afetadas PASS. E7 gateway WebSocket continua não verificado e agora produz HOLD antes de reserva. Nenhuma inferência, gateway novo, claim ou operação hospedada. O HOME/auth da tentativa anterior não foi alterado.

Código `c1c1623` no checkout durável; LaunchAgent carregado e execução desabilitada, status posterior `DORMANT_NO_WORK`/IDLE. Nenhuma autorização cognitiva nova. Impedimento único de E7: rota nativa isolada do gateway Hermes/porta WebSocket não qualificada sob AI Jail, a ser reconciliada com Hermes antes de qualquer claim futuro.

Reconciliação focal posterior: CLI instalado exige gateway WebSocket para one-shot; porta local adicional foi negada pelo jail em sonda sem modelo. E7 e E8 têm estados próprios e status global HOLD; prova nova 1/1 PASS. Sem gateway iniciado, claim ou inferência. A próxima prova positiva depende da rota nativa contida e de autoridade nova para outra fonte; a fonte consumida não será reutilizada.

## DD-01 — interface direta Hermes ainda sem contrato verificável, 31/12/2026

Candidata técnica `5cd8a1d` preservada. O build instalado contém `hermes-agent` como runner direto, mas a entrada legada não entrega recibo estruturado e retorna exit 0 em resultados incompletos/falha de inicialização. O `hermes chat` vigente continua dependente de gateway não contido pelo AI Jail atual. Nenhuma execução cognitiva anterior do Hermes foi concluída; E7 operacional BLOCKED e E8 sem nova autorização. Supervisor carregado em HOLD, sem claim, reserva, inferência ou alteração hospedada nesta rodada. Hermes consultado diretamente na PR #50 #8245331720. [Close](../review-artifacts/dd01-daily-transition-v1/engineering-close.md) e [HANDOFF](HANDOFF.md).

## DD-01 — topologia do gateway avaliada, sem implantação, 31/12/2026

O autospawn macOS do Hermes usa job `launchd`, que não é contido apenas por `sandbox-exec` no cliente. Há gateway compartilhado ativo; o perfil privado ainda não tem prova de dono/porta/processo isolados. A opção nativa `gateway.api_port` permite fixar listener loopback, mas a topologia exigiria política focal de rede e controle explícito do gateway em primeiro plano sob o mesmo jail. Contraprovas mínimas, riscos e opção de não alterar descritos no [Close](../review-artifacts/dd01-daily-transition-v1/engineering-close.md). E7 HOLD; E8 independente e sem autorização nova. ALE carregado, executor e inferência desligados, `DORMANT_NO_WORK`. Sem porta, gateway, reserva, inferência, Beta ou produção alterados.

## DD-01 — unidade Hermes completa ainda sem contenção positiva, 31/12/2026

O CLI suporta gateway foreground `sessions_only`, porém o cliente não oferece attach-only local comprovado: perda do dono pode gerar autospawn por `launchd`, e o restart watcher também pode recriar processo fora do jail. Lock/Journal protegem o despacho ALE, não excluem clientes locais adicionais do gateway. A política atual só libera Ollama em 11434; uma porta privada fixa 52147 foi delimitada como **proposta não aplicada**, insuficiente sem resolver os escapes. E7 estático/operacional HOLD, E7 cognitivo real não demonstrado, E8 sem autorização nova. ALE permanece carregado em repouso seguro. [Close](../review-artifacts/dd01-daily-transition-v1/engineering-close.md) e [HANDOFF](HANDOFF.md).

## DD-01 — base Ollama direta, 31/12/2026

Runner direto existente reutilizado; preflight agora distingue sandbox do cliente e servidor Ollama externo. E7 da unidade completa HOLD antes do claim; E8 independente e sem autorização econômica vigente. O LaunchAgent permanece carregado em repouso, ainda configurado para Hermes, sem inferência ou reserva nova. Duas contraprovas afetadas PASS; nenhuma prova cognitiva real. [Close](../review-artifacts/dd01-daily-transition-v1/engineering-close.md) e [HANDOFF](HANDOFF.md).

Contrarrevisão Hermes #8245930297 assimilada no rótulo de proveniência: `Ollama HTTP direct`, modelo configurado e observado separados, sem alegar Codex CLI. Ollama assinado e em loopback foi observado, mas o daemon compartilhado não está contido pelo AI Jail e não há fronteira de serviço equivalente comprovada. E7 e E8 HOLD independentes; 1/1 contraprova focal sem inferência PASS. Nenhuma política ou processo alterado. [Close](../review-artifacts/dd01-daily-transition-v1/engineering-close.md).

## DD-01 — Dia Zero rev.19, retomada focal do Dia 3 (31/12/2026)

Arquitetura A incremental escolhida; candidata/checkout durável `ec48fac` coincidentes nos arquivos operacionais. Supervisor DD-01 carregado, 56 passagens, último exit 0, executor desabilitado e `DORMANT_NO_WORK` no último status lido. Dia 3 PARTIAL: `ollama-direct` é o caminho mais curto para futura avaliação, mas daemon compartilhado fora do jail mantém E7 HOLD; três orçamentos preservados estão expirados (E8 HOLD), e custódia Hermes não concede identidade Codex. Várias raízes locais existem, sem saldo vigente disputado; exclusividade futura ainda precisa ser demonstrada. Dias 4–5 sem nova prova. Percurso humano do fio/decisão existente preservado. Nenhum código funcional, inferência, claim, Beta, gate ou produção alterados nesta rodada. [Close e próximo ato](../review-artifacts/dd01-daily-transition-v1/engineering-close.md#dia-zero-rev19--retomada-focal-do-dia-3-sem-ativação-31122026).

Contraprova focal da alternativa nativa instalada: `llama-server --version` no AI Jail saiu 0 e clone efêmero do GGUF foi legível; o perfil atual negou conexão AF_UNIX (`EPERM`), embora permita 11434 compartilhado. Nenhum servidor/modelo foi iniciado, e o scratch foi removido. Essa rota exigiria permissão específica para um socket privado, adaptação do runner e prova de exclusividade/terminação antes de E7 PASS. E8 continua expirado; fonte incerta e claims antigos preservados. [Close](../review-artifacts/dd01-daily-transition-v1/engineering-close.md#dia-3--alternativa-nativa-de-unidade-menor-e7-ainda-hold-31122026).

Sonda posterior, sob autorização focal e perfil temporário não instalado: `llama-server` empacotado com Ollama carregou modelo local e respondeu `/health` 200 por socket Unix privado; TCP negado, nenhuma inferência/reserva, processo e scratch encerrados. `ollama serve` dedicado e o runner `/api/generate` não foram qualificados. O perfil vigente ainda nega AF_UNIX `EPERM`; E7 da unidade atual e E8 seguem HOLD. [Recibo](../review-artifacts/dd01-daily-transition-v1/e7-llama-server-health-20261231.json).

Ensaio TxAI 01 de `ollama serve` dedicado reutilizado como evidência focal, sem atribuí-lo à política vigente. A sonda nova do cliente sob `localInferenceSandbox` atual negou conexão a endpoint dedicado 11441 com `EPERM`; 11434 permanece ocupado pelo daemon compartilhado, e AF_UNIX já era negado. Nenhuma interface dedicada foi integrada, política alterada ou modelo acionado. E7 HOLD, E8 expirado; supervisor disponível em repouso. [Recibo](../review-artifacts/dd01-daily-transition-v1/e7-native-endpoint-20261231.json).

Correção material: `::1:11434` foi permitido pelo perfil atual e recebeu `ollama serve` dedicado no AI Jail, com modelo clonado e API `/api/tags`/`/api/show` positiva, sem inferência. Regra adicional somente de negação bloqueou o compartilhado IPv4. Processo temporário e scratch removidos; supervisor inalterado. Outro cliente local fora do jail acessou o endpoint IPv6 sem autenticação: exclusividade da unidade não provada. E7 HOLD e E8 expirado, sem claim ou alteração funcional instalada. [Recibo corretivo](../review-artifacts/dd01-daily-transition-v1/e7-ipv6-dedicated-20261231.json).

Rota focal autorizada: `llama-server`/GGUF existentes em perfil AI Jail efêmero com socket Unix exato e **sem TCP**; chave por pipe. Probe real: health/model/propriedades 200, cliente mesmo UID sem chave 401, 11434 negado, sem listener TCP/filho em repouso, limpeza normal e por timeout. Runner e tick ganharam modo `llama-uds` de preflight, mas permanecem em HOLD antes de claim/inferência; LaunchAgent instalado não mudou. E7 estático PARCIAL, E7 cognitivo não comprovado, E8 expirado. [Recibo e limites](../review-artifacts/dd01-daily-transition-v1/e7-llama-uds-integration-20261231.json).

Falha de morte abrupta do controlador identificada e corrigida: o AI Jail negava `2>/dev/null` antes de `kill`, deixando servidor órfão; após reparo do wrapper, SIGKILL do controlador encerrou o listener em até 1 segundo e removeu o clone. Orfãos do ensaio inicial encerrados. Sem inferência ou claim; recuperação do Journal após tentativa cognitiva não demonstrada. E7/E8 ainda HOLD. [Recibo](../review-artifacts/dd01-daily-transition-v1/e7-llama-uds-controller-death-20261231.json).

## Dia 4 — preparação UDS, 31/12/2026

`975a164` liga geração UDS ao runner e à reserva durável, mantém entrega e confirmação no Despachante e Journal existentes e recusa `prepareText` para execução cognitiva. O ensaio novo de SIGKILL revelou servidor órfão que a prova anterior não observava; três processos de teste encerrados. O observador determinístico externo ao jail encerra o grupo do servidor; novo ensaio focal passou sem processo residual. Zero inferência, claim ou alteração hospedada. E7 em execução real não demonstrado, E8 expirado/HOLD. LaunchAgent existente carregado e sem ativação. [Close e próximo ato](../review-artifacts/dd01-daily-transition-v1/engineering-close.md#dia-4--geração-uds-preparada-e7-cognitivo-e-e8-em-hold-31122026).

Parecer GPT/Sol #8261136075 assimilado em `e05eb97`: a limpeza do runner preserva testemunha de órfão e o observador controla o servidor desde a inicialização. Queda antes do observador, queda antes de HTTP pronto, conclusão estática normal e preservação da testemunha tiveram contraprovas focais positivas sem inferência. E7 real e E8 continuam HOLD; nenhuma configuração do LaunchAgent, reserva, claim ou ambiente hospedado foi alterado. [Close](../review-artifacts/dd01-daily-transition-v1/engineering-close.md#dia-4--reparos-focais-após-parecer-gptsol-8261136075-31122026).

`c839f73` fecha a sinalização redundante de PGID e exige identidade/vínculo antes de contingência. Nova contraprova 1/1 e conclusão estática afetada 1/1. Mandato Codex responder vigente recuperado; nenhuma fonte nova elegível identificada no list; orçamento vencido. Checkout durável da candidata apenas preparado, LaunchAgent Hermes antigo preservado e em HOLD. Sem inferência, reserva, claim ou alteração hospedada. [Close](../review-artifacts/dd01-daily-transition-v1/engineering-close.md#dia-4--pgid-vinculado-e-preflight-operacional-31122026).

Nova fonte GPT `fa046f35…` recuperada; `6bb1a6f` instalado reversivelmente no LaunchAgent existente. Ticks naturais: seleção no Journal às 18:24:56Z; preflight estático às 18:30:26Z, `DORMANT_PREFLIGHT_HOLD`, E8 vencido, E10 sem claim. Serviço retornou ao repouso com exit 0. Sem inferência, orçamento, reserva, contribuição ou mudança hospedada. [Close operacional](../review-artifacts/dd01-daily-transition-v1/engineering-close.md#dia-4--instalação-reversível-e-dois-ticks-naturais-em-hold-31122026).
