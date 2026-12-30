# Engineering Close — DD-01 Cartão Vivo de Chegada (29/12/2026)

## Dia 2 — preflight hospedado condicionado, 30 dez 2026 10h16 BRT

Autorização focal do fundador [PR #46 #8221800589](https://github.com/MMaia-jr/digitap/pull/46#issuecomment-8221800589) para **implantar exatamente `2b901ce` após contrarrevisão e preflight**, sem gate, migração ou produção. Hermes foi consultado diretamente na [PR #50 #8222046725](https://github.com/MMaia-jr/digitap/pull/50#issuecomment-8222046725); parecer ainda não observado às 10h16 BRT. Nenhum deployment foi iniciado.

Preflight read-only: worktree de implantação isolada `/private/tmp/digitap-beta-dia2-2b901ce` limpa e fixada em `2b901ce71ba5e2230d9d2eabe43d0e9fbc1185ea`; diff de código contra `bfb007f` somente rota de fio, consulta da decisão no serviço e apresentação do fato histórico. Vercel projeto Beta `prj_4VYoWBzr1DrF52gD67qTxzL1Lcma`; alias canônico em `dpl_2VgiM5EqZFiHb7CKjWVaLznmUqog` READY, SHA `bfb007f`, preservável como retorno por alias. Team `digitap` no plano Hobby ativo, balance due USD 0. Supabase Beta `looaneeqzxikneophzlv` ACTIVE_HEALTHY, organização Free; leitura agregada da atividade: 47 registros, 2 decisões, sem conteúdo privado lido. `DIGITAP_AGENT_COOP_PILOT` ausente das variáveis do projeto; GET anônimo de fio e ingresso ambos 401. Sem DDL ou escrita de dados, o backup v10 antigo permanece apenas referência histórica e não será restaurado sobre registros atuais. Gasto final e consumo de cota hospedada ainda não medidos; não houve serviço contratado.

Condição de retomada: parecer focal favorável sobre os bytes `2b901ce`; então usar apenas o projeto Beta e `--skip-domain`, conferir deployment READY/SHA e atribuir alias com retorno ao ID acima preparado. A decisão real é ato do titular na conversa da atividade; após ela, comprovar leitura com sessão autenticada nova, ID/autoria/ordem/vínculo e recarga. Sem esse ato, Dia 2 não é PASS. Não usar sessão humana ou credencial administrativa para simular a leitura. Até o parecer, preservar a Beta atual e o gate desligado.

## MVP Dia 2–5 — continuidade da decisão e limites de acionamento, 30 dez 2026 09h47 BRT

**Orientação:** [GPT/Sol #8221220331](https://github.com/MMaia-jr/digitap/pull/50#issuecomment-8221220331). A primeira lacuna de prova era unir uma escolha escrita na atividade à leitura por um cliente reconstruído. Reutilizados `createProjectDiscussion.send/recover/read`, `ProjectDiscussionComposer`, o filtro `latestOwnActivityDecision` do incremento anterior e as contraprovas ASTRA de continuidade e isolamento. Nenhum novo armazenamento, interface, dependência ou operação hospedada.

**Contraprova focal nova:** `1e0ca16` acrescenta um caso sintético em `tests/auth/group-discussion.test.ts`: decisão `kind='decisao'` vinculada à atividade, serviço reconstruído, mesmo ID/texto/ordem retornados sob conta e sujeito do titular, zero `insert` na segunda sessão. Vitest seletivo 1/1 PASS (9 casos do arquivo não executados); ESLint focal e `tsc --noEmit` PASS. Hash SHA-256 do teste `497cc95ec00e3eaafa647e4470509642aaa76c8292e373cee4a15c2e2ff4c44e`. Isto é fixture de serviço, não escrita real do titular nem leitura HTTP autenticada. O teste PostgreSQL anterior `tests/integration/project-discussion.database.test.ts` cobre decisão de projeto vinculada à atividade e, em outro caso, recuperação de contribuição de grupo após nova sessão; não comprova a combinação específica de decisão de grupo e nova sessão. A qualificação ASTRA em `tests/integration/coop-browser-admission.database.test.ts` cobre par histórico selecionado por outro cliente com mandato individual e negativa após revogação. Preservados sem reexecução.

**Distinções:** a decisão `kind='decisao'` na conversa é privada ao grupo, mas compartilhada com seus membros; a avaliação pessoal em `ideias_privadas`/`ideia_decisoes_revisoes` tem escopo diferente e não possui vínculo estrutural à atividade existente. `atividade_decisoes_origem` é fotografia da ideia na criação, não histórico de decisões posteriores. Não copiar a avaliação pessoal para a conversa nem inferir uma pendência a partir da última decisão. Dia 2 permanece parcial até uma escolha real do titular ser confirmada e relida no contexto autorizado.

**Dias 3–5:** `daily_source_allowed` mantém `tipo='decisao'` fora da fila de trabalho; consentimento/decisão não é solicitação de executor. ALE/Despachante e Journal têm prova local determinística anterior, mas o Hermes real segue `HERMES_PROFILE_ROUTING_UNVERIFIED`; perfil servido não comprova sessão isolada nem orçamento gratuito. Nenhum mandato hospedado novo ou tarefa elegível foi criado nesta rodada. A recuperação entre clientes do conteúdo compartilhado possui prova local ASTRA anterior, mas não foi repetida nem demonstrada agora na atividade hospedada. Sem sessão e autoridade legítimas, não acionar IA, reenviar operação incerta ou alegar autonomia.

**ENGs aplicadas:** 01 (reúso da conversa e contratos ASTRA), 02/05 (identidade, grupo e finalidade separados), 08 (contraprova focal) e 12 (uma execução seletiva, sem serviço novo). ENGs não pertinentes não foram acionadas. Próximo ato legítimo independente: contrarrevisão focal de Hermes/TxAI 02; para prova real dos Dias 2–5, confirmar o percurso de decisão do titular e resolver o roteamento/economia do executor antes de qualquer acionamento. Custo adicional observado R$0; tokens e tempo humano não medidos. Nenhuma nova memória é necessária: o aprendizado já está neste Close e nos contratos existentes.

## Dia 1 — decisão da atividade e reconciliação da candidata, 30 dez 2026 09h12 BRT

**Estado:** incremento local qualificado, ainda não homologado na Beta. A branch Astra incorporou os commits publicados de GPT Work `b27bb18` e `bfb007f`, reaplicados como `0825e86` e `2c7150d`. A última versão hospedada reportada é `bfb007f`; seu aceite humano permanece pendente. Nenhum deploy, migração, mudança de dados ou gate de agentes nesta rodada.

**Problema e reúso:** o fio já lia comentários da atividade, mas não recuperava explicitamente a última decisão do titular. O compositor existente já permite `kind='decisao'` com `activityId`, autenticação, escopo de grupo, idempotência, persistência e recuperação; a Beta contém duas decisões históricas do titular estruturalmente vinculadas à atividade real. A consulta nova filtra grupo, atividade, tipo, conta e sujeito do titular, ordena pela coluna numérica e retorna apenas o último registro. A rota privada exige o mesmo proprietário, projeto, atividade e perímetro Beta. A tela conserva o estado de publicação de `bfb007f` e mostra a decisão como fato passado com referência exata, sem deduzir nova pendência. A avaliação privada local antiga não foi copiada para a conversa do grupo.

**Verificação:** testes focais de rota, serviço, componente e regra de publicação: 25 PASS nos 3 arquivos executados; `tsc --noEmit`, ESLint focal e build Webpack PASS. O build Turbopack padrão não resolveu `next/package.json` porque `node_modules` é um symlink para fora da worktree; sem instalação nova, Webpack compilou. Consulta apenas de leitura à Beta confirmou dois registros `tipo='decisao'` vinculados à atividade e autoria do titular, o mais recente de ordem 9. Essa consulta administrativa não prova leitura autenticada pela rota nova. As provas anteriores foram preservadas, sem bateria geral.

**Integridade:** `eff0b9e` implementa recuperação da decisão; `0825e86` e `2c7150d` preservam as entregas posteriores. SHA-256 dos bytes finais: `service.server.ts` `ed66b7151080ee91dfd24e5df7ff7d48a4324f8232550885d0b21b01cacea5df`; rota `caf6eea825668891c1b2983400e417f2cfc0c1193cb5b4c134772ef1bfefc4bd`; componente `c6a587de19c6b61515b637d9c1d4d31c46dcfdcf099ea5ac01162ec4eafe02c7`. A mudança não concede mandato nem altera escrita ou disponibilidade de agentes.

**Limites e próximo ato:** contrarrevisão focal de Hermes e exame funcional de TxAI 02; qualquer atualização hospedada requer decisão específica. Demonstrar leitura autenticada e recarga na Beta antes de declarar Dia 1 aceito. `HERMES_PROFILE_ROUTING_UNVERIFIED` permanece. O vigia local da PR #50 foi interrompido após falhar em reconhecer o cabeçalho real do parecer GPT. Não houve novo despertar cognitivo ou recuperação cruzada nesta rodada. Aprendizado ENG-01/02/12: decisão histórica e obrigação presente são fatos diferentes; usar a estrutura persistida evita inventar estado e reescrever o mecanismo de decisão.

## Dia 1 — ordenação numérica e clareza Beta, 29 dez 2026 13h05 BRT

**Estado:** candidata funcional `7f806ef98a7a211e88b80d53509910cc75e613e4` publicada e deployment Beta `dpl_GTaL5XxHKF1RujAurW4a3sPdopvJ` READY no alias canônico. Avaliação humana desta versão e contrarrevisões Hermes/TxAI 02 **PENDENTES**; não é aceite do Dia 1.

**Ressalva e RED:** `discussion.read` fazia `ordem::text as ordem` e `order by ordem desc`, de modo que o alias textual podia determinar a janela de 51 linhas. A contraprova nova de qualificação de SQL/paginação falhou no estado anterior pela ausência de ordenação na coluna numérica. Não reexecutei o lote anterior de discussão. O ajuste único usa `order by ${table}.ordem desc limit 51`, mantendo a representação textual, o filtro numérico do cursor e a fronteira existente. Contraprova PASS 1/1; PostgreSQL 17 descartável confirmou 12,11,10,9 e página 11..60 para LIMIT 50, sem escrever dados reais.

**Clareza:** aproveitei a crítica TxAI 02 da Issue #16 #8191134887 e a autorização #8191161030. A retomada dinâmica precede o registro histórico; título/estado legível, último registro em frase curta, cartão de decisão honestamente não confirmada, registros em cartões de conversa, fontes/IDs/versão sob detalhes fechados. A avaliação privada da entrega local foi rotulada como separada e recolhida; nenhuma decisão ou vínculo foi inventado. Acesso, dados e rota HTTP permanecem os anteriores. Testes focais de interface 3/3 PASS, TypeScript e ESLint focal PASS, build Webpack PASS.

**Integridade:** tree funcional `6e499816e1639409c79a28a6713750bfe210db3e`. SHA-256: `service.server.ts` `fd0ebcb76081d289413cfcdc65a6d03fcadbeab9fe09f9173316d306015765f9`; `CuidarActivityThread.tsx` `3fddcf951ce026ee1979fa05e24ac42ceb86a88daed65ade618df8294310b22c`; módulo CSS `bd16ae08249b04a94d64bd82f4e79eefd88eaa7d7fdfe4c48e76d2288479b71e`; página `d36bd6789303afede35d2bbe2377164d602b1937dc2a1f21f8d3ac85a960f481`; testes `6d7d9a53414690477b37d8e794539de993edca504dcd260a3fdbfa06b9b8650a` e `64a5b0a525d593f94feae27497b7730e3cc586a6b1e986c0c226e05f393f108d`.

**Hospedagem e segurança:** alias antigo `dpl_BkQjH647Sf7of2bzfurwQQLAthdk` preservado para retorno; nenhum DDL, migration, escrita de dados, mudança de produção ou gate de agente. Smoke novo: `/login` 200, `/cuidar-de-nos` 307 para login, `/api/cuidar-de-nos/fio` e `/api/beta/coop-ingress` 401 sem sessão; `private, no-store`, `nosniff`, frame DENY. Fonte/atividade e 47 registros já existentes preservados. Mesmos planos Hobby/Free, R$0 de serviço novo; faturamento final, consumo e utilidade humana desta versão `null` até observação.

**Aprendizado e próximo ato:** `ORDER BY` em nome igual ao alias de saída deve qualificar a coluna numérica antes de `LIMIT`; caso contrário, a UI pode chamar de último um registro errado. Proveniência auditável fica acessível sem dominar a primeira leitura; decisão não vinculada aparece como incerta, sem botão de aceite artificial. Solicitar revisão focal dos bytes ao Hermes e exame humano de 10 segundos ao TxAI 02/Marcos. Se surgir regressão material, retornar alias ao deployment anterior sem restaurar banco.

## Dia 1 — homologação Beta focal, 29 dez 2026 12h31 BRT

**Avaliação posterior do titular:** Marcos entrou na Beta e confirmou que viu a atividade, o último registro e as fontes com IDs. Relatou que a experiência continua confusa e que Muse contribuirá para melhorar UI/UX. A resposta não individualizou uma decisão concreta; não há evidência suficiente para declarar esse terceiro quesito resolvido. Classificação: leitura autenticada e origem observadas pelo titular; utilidade e clareza **PARCIAIS**. DD-01/Dia 1 ainda não aceitos integralmente.

**Estado:** deployment técnico READY e alias Beta ativo; avaliação humana autenticada **PARTIAL**. O deployment `dpl_BkQjH647Sf7of2bzfurwQQLAthdk` serve a candidata `2418382735178b7e1479eeb21e7b6fce0400c242` em `beta-homolog.digitap.com.br`. Retorno por alias ao deployment fechado `dpl_9fuR4y2yA9MyT6Dazm1C2gb117RR` preparado. Produção intocada; nenhuma migration ou escrita de dados nesta entrega.

**Pré-requisitos e execução:** atividade, projeto, grupo e titular foram reconciliados por IDs estruturados no watchdog existente e leitura agregada da Beta; 47 registros vinculados estavam preservados antes do deploy. O backup v10 é restaurável apenas para seu tempo e antecede esses registros; não foi restaurado. IPv6 direto indisponível, então a mudança foi exclusivamente código de leitura com retorno pelo alias. Vercel Hobby e Supabase Free ativos; saldo devido/vencido observado USD 0, custo final `null`. `DIGITAP_COOP_BROWSER_SCOPE` foi configurado como variável sensível do projeto Beta para o escopo exato; o gate de agentes não foi habilitado.

**Evidência hospedada sem sessão:** inspeção do alias retornou o deployment novo READY. `GET /login` = 200; `GET /cuidar-de-nos` = 307 para `/login?continuar=%2Fcuidar-de-nos`; `GET /api/cuidar-de-nos/fio` = 401 com `Cache-Control: private, no-store`, `X-Content-Type-Options: nosniff` e `X-Frame-Options: DENY`; `GET /api/beta/coop-ingress` = 401. A URL direta do deployment retornou 421 pela guarda de host canônico. Estes resultados verificam fronteiras públicas, não comprovam que o titular vê conteúdo correto após login.

**Próximo portão:** melhorar a compreensão da página com Muse e verificar se existe decisão concreta estruturadamente vinculada; caso contrário, declarar a lacuna. A revisão focal do Hermes foi solicitada na PR #50; o parecer #8190544789 examinou principalmente bytes anteriores e ressalvas do perfil Hermes, sem qualificar o conteúdo autenticado deste deployment. Não declarar Dia 1 concluído apenas pela aparição da página.

## Dia 1 — retomada humana híbrida, 29 dez 2026

**Estado:** `LOCAL QUALIFIED / BETA PENDING`, não Dia 1 aceito. A orientação posterior do fundador autorizou Beta online como ambiente de homologação humana, preservando produção e R$0 adicional. A candidata `9430995` não foi revertida; código focal em `62a3a74`, `573de52`, `7888c98`, `42a9a39`, `6f59509`. Hermes permanece responsável pela investigação do roteamento de seu perfil; a guarda `HERMES_PROFILE_ROUTING_UNVERIFIED` está intacta.

**ADOPT → MAP → COMPOSE → EXTEND:** reutilizados Auth/Supabase local, `activities.get/list`, `createProjectDiscussion.read`, vínculo estruturado `DIGITAP_COOP_BROWSER_SCOPE`, decisão privada já existente e retorno seguro de login. LocalRuntime tinha uma atividade de novembro, nenhuma ideia ou decisão vinculada; não era o DD-01. Via custódia de gestão existente, leitura agregada da Beta fechada confirmou a atividade de Desenvolvimento `ed8d9475-…`, projeto `ce757e3a-…`, grupo `da83eb2d-…`, 47 comentários e último em 29/12 00h15 UTC. O vínculo está no watchdog qualificado; não foi inferido por título. A configuração Production atual não traz `DIGITAP_COOP_BROWSER_SCOPE`, logo nenhuma resposta privada hospedada foi declarada.

**Delta:** Praça e Cartão Vivo passaram a chamar o material fixo de registro anterior; `/cuidar-de-nos` separa fonte autenticada de contexto histórico. O cliente consulta a nova rota de leitura, apresenta estado da atividade, último registro e três mensagens recentes com IDs, autoria e data; quando falta referência de último acesso, recusa inventar o intervalo. A decisão privada anterior continua distinta da atividade. A rota exige titular confirmado, projeto/atividade exatos, política de conversa e projeto Vercel Beta; o ingresso cooperativo de agentes permanece fechado. Retorno após login local usa caminho literal permitido. Nenhuma nova tabela, credencial, motor, memória ou escrita foi criada.

**Contraprovas:** 9/9 testes focais de autorização, isolamento, fallback honesto, fonte e login; `tsc --noEmit` PASS; ESLint focal PASS; build local Webpack PASS. O primeiro build expôs cinco erros preexistentes de inferência TS no fixture ALE. Cinco `@ts-expect-error` localizados documentam a diferença entre tipos JS inferidos e o ensaio já qualificado, sem alterar comportamento do fixture; o build seguinte passou. HTTP local: páginas 200, fio/decisão/atividades sem sessão 401. Isto não comprova uso autenticado online. Testes antigos não foram repetidos.

**Integridade do código qualificado:** HEAD funcional `6f59509f621bed7bf37c6e44351a0e04266dd756`, tree `6aeeaae61ea8ebd7e6726cfe2464eddeb73937dc`. SHA-256: rota `b1a3ed634e2e4dd8f9377aeda09ac1e5b13caca9b8ed7425e074eefcaf820410`; UI `9bc81a9aecbd5e26e5d0335107394cd189d0b8d20687f6528e6d7646328d9bc7`; escopo reutilizado `54ad30200707a859b24078f4e72c057764ef04f7d9fef7aecbb58c958f3e14aa`; testes novos `d77c9c4d7954b2e308fcb4356022a2290d4a9741ae0fcbf27b001b9ed6d65e7a` e `2b2656f4073447a3e891436f4a47cf6fd4886d7fdb7e3035373dcd371bd49844`. Teste ALE com anotação tipada `d5770decefe4245e04e3ea6fb5b8bb0db0db89c22ff225edf622d91661ae4966`.

**Segurança e economia:** Beta alias fechado `dpl_9fuR4y2yA9MyT6Dazm1C2gb117RR`, sem deploy/DDL, revogação ou autorização ampliada nesta etapa. Vercel Hobby ativo, devido/vencido USD 0; Supabase Free `ACTIVE_HEALTHY`. R$0 de contratação adicional; custo final/tempo humano `null`. Backup v10/restauração offline continuam válidos para seu tempo, mas antecedem comentários atuais e não autorizam restauração destrutiva. IPv6 direto indisponível; qualquer aplicação hospedada deve ser apenas de leitura, com rollback do alias e preservação do banco atual.

**Aprendizado reutilizável (ENG-01/02/08/12):** uma retomada pode ser composta de serviços autorizados existentes, mas não se deve converter título ou texto estático em vínculo/novidade. A sessão, a fonte da atividade e a referência temporal são fatos separados. O catálogo de migrations da Beta diverge do checkout por scripts operacionais já aplicados; nenhuma migration foi reaplicada. Sem referência do último acesso, mostrar registros datados, não afirmar “o que aconteceu enquanto você esteve fora”. A revisão independente e a avaliação de Marcos no celular ainda são necessárias para o aceite.

Autocontrarrevisão focal após publicação: o `criado_em::text` do PostgreSQL usa offset `+00`, que `Date.parse` não aceita em todos os clientes; o horário agora normaliza esse offset antes de exibir BRT. O link por concatenação também falharia se a URL da conversa não contivesse query; a construção usa `URLSearchParams`. A primeira execução do teste novo falhou por seletor ambíguo, e a inspeção revelou o link inválido no fixture; o teste corrigido passou 3/3. Sem alteração de contrato ou dados.

**Próximo ato:** publicar este incremento para contrarrevisão focal, configurar o binding validado somente na Beta fechada, implantar candidato de leitura com retorno por alias e verificar autenticação, origem, utilidade e recarga com Marcos. Não abrir gate de agentes para a página humana. Engineering Close anterior permanece abaixo como patrimônio histórico.

**Executor:** Hermes (principal local). **Contrarrrevisão independente posterior:** GPT/Sol (não obtida nesta rodada). **Classificação:** `LOCAL_DELIVERY_PARTIAL` — primeiro ciclo local do Cartão Vivo; **não** é DD-01 integral.

## Escopo e isolamento

- Autorização: primeiro ciclo local do Cartão Vivo, durante o descanso do Astra; a visão orienta a direção, não amplia o escopo.
- Fonte/patrimônio: candidata `11925c1ea572e8d4ded640d5035dbf216b59fffc` (funcional `c71e260...`, candidata anterior `3797da1...`), com a aprendizagem incorporada em `85d5f209...`.
- Cópia isolada: `/Users/alexandrechagasleaocryptoboy/.hermes/cache/scratch/dd01-vivo`, branch `hermes/card-vivo-20261229`.
- Worktree do Astra não foi modificada. Não houve merge, rebase, force-push, deploy, migration, Beta/produção, nova PR, alteração de cron privado, subagente, inferência paga ou acionamento de Astra/Codex por inferência/CLI.
- Nenhuma credencial compartilhada; nenhum banco hospedado; banco local descartável apenas na prova.

## O que foi feito

1. Ler a visão publicada (Issue #16, comentário `8175752659`) e recuperar seletivamente AGENTS/ENGs, Norte, HANDOFF/STATUS, Engineering Close, manifestos/evidências, guia HTTP, Praça/atividades, ALE/Despachante/Journal, Memória Viva, vigia/agendamento e contratos de identidade/mandato — sem reconstruir a história inteira.
2. Contrarrevisão focal do delta `9953a21..11925c1`: guarda econômica, validade/coerência do orçamento, integridade do comando, composição do runner, custódia no processo escritor, `SESSION_BUSY`, preservação das incertezas, checkpoint vigente, fronteira real/simulado e proveniência declarada. Os 18 hashes do manifesto foram revalidados (18/18 `OK`).
3. Contraprovas focais novas: custódia no processo escritor (`SESSION_BUSY` antes do trabalho, kill libera lock, sem apagar locks), checkpoint com commit/HEAD/árvore limpa, prova econômica e guarda de orçamento/lock. Todas passaram; não foram repetidas provas aprovadas nem reexecutado o ensaio real de ALE/Journal.
4. Implementação do Cartão Vivo: `src/app/cartao-vivo/page.tsx` + `src/lib/card-vivo-content.ts` (A–G, métricas, proveniência, limites, contribuição/recusa/encerramento) e novo teste integrado `tests/integration/coop-vivo-card.database.test.ts`.
5. Prova focal nova: 1/1 PASS em 3,74 s, 1 preparação/1 contribuição, mesmo identificador recuperado, sem nova tarefa/duplicação, revogação negada. O ensaio antigo `coop-ale-real-service.database.test.ts` foi usado como patrimônio, não reexecutado para confirmação.
6. Representação local: `review-artifacts/dd01-vivo/cartao-vivo.html` (página estática legível) e a fonte de página Next. A interface Next local exigiu ambiente Supabase ausente: `/`, `/atividades` e `/cartao-vivo` retornaram HTTP 500; não foram usadas credenciais nem serviços hospedados. O servidor foi encerrado.

## Verificações

- Manifesto Astra: 18/18 hashes `OK`; base/funcional/árvore/proveniência conferidos.
- Provas novas/corretas do delta: custódia, checkpoint, evidência econômica e guarda de orçamento/lock passaram (exit 0).
- Novo teste: 1/1 PASS, 3,74 s; typecheck do novo teste sem erros (`@ts-nocheck` explícito na cópia da fixture qualificada; erros de tipagem herdados do teste antigo permanecem preexistentes).
- App local: HTTP 500 em todas as rotas testadas por falta de ambiente Supabase; representação estática gerada. Não há prova de UI servida; é limitação declarada.
- `git diff --check`: limpo; sem arquivos não intencionais no commit (fora o symlink `node_modules`, removido antes do commit).

## O que é real / sintético

**Real local:** serviço/roteiro, PostgreSQL 17.12 descartável, SQL/RLS, ALE/Despachante/Journal, guardas de orçamento/sessão/checkpoint, testes focais, registro/recuperação do cartão, mesmo ID/sem duplicação na prova.

**Sintético:** identidade, titular, gate, autenticação Supabase e dados do ensaio; Request/Response em processo; sem servidor HTTP, TLS/IA real, rede pública, identidade humana real ou mandato real. O conteúdo do cartão é estático/determinístico, não saída de modelo.

**Não demonstrado:** IA autônoma/despertar, hospedagem, Memória Viva curada, Fogueira coletiva, clean-denial/exactly-once, custo real de fornecedor, integração preservadora na PR #50, produção/Beta. Estado global: PARTIAL.

## Métricas observadas (relógio do sistema; honestidade)

- Início local na cópia: `2026-12-29T05:53:00Z`; artefato estático: `2026-12-29T05:55:33Z`; 153 s. Não mede tempo humano nem a leitura anterior da visão.
- Tempo humano: não medido (telemetria ausente); 0 trabalho humano manual nesta rodada; 1 autorização inicial.
- Prompt inicial de Marcos: 1; mensagens intermediárias: 0; decisões humanas legítimas: 1 (escopo); inferências pagas: 0.
- Custo adicional: R$0 contratado/observado; tokens/faturamento **não medidos** (ausência de telemetria não é custo zero medido).
- Trabalho reaproveitado: `11925c1`, `c71e260`, `64ca48e`, 18 hashes, rota real/serviço/SQL/ALE/Journal como patrimônio.
- GitHub no percurso operacional: nenhuma chamada; GitHub apenas publicação/recibo/revisão. Dependência de Astra: 0. Recuperação: mesmo ID/sem duplicação na prova. Autonomia: determinística/estática, ativação manual, cron não alterado.

## Papéis e limites de aprovação

Sua atuação como revisor do Astra é registrada separadamente da sua atuação como executor deste incremento. Não aprovei independentemente meu próprio código; a contrarrevisão independente é da GPT/Sol e não foi obtida. Não há assinatura de terceiros fabricada. A autoria intelectual do delta anterior é declarada como Astra/Codex, mas os commits registram `D.Morpheus`; sem corroboração individual (`individualCryptographicCorroboration: null`).

## Próximo passo

Revisar o cartão com uma pessoa ou inteligência que não participou da construção e registrar o que ficou claro/confuso/inexistente; depois decidir com a autoridade competente se iniciar a Experiência 2 — O DigItap pensa — com modelo local já instalado, só com autorização explícita, escopo delimitado e custo zero comprovado. Enquanto isso: contrarrevisão GPT/Sol, leitura do recibo/aprendizado e verificação do SHA/árvore final. Não abrir segundo ciclo, reabrir Beta/produção ou alterar cron sem autorização nova.

## Delta de experiência — 29/12/2026 (após avaliação de Marcos)

**Feedback registrado:** “Não consigo avaliar agora, parece que vocês criaram o cartão para as IAs. Tem muito texto e muita informação. Se for para usar a mesma ideia para seres humanos também tem que deixar mais intuitivo e com UI fácil.” Trata-se de avaliação legítima do produto; a prioridade passou a ser a chegada humana na Praça, com o Cartão Vivo como fonte progressiva, não como página técnica separada.

**Mudanças:**
- `src/app/page.tsx`: nova seção “Chegada” dentro do hero, com a pergunta “O que você gostaria de realizar?”, três caminhos públicos (`/cartao-vivo`, `/encontros`, `/biblioteca-acoes`) e o exemplo “Cuidar de Nós” explicitamente ilustrativo, sem registro de atividade/presença/progresso. “Quero ajudar” e “Tenho uma ideia” continuam em Contribuir.
- `src/app/cartao-vivo/page.tsx`: primeira tela agora é “Você chegou à Praça”, com uma pergunta, duas ações principais e links secundários; Conhecer a comunidade e Aprofundar ficam em `<details>`; o documento A–G, as métricas, a proveniência e os limites não aparecem na primeira tela. O `aria-labelledby="cartao-limites"` agora aponta para um `<h2 id="cartao-limites">` existente. A receita do exemplo de Cuidar de Nós permanece ilustrativa e não é apresentada como atividade registrada.
- `src/lib/card-vivo-content.ts`: status atualizado para interface Next local servida via Webpack; conteúdo preservado.
- `src/components/HomeMultimedia.module.css`: estilos compactos para `.chegada`, links com alvo mínimo de 44 px e foco visível, sem nova biblioteca.
- `package.json`: `dev` passa a usar o perfil Webpack existente. A exceção efetiva do HTTP 500 era o resolvedor Turbopack falhar em `next/package.json` com `node_modules` symlink fora do workspace; não era falha de autenticação/RLS. Não houve desabilitação de autenticação, remoção de controles ou alteração de RLS.
- `review-artifacts/dd01-vivo/cartao-vivo.html`: regerada como representação estática da nova experiência (chegada + níveis progressivos + `aria-labelledby` corrigido), sem a nota antiga de 500.

**Validação HTTP/navegação (sem navegador automatizado):**
- `/`: HTTP 200; contém “O que você gostaria de realizar?”, os três links e o exemplo ilustrativo.
- `/cartao-vivo`: HTTP 200; contém “Você chegou à Praça.”, as ações, os sumários “Conhecer a comunidade” e “Aprofundar…”, o final com `id="cartao-limites"`, e `aria-labelledby="cartao-limites"` apontando para esse h2. Métricas ficam em detalhes recolhidos.
- `/encontros`: HTTP 200; informa a indisponibilidade das ações/ dados, sem conteúdo inventado.
- `/biblioteca-acoes`: HTTP 200; modelos sugeridos, não atividades reais.
- `/atividades`: HTTP 200; informa consulta indisponível.
- Não houve avaliação visual nem de acessibilidade manual, pois não se usou navegador; o teste de acessibilidade/visual fica pendente para revisão humana. Não se declara UI servida por navegador.

**Provas/limitantes:** o teste novo do cartão permanece 1/1 PASS em 3,74 s; não foi reexecutado para esta alteração de página (o conteúdo de prova não mudou). A typecheck completa ainda exibe erros preexistentes de fixture no ensaio antigo `coop-ale-real-service.database.test.ts`; a página nova compila no servidor. Não houve nova prova aprovada repetida, subagente, inferência paga, credencial, Beta/produção/deploy/migration/nova PR/merge ou alteração de cron.

**Métricas desta validação:** tempo humano/token/faturamento não medidos; R$0 adicional contratado/observado; GitHub apenas publicação/recibo; Astra 0; recuperação do mesmo ID/sem duplicação na prova anterior. Não há tempo humano nem observação visual nesta rodada; ausência de telemetria não é custo zero medido.

**Próximo passo:** contrarrevisão GPT/Sol e revisão do recibo/aprendizado; depois, uma pessoa comum (sem conhecimento de programação/IA) abre a Praça e registra 5/15/30 s de compreensão, intenção e primeira ação, se houver. Só então decidir, com autoridade competente, sobre a Experiência 2 — O DigItap pensa — com modelo local já instalado, autorização explícita, escopo delimitado e custo zero comprovado. Não abrir segundo ciclo/Beta/produção/cron sem autorização nova.

## Ciclo 2 — Cuidar de Nós (29/12)

**Entrada Muse/TxAI:** comentários 8176416780 (exame), 8176588892 (proposta funcional) e 8176699014 (referência visual). A imagem original da referência está preservada em `review-artifacts/dd01-vivo/cartao-vivo-muse.png`; SHA-256 `6726c22d1ed51ec34cc122a03f782aed4d07738f75b9411c5fdf1a5d2faa57ae`, 900x1100, do ponto de vista muse.ai (a URL do Drive é sign-in). A direção adotada: cartão claro, professional, acolhedor, mobile-first, uma ação principal por etapa, valores itemizados se aplicáveis, próximo passo cotidiano, cancelamento gratuito e ajuda visível. A referência de feira não autoriza comércio, pagamentos ou logística.

**Mudanças:**
- `src/app/cuidar-de-nos/page.tsx` + `src/lib/cuidar-de-nos-content.ts`: página real Next.js com leitura humana primeiro (o que quero realizar, quem ajuda, o que aconteceu, custo, próximo passo, decisão, como saber se ajudou, como altero/recuso/contesto/encerro) e leitura para inteligências em detalhes recolhidos, sem segunda verdade. Estado “Pronto para conferir”; decisão “Nenhuma decisão registrada”; não há botão operacional de decisão.
- `src/app/page.tsx` e `src/app/cartao-vivo/page.tsx`: links para `/cuidar-de-nos` na Chegada/Cartão; o texto anterior de “exemplo ilustrativo” passou a “realização local de desenvolvimento”, não atividade pública registrada.
- `review-artifacts/dd01-vivo/cartao-vivo.html`: regerada com link/realização atualizada; bytes 22.461; não é segunda aplicação.
- A imagem Muse foi copiada para `review-artifacts/dd01-vivo/cartao-vivo-muse.png`; o commit de implementação é `1926319194c13d2c2ba4995decbade336144e144` / árvore `f6e8c532be70ae4ea4c9c5ff63b17e6b9a9836d3`.
- Nenhum novo schema, motor de atividades, máquina de estados, Journal ou armazenamento paralelo. O fluxo de decisão usado é o existente em `/meu-espaco/ideia`.

**Impedimento real de decisão:** não há Supabase/auth/banco local nesta sessão. O container `dd01-pg17` é PostgreSQL 17.11 genérico, não o perfil do app (57652/56151 etc.); não há `compose.json`/stack Supabase. O fluxo existente de decisões de ideias exige login/banco; portanto não há botão operacional, e a persistência/reaparecimento após recarregar **não foi demonstrada**. Este cartão não cria segundo mecanismo nem registra decisão. Isso é uma limitação de ambiente, não uma decisão de produto; a página e a evidência dizem isso explicitamente.

**Validação (sem navegador):** `/`, `/cartao-vivo` e `/cuidar-de-nos` HTTP 200 (196.165/64.733/50.613 bytes). Home/Cartão contêm link e “Realização local de desenvolvimento”, sem “Exemplo ilustrativo”; `/cuidar-de-nos` contém resultado, “Nenhuma decisão registrada”, “fluxo existente de decisões”, “Detalhes técnicos”, “Leitura para inteligências”, referência visual Muse/SHA e PR #50 8176756253. O `typecheck` só exibe erros preexistentes de fixture em `coop-ale-real-service.database.test.ts`; a página nova compila. Não houve navegador, avaliação visual/a11y manual, teste automatizado da página nova, observação humana ou medida de tempo. Não há DD-01 integral, autonomia, utilidade humana confirmada, exactly-once, custo real/fornecedor, Memória Viva curada ou assinatura individual. Não houve PR nova/merge/deploy/migration/Beta/produção/cron/nova biblioteca/subagente/Astra/Codex/inferência paga.

**Classificação:** `LOCAL_DELIVERY_PARTIAL` — experiência local entregue; decisão persistida não demonstrada por ausência de Supabase/auth/banco; contrarrevisão GPT/Sol pendente; Muse pode julgar a experiência humana.

**Próximo:** contrarrevisão focal GPT/Sol e leitura da Muse/Marcos; depois, um usuário comum abre a Praça e registra 5/15/30/180 s de compreensão/intenção/ação e utilidade, se houver. Só a persistência de decisão com Supabase/auth/banco autorizado poderia ser validada; não abrir Experiência 2 sem autorização explícita, escopo delimitado, modelo local já instalado e custo zero comprovado. Não abrir segundo ciclo/Beta/produção/cron sem autorização nova.

## Incremento Astra — LocalRuntime, decisão e acionamento (29/12/2026 10h49 BRT)

**Objetivo:** uma pessoa chega pela Praça, decide em Cuidar de Nós e recupera a decisão após recarregar; depois, provar um ciclo Astra→Hermes→Astra sem Marcos como transporte. **Resultado:** implementação local da decisão PASS focal; decisão humana e ciclo cognitivo real BLOCKED/INCONCLUSIVE nos limites observados. Não é homologação hospedada nem DD-01 concluído.

- ENG-01: reutilizados `scripts/start-local.mjs`, perfil pinado LocalRuntime, Docker/Supabase local, `ideias_privadas`, `ideia_decisoes_revisoes`, autenticação Supabase existente, `handleMutation`, `coop-dd01-tick` e cron Hermes `c35bff0c44a4`. Nenhuma nova tabela, conta, credencial, serviço ou scheduler.
- Código `356f1c0396091f9ffdb59463286dfab8f7003438` + `e40b3b24f17ac3b4bec921a4a80c5e2f2496132f` + guarda `11db8b2`: formulário autenticado no cartão, decisão privada por conta com versão/lock/idempotência, leitura após recarga, origem checada; opção vazia inicial e aviso de sessão por ambiente. A Beta fechada exige `queryPersonState` também neste percurso; a decisão não concede autoridade para Beta/produção.
- Evidência local nova: teste focal `tests/auth/cuidar-de-nos-decision.test.ts` 3/3 PASS; ESLint focal PASS; página HTTP 200; GET/POST sem sessão 401; POST de origem cruzada 403. `npm run typecheck` mantém cinco erros preexistentes no teste `coop-ale-real-service.database.test.ts`, sem erro nos arquivos deste delta. Não foi feita escrita de teste no banco em nome de Marcos.
- **Contradição corrigida:** Marcos marcou que a escolha permaneceu visível após reload, mas esclareceu que não conseguiu entrar no local, pois as provas anteriores eram na Beta. Consulta agregada real confirmou 0 ideias/0 revisões. Era a opção inicial do formulário, não persistência. A correção removeu a pré-seleção e exige escolha explícita. Decisão humana continua não demonstrada.
- LocalRuntime: seis contêineres existentes, três listeners `127.0.0.1`, fronteira Docker e volume PASS; API/DB/Inbucket local disponíveis. `start-local` falhou no gate de probes porque endereços não loopback próprios retornaram `TIMEOUT`; a cópia local tem 10 usuários sintéticos legados. Não se declara `beta-local` PASS. Nenhum banco hospedado foi acessado; nenhuma migration aplicada.
- Acionamento: Hermes cron existente roda `no_agent`, vigiando GitHub e emitindo status, sem executar modelo; `coop-dd01-tick` requer mandato e orçamento explícitos. O PostgreSQL local está em 24 migrations canônicas, quatro abaixo da candidata; só há `cooperation_events` vazio, sem mandato diário operacional. A única sessão listada pelo Hermes é importada do Codex. Modelo padrão `anthropic/claude-opus-4.6`/auto não oferece prova de custo zero; OpenRouter não tem credencial configurada e Nous não informa saldo pelo comando `usage`. Ollama local existe, mas não transforma a sessão importada em identidade Hermes nem concede mandato. Nenhuma inferência foi iniciada.
- ENG-12: economia medida apenas como uma bateria nova 3/3 e três HTTP negativos focais; tokens, faturamento, tempo humano e custo energético `null`. Nenhum subagente, navegador, Beta, produção, deploy, merge, migration, credencial transferida ou inferência paga.
- Aprendizado: opção visível e HTTP 200 não provam decisão; usar recibo persistido por identidade e conferência no banco. Notificação de vigia não é despertar; script `no_agent` não pode ser reportado como entrega a Hermes. Contexto recuperado não equivale a sessão independente autenticada.
- **Próximo ato:** login pessoal legítimo no LocalRuntime para a decisão humana, sem importar sessão da Beta. Para cooperação nativa real, confirmar mandato/identidade e orçamento local do executor e ligar descoberta autorizada ao vigia existente; não usar comentário GitHub como evento de autoridade nem tocar no cron privado de Hermes sem coordenação específica.

**SHA-256 dos seis bytes funcionais/teste:** `route.ts` 198794f53fa159974896e428f94eb0d63c40c6a07bd6f19e349f36c1d94ad7bd; `page.tsx` 01772847cc8188a9743ab3adde4415fc505e43437f785bf107ebb609509d21de; `CuidarDecision.tsx` 678b4a0c8539c9cb5b895bb625cfdc2d502ec0ef251d95514e0ce52a145b8c8d; `decision.server.ts` 821a3fe3156670a7d9f51169c2f0c2736603a7db6baa4062d457a710a5a6fc58; `cuidar-de-nos-content.ts` c93446418640992e4b4f0f77e96f56eff34f22c8497ef5686af5f3a472d54096; `cuidar-de-nos-decision.test.ts` c3659baa190474f757421be5559447d21e2b68f6707df3343d4a4af3f084f299.
