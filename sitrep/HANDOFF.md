<!-- cons01:current:start -->
# DigItap — retomada imediata

**02/12/2026 · CONS-01, fechamento documental integrado.** Este é o ponto curto de retomada; ler o [Status vigente](STATUS_REPORT.md) e conferir Git. Não carregar os históricos integrais por padrão. Identidade/requisitos: [contexto canônico](../docs/00-master-context.md); prioridade/backlog: [Roadmap Mestre](PROJECT_PLAN.md).

## Missão, escopo e próximo passo

**CONS-01 é a única missão principal.** Documentação consolidada e pacote preparado para versionamento seletivo; **staging/commit aguardam autorização**, push/deploy e sincronização remota não autorizados. Nenhuma nova frente de produto, segurança, infraestrutura ou comercial iniciada. Não reutilizar autorizações históricas consumidas.

1. Ler os blocos vigentes delimitados por `cons01:current:start/end` em Status, neste Handoff e, conforme a tarefa, contexto/plano. Comando de leitura: `sed -n '1,/^<!-- cons01:current:end -->$/p' sitrep/STATUS_REPORT.md`, substituindo o caminho para os outros documentos. Conferir HEAD, branch, status e índice.
2. Recuperar [escopo do pacote](../operations/cons-01/selective-versioning.json), [hashes](../operations/cons-01/artifacts.json) e [validação](../operations/cons-01/validation.json). A seleção inclui documentos com alterações de sessões anteriores; não atribuir todo o diff desta branch à CONS-01.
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

A instrução posterior autoriza **somente preparar** o lote de todo o patrimônio pendente. Retomar pela [tabela concreta](../operations/cons-01/proposed-commits.md), [caminhos/hashes de exportação](../operations/cons-01/public-export.json) e [procedimento de sincronização](../operations/cons-01/synchronization.md). C00–C07 respeitam dependências; código/testes/evidências são distinguidos por função e destino. Não iniciar outra rodada de planejamento nem repetir testes com evidência válida.

Ainda não executar staging/commit/push/merge/reset/clean/deploy. Origin/main foi confirmado em `cfa65fe`; dev tem177commits adicionais e um ancestral de licença inconclusiva. Não push direto de dev. A branch patrimonial proposta parte do SHA remoto confirmado e recebe apenas snapshots autorizados; os originais, históricos privados, worktrees e backups ficam intactos. Conferir o delta de hashes somente se a fonte mudou; atualização destes checkpoints não invalida testes do código inalterado.


<!-- cons01:current:end -->

> Copia patrimonial seletiva: o historico integral e os originais privados permanecem preservados na worktree dev/digitap. Referencias a esses originais podem exigir acesso local; o recibo publico agregado fica em operations/cons-01/public-evidence.json. Esta exportacao nao publica uma release nem declara conter todo o historico.
