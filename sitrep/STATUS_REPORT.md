<!-- cons01:current:start -->
# DigItap — estado operacional vigente

**CONS-01 · 02/12/2026 · mandato executivo; conclusão integral ainda impedida.** Começar por este bloco e pelo [Handoff](HANDOFF.md), conferir Git. [Contexto](../docs/00-master-context.md) para requisitos/decisões; [Roadmap/backlog](PROJECT_PLAN.md) para direção. Histórico somente por necessidade.

## Missão e mandato atual

CONS-01 permanece única missão principal. O mandato executivo do fundador autoriza recuperação/revisão independente, correção focal do controle Git, configuração versionada, commits necessários e, **sob condições seguras**, push patrimonial, PR, gates e merge commit para estabelecer `origin/main`. Não solicitar nova autorização ordinária de PR/merge quando as condições estiverem comprovadas. Isso substitui a limitação antiga ao único commit documental; não altera recibos passados.

Continuam vedados deploy/release, promoção/rollback/cancelamento, DNS/domínios, banco/migrations, credenciais, gastos, exclusões, alteração funcional e infraestrutura externa. **Desconectar vínculo Git ou mudar dashboard/integração exige autorização humana específica**, ainda ausente.

## Realizações e impedimento material

| Realização | Estado e evidência |
| --- | --- |
| Patrimônio compartilhado anterior | C00–C11 e checkpoint `eaf9034f576fe84958edc512df9e7b9925fd9527` sincronizados. Treze commits sobre `main` conhecida `cfa65fe37e5aae2113e92dd64c2b410e97f8d16e`; `dev/digitap`/177commits e trabalho anterior preservados. Nenhuma integração em `main`. |
| A — recuperação independente | **PASS no input público fixo**: executor novo com `fork_turns=none`, somente fontes remotas, sem histórico da conversa, recuperou estado/autoridade/limites. Primeira tentativa com exposição a metadados locais ficou PARTIAL; segunda aceita. [Recibo](../operations/cons-01/executive/recovery.json). Não homologa inteligência real, utilidade do produto ou preservação privada. |
| B — controle Git/Vercel | **PREPARADO LOCALMENTE / BLOCKED operacional**. [vercel.json](../vercel.json) usa mecanismo nativo `git.deploymentEnabled:false`, aplicável à raiz efetiva dos projetos conhecidos, sem sobrescrever configuração. JSON/fragmento oficial válidos; eficácia e proteção da primeira introdução não comprovadas sob a vedação de qualquer novo deployment. [Recibo](../operations/cons-01/executive/git-control.json). |
| C — integração | **BLOCKED por B**. Nenhum novo push, PR ou merge. Mandato condicional preservado; não dispensar gates porque `main` não retornou regras obrigatórias. |
| D — fechamento | **PARCIAL**. Checkpoint local registra resultados e limites; não declarar CONS-01 encerrada enquanto B/C impedirem critérios finais. |
| E — direção produtiva | Próximo incremento delimitado no [plano](PROJECT_PLAN.md); nada implementado. Validação empresarial paralela e primeiro cliente pagante continuam propostas/hipóteses, sem pesquisa ou contato novo. |

## Precedência da ocorrência Git/Vercel

O deployment posterior a `eaf9034f576fe84958edc512df9e7b9925fd9527` tem origem Git, READY e target null. A Issue4 relata somente alias de branch na consulta posterior; isso não é auditoria de produção. Os antigos campos `createDeployments:disabled`/dispatch não demonstraram barreira. Não reutilizar aquela previsão como garantia. Foi identificado um projeto conectado ao repositório na raiz, beta sem Git e zero hooks retornados no recorte; contas inacessíveis e mecanismos externos não enumerados ficam fora da conclusão.

O schema completo publicado declarou draft-04 com palavras incompatíveis em seções alheias à candidata e ficou BLOCKED no validador existente. O fragmento oficial `git` e o JSON da candidata passaram; não instalar validador nem flexibilizar schema para fabricar PASS. Ausência de eventos, documentação e sintaxe não são aceite operacional.

## Próxima decisão indispensável e continuidade

**Decisão humana específica:** permitir desconectar somente o vínculo Git do projeto Vercel DigItap, preservando projeto, deployments, produção, domínios, certificados, bancos, autenticação, variáveis e serviços; sem reconexão automática. Nada foi desconectado. Isso pode estabelecer uma barreira verificável para introduzir a política versionada sem um push experimental. A retomada do mandato já autoriza seguir até integração após comprovar a barreira/gates; nenhuma nova missão é necessária.

Evidências sanitizadas em [Operations](../operations/cons-01/executive/README.md); brutos/IDs em armazenamento local protegido. A versão deste checkpoint é o commit que o contém; o SHA compartilhado continua a ser conferido em Git/Issue4, sem hash circular. Reverter a política depois de publicada pode disparar deployment; exige controle e decisão próprios.

DOG-E02 mantém segurança FAIL; ENG-02/isolamento, LAN/repetibilidade e segurança integral permanecem parciais; G6 não iniciado e G7 integral não demonstrado. Nenhum desses bloqueios foi reaberto. Produção não foi operada e testes de produto não foram repetidos. Modelo/tokens/custo/duração desconhecidos: `null`.
<!-- cons01:current:end -->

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




> Copia patrimonial seletiva: o historico integral e os originais privados permanecem preservados na worktree dev/digitap. Referencias a esses originais podem exigir acesso local; o recibo publico agregado fica em operations/cons-01/public-evidence.json. Esta exportacao nao publica uma release nem declara conter todo o historico.
