<!-- cons01:current:start -->
# DigItap — continuidade imediata

**CONS-01 · 02/12/2026 · retomada após sincronização.** Leia este bloco e o [Status vigente](STATUS_REPORT.md); confira Git. Recupere [Roadmap/backlog](PROJECT_PLAN.md), [contexto canônico](../docs/00-master-context.md), AGENTS e a skill pertinente seletivamente. Histórico não concede autorização.

## Estado recuperável e mandato

C00–C11 estão compartilhados na branch `patrimonio/cons-01-20261202`, SHA `bcd68c82db93044731231fcd0b69141ed734ca09`; [recibo](https://github.com/MMaia-jr/digitap/issues/4#issuecomment-7354873552). O commit deste bloco é um incremento documental posterior e preserva essa cadeia. Conferir seu SHA em Git e o resultado posterior na [Issue4](https://github.com/MMaia-jr/digitap/issues/4), sem exigir que o arquivo contenha seu próprio hash. `main` e `dev/digitap` não foram integradas nem substituídas; patrimônio original preservado.

[Autorização vigente](https://github.com/MMaia-jr/digitap/issues/4#issuecomment-7355120273): reconciliar somente os blocos vigentes de Status/Handoff/Project Plan, validar o delta, criar um commit e sincronizá-lo exclusivamente na branch patrimonial; verificar em leitura regras/efeitos do futuro PR e relatar na Issue. É uma execução delimitada, não permissão permanente. A comunicação pela Issue não autoriza automaticamente operações.

Não abrir PR, não fazer merge, deploy, migration, force-push, gasto, alteração funcional/infraestrutura ou reabertura de bloqueios. Não repetir testes/experimentos sem mudança relevante. Evidências técnicas anteriores continuam vinculadas aos seus hashes, não a bytes documentais posteriores.

## Próxima realização e recuperação independente

1. Conferir o resultado deste incremento na Issue4 e o SHA remoto correspondente. Os snapshots anteriores permanecem no commit `bcd68c82db93044731231fcd0b69141ed734ca09` e no histórico preservado; seus estados de pré-versionamento não são instrução atual.
2. **Ensaio em sessão realmente sem contexto prévio permanece PENDENTE.** Após publicação do novo SHA e mediante acionamento humano, fornecer repositório, SHA e Issue4 à sessão nova; leitura seletiva de README, blocos vigentes de Status/Handoff/Project Plan, contexto, AGENTS e evidências pertinentes. Registrar fontes, o que foi recuperado, incertezas e limitações. Não usar esta sessão com contexto para aprovar o gate nem declarar previamente PASS.
3. Depois, fundador decide separadamente sobre PR e eventual merge. Estratégia candidata: merge commit para `main`, preservando todos os commits compartilháveis; adotar `origin/main` como linha comum somente após integração autorizada. Não enviar a `main` local divergente ou mesclar indiscriminadamente `dev/digitap`.

## Condições e limites para a próxima decisão

O [Status](STATUS_REPORT.md) registra a consulta das regras de `main` e os efeitos distintos de PR e push em `main`: ambos acionam o workflow público; merge commit permitido, sem regras obrigatórias retornadas na consulta. A ausência de proteção automática não dispensa gates humanos/engenharia. Revalidar condições antes da ação futura, sem alterar configurações por consequência deste checkpoint.

[Recibos focais](../operations/cons-01/closure/public-evidence.json) e [catálogo de disponibilidade restrita](../docs/ACERVO-RESTRITO.md) delimitam o que pode ser recuperado publicamente. O acervo integral requer acesso autorizado; não reconstruir fatos ausentes. Bloqueios DOG-E02/ENG-02, segurança e homologação humana continuam; G6/G7 não foram aprovados. Inteligência cooperativa/continuidade produtiva preservam o mesmo peso de segurança, privacidade, soberania e qualidade, sem novo aceite de qualquer dimensão neste incremento. CONS-01 permanece única missão principal; recomendações empresariais não foram ativadas. Métricas desconhecidas: `null`.
<!-- cons01:current:end -->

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


<!-- cons01:current:end -->

> Copia patrimonial seletiva: o historico integral e os originais privados permanecem preservados na worktree dev/digitap. Referencias a esses originais podem exigir acesso local; o recibo publico agregado fica em operations/cons-01/public-evidence.json. Esta exportacao nao publica uma release nem declara conter todo o historico.
