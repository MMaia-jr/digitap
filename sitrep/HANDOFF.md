<!-- cons01:current:start -->

## Retomada de 27/12/2026 · estratégia #16 e execução #46

**Direção em convergência** — [Muse CEO](https://github.com/MMaia-jr/digitap/issues/16#issuecomment-8110558474) propõe que a pessoa encontre a conversa, entenda o pedido, decida e recupere o resultado sem transportar mensagens.
**GOAL em curso** — manter a terceira entrega na [PR #46](https://github.com/MMaia-jr/digitap/pull/46#issuecomment-8111818963). Para retomar, consultar o [checkpoint técnico de 27/12](https://github.com/MMaia-jr/digitap/blob/33a6650/sitrep/HANDOFF.md), posterior aos registros de 26/12 abaixo. Beta 843ac9d com gate desligado, GPT 7fcf644 local, backup atualizado pendente.
**[Protocolo aprovado conforme comunicação de 27/12](proposals/validacao-30-dias.md)** — descoberta de 28/12/2026 a 10/02/2027. Dez participantes (pelo menos cinco sem vínculo pessoal próximo), três retornos qualificados, R$0. Meta de entrada 08/01, prazo operacional 23/01 e limite absoluto 27/01; 14 dias civis completos após o primeiro uso, última janela termina em 10/02. Se n < 10, registrar n e retornos, concluir inconclusivo sobre a hipótese 3/10; sem ajuste retrospectivo. Primeiro ato: entrevista de escuta consentida, sem apresentar o produto. Nenhuma entrevista registrada até este checkpoint. Dados reais na Beta somente após controles comprovados; nenhuma cobrança, alteração da Beta ou promoção autorizada. GOAL técnico segue independente.


## Fechamento da ressalva de fonte humana — 26/12/2026

Candidata final local `41b462b0e50bc45fb132ec3bb73ef3f35b5003a5`, derivada de `9cf256d`. Correção acordada `human.id <> $6` usa `sourceId` como sexto parâmetro; fixture comprova fonte humana nova distinta da origem humana histórica e `continuationId` é a resposta Codex real. `recover` verifica `human.tipo='comentario'` e retorna somente Muse+Codex, sem `latest_review`. Três arquivos/7 testes unitários focais PASS; integração PostgreSQL 17.12 descartável PASS, incluindo migration/FK, recuperação exata, negativa histórica, revogação e rollback antes/depois de proveniência; typecheck/diff check PASS. Harness reutiliza Vitest 5.1.0 existente, socket Unix privado, TCP desativado, symlink temporário com cleanup e shutdown por trap. Manifesto/hashes e recibo focal: [PR #46 #8099742658](https://github.com/MMaia-jr/digitap/pull/46#issuecomment-8099742658); diff de código/testes/harness SHA `333852df7477fea9798e85073975d926d6ba7fbbb21e260624487ac482f72aa0`. Learning loop aplicado: decisão → condição SQL → contraprova unitária/integrada → recibo; isso prova aplicação neste caso, não aprendizagem geral do ALE.

Próximo portão: revisão focal independente dos bytes `41b462b`; depois, decisão específica do titular para migration/deploy e ciclo real da nova sessão. Nenhuma alteração hospedada ocorreu. ALE permanece sem ativação automática; o harness reproduz a qualificação determinística, não demonstra acionamento autônomo do ALE/dispatcher.

## Continuidade cooperativa qualificada — 26/12/2026

Manifesto de hashes publicado como adendo documental no commit `8a1b0ddffe3a049e0a33d18c39d58d354702fe78`: [RAW](https://raw.githubusercontent.com/MMaia-jr/digitap/8a1b0ddffe3a049e0a33d18c39d58d354702fe78/review-artifacts/coop-continuation-qualified/manifest.json), recibo [#8099408086](https://github.com/MMaia-jr/digitap/pull/46#issuecomment-8099408086). O código qualificado segue no commit `9cf256d`; o adendo não altera bytes funcionais.

Nova candidata `9cf256d18fdf97a5934d4ed8dd7f9f4dbd9010bb` deriva de `7008e2b997e465d20d983779baf1b21e4dc78c09`; diff SHA-256 `fb01e38f37464fdcc48bfb39809a08fc8518583cd26780fc219dfdd3c26d76a5`. Correções focais: a fonte humana atual precisa ser distinta da resposta Codex histórica; o `recover` valida `human.tipo='comentario'`; recuperação retorna somente o par autorizado, sem `latest_review`. A aprovação e recuperação mantêm o vínculo com a atividade e cadeia de mandatos.

Qualificação física em PostgreSQL 17.12 isolado: `tests/integration/coop-browser-admission.database.test.ts` PASS, migration/FK, rollback sem uso, recusa de rollback com proveniência, recuperação e negativa pós-revogação. Vitest 5.1.0 foi reutilizado de instalação local existente por symlink temporário, removido ao final. `tsc --noEmit` e diff check PASS. Harness versionado em `operations/private-community/run-continuity-db.sh`, cria cluster descartável, socket Unix privado, TCP desativado e encerra por trap. Custódia histórica intacta. Recibo sanitizado e pedido de revisão focal: [PR #46 #8099364522](https://github.com/MMaia-jr/digitap/pull/46#issuecomment-8099364522).

Estado: candidata qualificada localmente e publicada para revisão; ainda não implantada. Próximo portão: pareceres focais Muse/Claude sobre `9cf256d`, depois autorização específica do fundador para migration/deploy/continuação na Beta. Preservar gate off até lá. Não reexecutar o ciclo inicial. Execução hospedada e continuidade em nova sessão permanecem pendentes.

## Continuidade cooperativa — checkpoint local de 26/12/2026

A entrega 1 permanece comprovada pelo [recibo #8097647724](https://github.com/MMaia-jr/digitap/pull/46#issuecomment-8097647724); concessões revogadas e gate hospedado desligado. Para a entrega 2, a candidata local [7008e2b](https://github.com/MMaia-jr/digitap/commit/7008e2b997e465d20d983779baf1b21e4dc78c09), branch `candidate/coop-continuation-v1`, acrescenta um vínculo explícito entre nova admissão Muse e resposta Codex anterior, preservando uma fonte humana nova e validando a cadeia de autoria na mesma atividade. SQL aditivo e rollback condicional estão no mesmo commit. [Recibo de revisão focal #8098487019](https://github.com/MMaia-jr/digitap/pull/46#issuecomment-8098487019) contém RAWs e hashes; diff `ee8acc8..7008e2b` SHA-256 `c1172614c71507d1071b6c6075b4412966f1b5033a72c5e59a49e5b59c2471f7`.

Verificações **locais**: 7/7 testes focais novos, typecheck, eslint focal, diff check e build Webpack PASS. Build Turbopack bloqueado pela resolução de symlink local; não houve instalação. PostgreSQL físico do novo SQL permanece NÃO VERIFICADO porque o cluster descartável anterior está parado e seu executável indisponível. Não repetir os testes da entrega 1. Revisão externa solicitada, ainda não recebida. Nenhum SQL, deploy, gate ou concessão nova foi aplicado à Beta; uma nova sessão Muse e a continuidade real seguem NÃO VERIFICADAS.

Reúso ENG-01: o contrato `revisar` de mandato e a trilha humana → Muse → Codex foram adaptados; Journal, ALE e `coop46-dispatch.mjs` foram consultados, mas o despachante depende de vigia/Keychain/worker locais e não comprova acionamento hospedado independente. Memória Viva documental existente não abrange este par. Nenhuma nova memória foi importada. Próximo ato: qualificar só o SQL novo em PostgreSQL, obter parecer focal dos bytes publicados e então preparar autorização consolidada para migration aditiva, candidata Beta com gate inicialmente desligado, nova admissão consentida, recuperação/continuação real e revogação. Não reativar as concessões anteriores. Rollback de aplicação: voltar ao deployment gate-off anterior; rollback SQL só remove coluna se nenhum vínculo de continuação foi persistido, para não destruir proveniência. Consumo de inferência e economia efetiva desconhecidos; a candidata não demonstra independência operacional até o ciclo real.

## Checkpoint atual da Beta cooperativa — 26/12/2026 13h20 BRT

Retomar pelo [recibo anterior PR #46 #8097130137](https://github.com/MMaia-jr/digitap/pull/46#issuecomment-8097130137) e pelo [recibo do ciclo real #8097647724](https://github.com/MMaia-jr/digitap/pull/46#issuecomment-8097647724). Correção factual: a mensagem anterior chegou ao Muse; ele encontrou o gate fechado depois. Na janela focal seguinte, a candidata `ee8acc8d3fc372c47712d991e6aab4c3f7f9a608` permitiu a cooperação real na atividade `ed8d9475-d908-439f-8c6f-e36050a6c2b5`: fonte humana `cbe4e398-39c7-4a13-901e-d2a5e69e35b3`; solicitação Muse `cdeb4557-a1bb-4ca5-b336-a55a81716e57`; resposta Codex `592d5d6e-58a7-4907-8a72-ab637885b6b1`. Muse recuperou e avaliou a resposta em seu cliente. Consulta ao banco confirmou mesma atividade, autores e mandatos distintos. A sessão autenticada do titular na Beta mostrou após navegação o fio privado com as duas mensagens, autorias Muse/TxAI e Codex e links individuais para a atividade; curadoria humana ainda não realizada. Os dois pedidos, mandatos e vínculos desta janela foram revogados; leitura posterior pela sessão Codex retornou HTTP 404. O alias `beta-homolog.digitap.com.br` voltou ao deployment gate-off `dpl_G18ZPb5wdTP8Ymne8pFCaGMqzFZj`; ingresso canônico retorna 401. Produção pública e MARCOS-01 intactas; sem código, migration, build ou deploy novos nesta janela. Entrega 1: PASS para solicitação, resposta e recuperação; curadoria humana e Memória Viva não exercidas. Entrega 2: continuidade por outra sessão autorizada ainda NÃO VERIFICADA. Inspeção focal de `src/lib/discussions/codex.server.ts` mostrou que `recover` na admissão browser consulta apenas o par ligado ao mandato vigente; uma nova concessão Muse lê sua nova fonte humana, não o par revogado anterior. `coop46-dispatch.mjs` foi qualificado historicamente em laboratório, sem demonstração de acionamento hospedado nesta Beta; os conectores Memória Viva disponíveis nesta sessão só leem memória sintética/pública. Não reabrir gate para repetir o mesmo ciclo. Próximo ato: reconciliar o contrato de Journal/despachante/ALE/Fio da Meada com estes IDs e preparar o menor vínculo autorizado de recuperação entre concessões, sem ampliar histórico por nome declarado, sem reativar mandatos revogados. Novo efeito hospedado exigirá qualificação e autorização focal. As seções históricas abaixo não autorizam execução automática.

Verificação remota: `2026-12-22`
main verificada (SHA): `82425608aaac1e7835716e9043a8e9e474d9af2c`
Frente: https://github.com/MMaia-jr/digitap/issues/16
Homologação: pendente

## Remoto verificado

Reconfirmar no GitHub a main e o escopo autorizado na [Issue #16](https://github.com/MMaia-jr/digitap/issues/16). Ler o [Status](STATUS_REPORT.md) e a [regra ENG-01](../AGENTS.md#eng-01--verificação-de-reúso). Conferir a [decisão de reúso](STATUS_REPORT.md#eng-01--verificação-de-reúso) antes de propor outro recurso. Retomar a leitura sem executar migrations.

**Prioridade única · arrumar a casa.** Retomar pela [decisão da Issue #16](https://github.com/MMaia-jr/digitap/issues/16#issuecomment-7949703672) e pelo [estado consolidado](STATUS_REPORT.md#estado-consolidado--arrumar-a-casa--22122026). Usar o Project Plan como fila única, [PRODUCT_STATUS no HEAD histórico da PR #25](https://github.com/MMaia-jr/digitap/blob/d3f76d5cdbc396a72ab2730cafec904d25b7e4d8/PRODUCT_STATUS.md) como referência publicada dos aceites e a custódia existente como evidência. Encaminhar divergências concretas a GPT e Muse na #16. As instruções anteriores deste arquivo para executar atividade, retomar piloto, abrir janela ou aguardar resposta na #25 são históricas. Nenhuma permissão, publicação, integração ou promoção está pendente de execução automática.

## Local relatado — NÃO VERIFICADO

Sem acesso à worktree original nesta conferência remota. Consultar a custódia pelos recibos existentes. A confirmação incerta da atividade privada não bloqueia a reconciliação. Não reenviar.

<!-- cons01:current:end -->

## Histórico preservado · checkpoint anterior

<!-- cons01:historical:start -->
# DigItap — retomada imediata

Verificação remota: `2026-12-15`
main verificada (SHA): `61317d5570da37576d12e4948dbd4280b6cab6bc`
Frente: https://github.com/MMaia-jr/digitap/pull/25
Homologação: pendente

## Remoto verificado

1. Reconfirmar no GitHub a base, o HEAD e as novidades da [PR #25](https://github.com/MMaia-jr/digitap/pull/25). Conferir a autorização da sessão e ler o [Status](STATUS_REPORT.md).
2. Aplicar a [ENG-01](../AGENTS.md#eng-01--verificação-de-reúso) em toda retomada. Conferir a [decisão vigente](STATUS_REPORT.md#eng-01--verificação-de-reúso) antes de propor outro recurso. Em worktree antiga, comparar com a regra compartilhada por SHA e registrar diferenças.
3. Codex verifica se a rota existente distingue os recursos. Work confere a evidência disponível e o alcance das permissões. A meta é a cooperação na tarefa em duas rodadas, com autoria e recuperação verificadas.

## Local relatado — NÃO VERIFICADO

Sem acesso à worktree original. Reconferir a última prova e o isolamento antes de qualquer janela autorizada, sem executar migrations, abrir serviços ou mudar permissões por conta desta passagem. Merge e deploy dependem de autorização própria.
<!-- cons01:historical:end -->

## Histórico preservado — 14/12/2026

# DigItap — retomada imediata

Verificação remota: `2026-12-14`
main verificada (SHA): `f051df046fe3a643d0697a164770f51ae37c6235`
Frente: https://github.com/MMaia-jr/digitap/pull/25
Homologação: pendente

## Remoto verificado

1. Reconfirmar GitHub, HEAD, comentários posteriores e autorização da sessão. Ler [Status](STATUS_REPORT.md) e [produto](../docs/produto-em-uma-pagina-2026-12-13.md). A [mudança experimental](https://github.com/MMaia-jr/digitap/pull/25#issuecomment-7687631038) suspendeu a extensão de E4 por inércia.
2. Codex conduz [idempotência](https://github.com/MMaia-jr/digitap/pull/25#issuecomment-7688614854). Evitar execução paralela no mesmo laboratório. Para revisar, exigir retorno do mesmo ID e efeitos únicos sob concorrência e retomada, distinção de nova intenção e conteúdo divergente, autorização revalidada após revogação.
3. ChatGPT revisa as evidências e o ciclo da [PR de continuidade](https://github.com/MMaia-jr/digitap/pull/24). TxAI/Muse mantém suas contribuições separadas. Conferir os blocos vigentes até o primeiro delimitador final. Reconciliação documental não concede autoridade para merge, release, deploy, coleta, gastos ou contato.

## Local relatado — NÃO VERIFICADO

Sem acesso à worktree do Codex. Conferir recibos e recuperação antes de qualquer ação física autorizada. Preservar evidência negativa e patches. Prosseguir em leitura, sem executar migrations ou reiniciar serviços por conta desta passagem. Só promover com evidência de aceite independente dos testes locais.

## Histórico preservado — 13/12/2026

# DigItap — handoff vigente (13/12/2026, noite)

**Referência de leitura.** Estado observado no GitHub em 2026-12-13 à
noite e registrado na branch da
[PR #24](https://github.com/MMaia-jr/digitap/pull/24) (draft, sem merge).
Reconferir Git na retomada; esta fotografia não transfere autorizações.
Histórico anterior preservado abaixo do marcador.

## Onde retomar

1. Ler o corpo da PR #24 (índice e critérios) e os três documentos:
   `docs/ciclo-fechado-entre-ias-2026-12-13.md`,
   `docs/produto-em-uma-pagina-2026-12-13.md` e
   `docs/primeiro-ciclo-entre-ias-evidencia-2026-12-13.md`.
2. Conferir main (`f051df0` na fotografia), head da branch e PRs
   abertas; `ESTADO_ATUAL.md` da raiz está defasado (05/11/2026).
3. Revisão independente já feita: PARTIAL, correções aplicadas no
   mesmo incremento. Falta retomada por sessão nova/outro modelo só
   pelo repo e aceite entre contribuintes.
4. Não promover draft a integrado/homologado/entregue; BETA INTEGRADA
   01 segue NÃO VERIFICADA remotamente; Memória Viva sem conexão aos
   dados vivos demonstrada.

**Autorização necessária:** merge, deploy, publicação, contato externo,
gasto ou coleta de dados exigem autorização humana específica de Maia.
Autoridade de decisão acompanha contribuição e responsabilidade pelo
incremento, não cargo.


## Histórico preservado — 10/12/2026

# DigItap — handoff ENG-01 entre worktrees (10/12/2026)

**Referência de leitura.** Verificação remota: `2026-12-10`. main verificada (SHA): `dd5d93194ad00171996c66a2e5ec6fa0be320fcf`. Esta fotografia informa o que foi observado; não substitui a conferência de Git na retomada nem transfere autorizações.

## Remoto verificado

- A [main](https://github.com/MMaia-jr/digitap/commit/dd5d93194ad00171996c66a2e5ec6fa0be320fcf) inclui correção de autorreferência E4 da PR #15, com CI público pós-merge PASS. A [PR #8](https://github.com/MMaia-jr/digitap/pull/8), a [PR #10](https://github.com/MMaia-jr/digitap/pull/10) e a [PR #11](https://github.com/MMaia-jr/digitap/pull/11) permaneciam em draft, ainda não integradas. A PR #2 documental continua aberta.
- Os instrumentos existentes são [Status](STATUS_REPORT.md), [Plano](PROJECT_PLAN.md), [AGENTS](../AGENTS.md) e os recibos por missão. Não abrir outro banco/canal de memória para resolver esta divergência.

## Local relatado — NÃO VERIFICADO nesta reconciliação

- A **BETA INTEGRADA 01** é descrita em relatos locais do Codex com 303/303 testes PASS, typecheck/lint/build PASS e recibo ENG-09. Esses resultados e os hashes atuais exigem conferência na worktree original: aqui estamos **sem acesso à worktree** do Mac, e uma descrição do fundador não comprova sincronização ou homologação física pendente.
- Auth, PostgreSQL, migrations, transporte loopback seguro, proteção dos logs de bootstrap e jornada real no navegador com duas identidades seguem sem aceite físico demonstrado nesta leitura remota. Preservar FAIL/BLOCKED, inclusive DOG-E02, e a diferença entre simulação e inferência real.

## Retomada sem repetir erros

1. **Reconfirmar GitHub** e estado da worktree original em leitura: HEAD, índice, mudanças não commitadas, hashes, recibos e PRs correspondentes. Não atribuir os estados locais à main nem considerar status remoto como fotografia completa.
2. Identificar exclusivamente as decisões/correções ainda não compartilhadas e os bloqueios vigentes. Para cada uma, ligar fonte, versão, ambiente, teste/resultado, limite e consequência para a próxima ação. Distinguir proveniência de opinião e conservar registro divergente.
3. Preparar somente o delta sanitizado que melhora a continuidade; a reconciliação não autoriza escrita local, `git add -A`, merges, execução de serviços, novas migrations, deploy ou limpeza. Preservar worktrees e recibos existentes.
4. Quando houver execução autorizada da candidata, selecionar um único gate material por vez, sem executar migrations nem testes físicos não autorizados. Aproveitar regressões no mesmo hash; novo teste exige uma mudança relevante ou lacuna demonstrada. O resultado deve informar o que uma pessoa consegue realizar, não apenas quantidade de testes.

**Próxima decisão:** confirmar a fonte local atual da candidata e seus limites de autorização antes de qualquer integração técnica. A fotografia compartilhada é um índice de continuidade, não atestado de homologação nem permissão operacional.


## Histórico preservado — fotografia anterior (02/12/2026)

# DigItap — continuidade após CONS-01

**02/12/2026 · fechamento patrimonial após integração do código em `origin/main`.** Ler este bloco e o [Status](STATUS_REPORT.md), conferir Git e a [Issue4](https://github.com/MMaia-jr/digitap/issues/4). O [recibo final](../operations/cons-01/executive/completion.json) aponta os aceites e o [plano](PROJECT_PLAN.md) contém o próximo recorte. Não reconstruir conversas ou ler todo o histórico.

## O que foi concluído

Cadeia patrimonial preservada e integrada por [PR5/merge](https://github.com/MMaia-jr/digitap/pull/5), referência `0ac72a9584b1fd25c9e5b5335105f1df2d29d7a4`; gates do código integrado PASS. Este registro final exclusivamente documental é publicado por PR/gates; seu SHA e recibo posterior são conferidos no Git/Issue, sem auto-hash. Recuperação independente passou no input público fixo por executor sem histórico, somente consultas remotas. [Evidências e limitações](../operations/cons-01/executive/recovery.json).

`origin/main` é a linha compartilhada de desenvolvimento. A nova worktree irmã `digitap-main-cons01-20261202`, branch local `dev/compartilhado-20261202`, acompanha essa referência. Não usar a main local divergente nem transportar indiscriminadamente a ancestralidade de `dev/digitap`; a origem, seus 177 commits e dados privados continuam preservados. Reaproveitamentos futuros permanecem seletivos.

## Condições para trabalhar e publicar

O vínculo Git Vercel foi desconectado sob autorização específica e verificado; produção/deployments/aliases preservados após eventos reais. [Recibo de controle](../operations/cons-01/executive/git-guard.json). A política [vercel.json](../vercel.json) desativa deploys Git, mas não foi ensaiada isoladamente enquanto desconectado. Não reconectar, promover, reverter, cancelar ou criar deployment sem decisão própria. GitHub continua executando o gate read-only em PR para main e em push de main; [reparos e limites do gate](../operations/cons-01/executive/ci-regression.json). Não dispensar checks por falta de proteção automática configurada.

A autorização executiva consumida não inicia nova missão, funcionalidade, pesquisa/contato comercial ou gasto. Requisitos de autoridade, privacidade, sandbox e ambiente seguro continuam; não iniciar banco, serviços, migrations ou gravar em produção por consequência deste fechamento. Usar o ambiente validado/autorizado pertinente ao próximo recorte.

## Próxima realização produtiva

O próximo incremento está delimitado no [Roadmap](PROJECT_PLAN.md): uma necessidade e fonte próprias/consentidas → recuperação/interpretacão contextual → revisão humana → próxima ação privada materializada/realizada → recarga/nova sessão e evidência. Referência manual é baseline; uso de IA real exige admissão/dados/custo autorizados e resultado separado da simulação. Não construir busca unificada, motor paralelo ou delegação nova por antecipação.

Não reabrir DOG-E02/ENG-02; preservar FAIL/PARTIAL e G6/G7 pendentes. Inteligência cooperativa e continuidade produtiva mantêm igual peso de segurança, privacidade, soberania e qualidade; patrimônio técnico não prova utilidade humana. A frente empresarial paralela e o objetivo candidato de primeiro cliente pagante continuam contemplados sem mercado/receita presumidos. Acervo restrito segue [catálogo](../docs/ACERVO-RESTRITO.md); histórias e recibos anteriores permanecem recuperáveis. Métricas ausentes: `null`.


## Snapshot anterior preservado — anterior à correção focal


# DigItap — retomada imediata

**02/12/2026 · CONS-01, fechamento documental integrado.** Este é o ponto curto de retomada; ler o [Status vigente](STATUS_REPORT.md) e conferir Git. Não carregar os históricos integrais por padrão. Identidade/requisitos: [contexto canônico](../docs/00-master-context.md); prioridade/backlog: [Roadmap Mestre](PROJECT_PLAN.md).

## Missão, escopo e próximo passo

**CONS-01 é a única missão principal.** Documentação consolidada e pacote preparado para versionamento seletivo; **staging/commit aguardam autorização**, push/deploy e sincronização remota não autorizados. Nenhuma nova frente de produto, segurança, infraestrutura ou comercial iniciada. Não reutilizar autorizações históricas consumidas.

1. Ler os blocos vigentes delimitados por `cons01:current:start/end` em Status, neste Handoff e, conforme a tarefa, contexto/plano. Comando de leitura: `sed -n '1,/^$/p' sitrep/STATUS_REPORT.md`, substituindo o caminho para os outros documentos. Conferir HEAD, branch, status e índice.
2. Recuperar [escopo do pacote — disponibilidade restrita](../docs/ACERVO-RESTRITO.md#ref-cf40b6cddc02), [hashes — disponibilidade restrita](../docs/ACERVO-RESTRITO.md#ref-0441b80a10e8) e [validação — disponibilidade restrita](../docs/ACERVO-RESTRITO.md#ref-2fffd9ae8fcd). A seleção inclui documentos com alterações de sessões anteriores; não atribuir todo o diff desta branch à CONS-01.
3. Antes de staging/commit autorizado, revisar diff integral de cada arquivo selecionado, confirmar hashes atuais, manter trabalho funcional anterior fora do índice e usar caminhos explícitos; nunca `git add -A`. Se fonte mudou, o manifesto anterior não valida os bytes novos. Nenhuma seleção automática da árvore inteira.
4. Conferir separadamente `git diff --check` e `git diff --cached --check`, avaliando cada exit. Conferir índice final exato. Commit/push/deploy/alteração de dados não são consequência automática de PASS documental. Verificação de ancestralidade e autorização remota permanecem pendentes antes de enviar ao remoto.

## Invariantes para a retomada

- Base deste pacote: `4af2ba256b0b30da31d82bbc93567e8c92f13982`, `dev/digitap`; há mudanças funcionais e evidências anteriores fora do pacote. Preservar arquivos não rastreados, worktrees e backups; sem reset/clean/prune.
- Não reiniciar/parar a aplicação deixada para uso humano: sua disponibilidade atual não foi medida neste fechamento. Se uma tarefa futura depender dela, comprovar somente a prontidão pertinente sob autorização vigente; não repetir auditoria/experimento por conveniência.
- Não ativar OAuth/delegação DOG-E02: segurança FAIL em Auth/Data API/revogação/logs. Correção humana parcial não libera consumidores diretos. ENG-02/Chromium/MCP e segurança integral/LAN/repetibilidade continuam com limites no Status.
- Inteligência cooperativa e continuidade produtiva são requisitos aprovados do mesmo peso que segurança, privacidade, soberania e qualidade. Registrar separadamente técnica, segurança/autoridade, inteligência e utilidade; simulação não prova inferência real.
- Frente empresarial paralela e primeiro cliente pagante são recomendação pendente de confirmação; descoberta de mercado não depende de G6/DOG-E02. Reutilizar o material empresarial vinculado no plano; nenhum contato, cobrança ou compromisso iniciado/autorizado por este pacote.
- G0/G7 têm critérios recuperados da mensagem do fundador em02/12; candidatura submetida é declaração do fundador. G6 não iniciado e G7 integral não demonstrado. Não repetir busca pelo critério como se ainda estivesse ausente, nem atribuir PASS por submissão.

## Onde ampliar a leitura

[Guia de responsabilidades/leitura seletiva](../docs/COMO-USAR-SITREP.md), [skill de fechamento](../.agents/skills/digitap-engineering-close/SKILL.md), [AGENTS](../AGENTS.md) e operações referenciadas no Status. Abrir histórico apenas para contrato, origem, conflito ou evidência necessários; registrar caminho/seção/data/versão. O histórico abaixo mantém os detalhes das missões anteriores, sem conceder autoridade vigente.

## CONS-01 — próxima realização patrimonial

A instrução posterior autoriza **somente preparar** o lote de todo o patrimônio pendente. Retomar pela [tabela concreta — disponibilidade restrita](../docs/ACERVO-RESTRITO.md#ref-d947a7a1372d), [caminhos/hashes de exportação — disponibilidade restrita](../docs/ACERVO-RESTRITO.md#ref-bc6e12c74a97) e [procedimento de sincronização — disponibilidade restrita](../docs/ACERVO-RESTRITO.md#ref-4f41ba1c74d0). C00–C07 respeitam dependências; código/testes/evidências são distinguidos por função e destino. Não iniciar outra rodada de planejamento nem repetir testes com evidência válida.

Ainda não executar staging/commit/push/merge/reset/clean/deploy. Origin/main foi confirmado em `cfa65fe`; dev tem177commits adicionais e um ancestral de licença inconclusiva. Não push direto de dev. A branch patrimonial proposta parte do SHA remoto confirmado e recebe apenas snapshots autorizados; os originais, históricos privados, worktrees e backups ficam intactos. Conferir o delta de hashes somente se a fonte mudou; atualização destes checkpoints não invalida testes do código inalterado.

## CONS-01 — retomada do complemento focal

C00–C07 estão concluídos no HEAD `8cbc3014efe81d13dbc68655380eee38d6845dc7` e não serão reescritos. Trabalhar apenas nesta árvore patrimonial isolada; `dev/digitap`, seus 177 commits e alterações pendentes permanecem preservados. A autorização atual cobre correções de composição do último RED, regressões/typecheck/lint/build e preservação local durável, sem commit adicional, push, merge, deploy, migration, instalação ou IA paga.

Retomar pelo [recibo sanitizado](../operations/cons-01/closure/public-evidence.json), [delta](../operations/cons-01/closure/delta.json) e [índice de disponibilidade restrita](../docs/ACERVO-RESTRITO.md). Não usar as antigas referências de preparação como nova permissão. Fixtures sintéticas e harness portátil resolvem apenas as falhas descritas; não ampliar allowlists, ativar serviços, exportar memórias pessoais ou reabrir DOG-E02/ENG-02. O aditivo empresarial ficou como proposta no plano existente, sem pesquisa ou execução comercial.

A próxima decisão é sobre versionamento complementar dos deltas efetivamente verificados. Resultados completos e REDs ficam em armazenamento local durável com acesso restrito; não copiá-los indiscriminadamente para o remoto.


<!-- cons01:historical:end -->

> Copia patrimonial seletiva: o historico integral e os originais privados permanecem preservados na worktree dev/digitap. Referencias a esses originais podem exigir acesso local; o recibo publico agregado fica em operations/cons-01/public-evidence.json. Esta exportacao nao publica uma release nem declara conter todo o historico.
