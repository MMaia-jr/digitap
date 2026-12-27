# Como usar o SitRep no DigItap

O SitRep é a camada **operacional, preenchida pelo responsável da sessão**, não captura
comprovada de conversas/consumo. AGENTS mantém instruções permanentes; contexto canônico,
decisões duráveis; Git, versões; operações, evidências. Comece por
[STATUS_REPORT](../sitrep/STATUS_REPORT.md) e [HANDOFF](../sitrep/HANDOFF.md).
`ESTADO_ATUAL.md` e trechos antigos são históricos, não fotografia operacional atual.

## Responsabilidades dos instrumentos

| Instrumento | Responsabilidade e limite |
| --- | --- |
| [README](../README.md) | Apresentação do empreendimento e referências; não é diário operacional. |
| [Master Context](00-master-context.md) | Identidade, princípios, requisitos transversais e decisões humanas; separar aprovado, hipótese e pendência. |
| [Project Plan](../sitrep/PROJECT_PLAN.md) | Roadmap Mestre/backlog único, precedência, dependências e aceites condicionais; não promete prazos nem concede execução. |
| [Status Report](../sitrep/STATUS_REPORT.md) | Estado operacional comprovado, versão/ambiente, limites, missão/autoridade e evidências; não duplicar relatórios completos. |
| [Handoff](../sitrep/HANDOFF.md) | Próxima realização, como retomar, autoridade e bloqueios essenciais; apontar para o Status em vez de copiá-lo. |
| [AGENTS](../AGENTS.md) | Regras permanentes de engenharia, segurança, autorização e continuidade. |
| [Skill de fechamento](../.agents/skills/digitap-engineering-close/SKILL.md) | Procedimento especializado reutilizável; não é decisão de produto, concessão de acesso ou autorização de publicação. |
| Operations, por missão | Evidências/resultados verificáveis com SHA/hashes, ambiente e limites; bruto privado fora do histórico compartilhável. |

## Separação de ambientes — produção e Beta

| Ambiente | Par canônico e autoridade |
| --- | --- |
| Produção `digitap.com.br` | Status/Handoff da main, com versão Git observada e deployment realmente servido diferenciados; produção apenas no escopo autorizado. |
| Beta de testes | Status/Handoff da branch/PR experimental já existente, apontada pelo Handoff da main; candidato local, hospedado, gate e provas explicitamente separados. |
| Patrimônio comum | AGENTS, ENGs, skills, Master Context e Project Plan da main; reconciliação seletiva no Engineering Close. |

A main não comprova deploy. Registrar domínio/alias, ref/SHA, deployment se observado e autorização do ambiente ao qual pertencem as evidências. Não importar o par Beta sobre o de produção nem replicar o diário experimental na main. A referência de branch é reconferida antes de ação; recibos citam SHAs imutáveis. Um aprendizado comum pode ser integrado independentemente da candidata, sem release de código ou alteração de dados. As regras e portões de promoção permanecem separados.

## Recuperação seletiva e preservação

Os quatro instrumentos centrais têm bloco vigente entre `cons01:current:start` e `cons01:current:end`. Ler inicialmente Status/Handoff até o marcador final e conferir Git; do contexto/plano, recuperar apenas requisitos/decisões e fila pertinentes. Exemplo somente leitura:

```sh
sed -n '1,/^<!-- cons01:current:end -->$/p' sitrep/STATUS_REPORT.md
rg -n '^#{1,3} ' docs/00-master-context.md
```

Não carregar históricos inteiros por padrão. Para divergência, origem de decisão, contrato, autoridade ou evidência, abrir a seção original necessária e registrar caminho/seção/data/versão; ampliar a leitura até recuperar os controles aplicáveis. O bloco vigente sintetiza e aponta; o histórico preserva o registro original. Uma nota histórica pode conter decisão ainda válida: não descartá-la por estar após o marcador, nem tratar autorizações antigas como novas concessões.

No fechamento, atualizar o bloco vigente de cada instrumento conforme sua responsabilidade; novas evidências ficam na operação, sem replicação integral de logs. Se uma decisão/síntese anterior for substituída, preservar sua versão no histórico ou em fonte versionada recuperável, antes de sobrescrever; alterações não commitadas também precisam de preservação explícita. Não apagar arquivos, worktrees, evidências ou dados por aparente obsolescência. Marcar supersessão e manter FAIL/BLOCKED/INCONCLUSIVE e limites de medida.

A sessão seguinte deve recuperar: identidade, capacidades, decisões, missão, autorização, próxima realização, bloqueios e evidências/histórico. Validar proporcionalmente: referências/formatos e hashes com o verificador existente; revisão humana de coerência. Sem novo ensaio de produto ou auditoria para fechar documentação. Autorrevisão não equivale a homologação independente. Inteligência/continuidade produtiva, segurança/privacidade, soberania e qualidade mantêm igual peso, com resultados de técnica, segurança, inteligência e utilidade discriminados.

No preparo de versionamento, selecionar caminhos explícitos e revisar seu diff integral, inclusive alterações anteriores neles; manter código e dados fora do pacote documental. Reconferir hashes/índice e ambos os gates de diff antes de commit autorizado. Push requer ainda revisão de conteúdo/metadados/ancestralidade e autorização própria. Não executar helpers de SitRep com auto-commit como consequência desta orientação.

## Portões do código local à produção

A ENG-10 vincula uma candidata e suas provas aos efeitos autorizados. Reutilize
o [preparador de release](../scripts/prepare-release-manifest.mjs) e os artefatos
ENG-09 aplicáveis. Seu recibo registra preparo local, sem conceder autoridade.
Um checkpoint no SitRep referencia a origem e o destino, o SHA ou hash, as provas
válidas, pendências e a decisão que permite avançar. Use o registro da PR para o
diff e sua disposição, conforme a [ENG-08](COMO-REVISAR-ENTREGAS.md#ciclo-de-vida-das-pull-requests).

| Portão | Entrada e autoridade | Saída e encerramento |
| --- | --- | --- |
| Local e worktrees | Executor identifica base, alterações pendentes, escopo autorizado, isolamento e verificações proporcionais. | Diff e resultados identificados por hash, com pendências e referência de custódia recuperável. Trabalho interrompido fica preservado no checkpoint, sem remover a worktree. |
| Commit local | Executor confere índice, origem/autoria, ausência de segredos ou arquivos fora do escopo e evidências do recorte. Confirma que a autorização inclui versionar. | Commit e árvore conferidos, com a origem preservada. O recibo fixa o SHA local e o que segue pendente. |
| Push de branch | Executor confirma destino, divergência, autoridade para compartilhar o conteúdo, gatilhos e efeitos permitidos de CI/CD. | Ref remota conferida pelo SHA e efeitos observados registrados. Divergência, gatilho incerto ou custo incompatível bloqueiam o avanço. |
| PR e revisão | Executor e revisor aplicam o portão ENG-08, com Issue/delta, base, escopo, exclusões, reúso, critérios e responsável. A abertura exige autorização aplicável. | Parecer sobre HEAD identificado, achados materiais com disposição e condição de saída registrada na PR. |
| Integração à main | Executor apresenta o HEAD revisto, a base atual, checks requeridos, impacto de CI/CD e caminho de reversão. Fundador autoriza o alvo e os efeitos admitidos. | Ancestralidade ou equivalência do delta e CI efetivo conferidos na main. Incidente ou efeito imprevisto interrompe o avanço e segue o rollback autorizado. |
| Preview e homologação hospedada | Fixar candidata, projeto Vercel, banco, audiência, prazo, franquia e custo. Confirmar isolamento, proteção, backup ou reversibilidade aplicáveis e autorização explícita para deployment e efeitos remotos. | Registrar ID/versão servida, jornadas e negativas pertinentes. GPT avalia homologação com revisão do Muse. No fim da janela, retirar apenas recursos temporários autorizados, revogar concessões e conferir histórico e aliases. |
| Promoção da Beta | Homologação do recorte exato, aceite humano, validação de compatibilidade e continuidade, versão anterior recuperável e autorização específica do fundador para o alias Beta. | Conferir novo alvo, jornada mínima, monitoramento e gatilho de reversão. Produção conserva seu próprio portão. |
| Release em produção | Fundador autoriza a versão e o alvo de produção após conferir evidências, compatibilidade de dados, janela, responsáveis e rollback. | Conferir domínio e versão servida, estado das dependências e condição de encerramento da janela. Qualquer rollback segue o escopo aprovado e preserva histórico. |

Registre cada estado pela sua evidência: **implementado** pelo diff,
**testado** pelas verificações do recorte, **versionado** pelo commit local,
**compartilhado** pela ref remota, **integrado** pelo delta na main,
**homologado** pelo parecer sobre a jornada no ambiente e versão corretos,
**aceito** pela decisão humana e **disponibilizado** pela versão realmente
servida à audiência definida. Instância READY indica estado do deployment.
A disponibilidade para a audiência e os aceites requerem evidências próprias.

Antes de push ou merge, leia os gatilhos e filtros do workflow na versão
pertinente, as regras do GitHub e os consumidores, vínculos Git, branches-alvo e
aliases do Vercel. Confira custos e franquias aplicáveis. Markdown está sujeito
aos mesmos gatilhos do ref quando não há filtro por caminho. Se a leitura não
permitir determinar os efeitos, pare no portão correspondente. Após uma ação
autorizada, compare refs, execuções, deployments e aliases com o pré-voo.

Marcos pode autorizar um lote completo por incremento. Registre o responsável,
SHA ou faixa de alterações admitida, refs, ambientes, dados, prazo, teto de
despesa, efeitos autorizados, condições de interrupção e reversão. O executor
escolhe os comandos dentro desse envelope. Mudar efeito, risco, autoridade ou
alvo de forma material exige nova decisão focal.

## Implementação observada na ENG-01

CLI instalada0.3.1; MANIFEST/baseline local0.2.0 preservados, sem reinit/upgrade ou cópia
de comandos externos. Não há `.claude/commands/` neste repo. Os hooks declarados em
`.codex/config.toml` **não têm execução efetiva comprovada**. Não os modificar nesta missão.

- `getsitrep --version`, `--help` e `session-start` leem configuração/estado na versão
  inspecionada. `session-start` não cria tracker nessa implementação. A saída depende
  de headings específicos e não substitui a leitura da fotografia e das fontes.
- `plan`, `progress` e `report` consultam plano/dados. Contagens de fases requerem tabela
  `Progress Dashboard`; ausente, não há denominador. Não inventar progresso para satisfazer CLI.
- `session-end` exige resumo externo em `--data`/stdin para foco, tarefas, decisões,
  evidências e próxima ação. Sem ele grava placeholders. Não mede tokens, modelo ou custo.
- `session-end`, `capture`, `plan-update`, `selfheal`, `handoff`, `dashboard` e `init`
  podem escrever e fazer commits. O helper pode incluir alterações já staged de outra
  origem. Não executá-los sem revisão do índice e autorização operacional.
- `sitrep` pode escrever tracker existente; `nudge-check` grava estado efêmero.
  Não os anunciar como leitura estrita sem conferir implementação.

## Procedimento de continuidade

1. Conferir HEAD/branch/status/worktrees; ler fotografia vigente e handoff. Histórico
   nunca concede nova autorização. Não remover worktrees sem inspecionar seus diffs.
2. Consultar somente decisões/evidências pertinentes; conferir fonte publicada distinta
   do HEAD local e do checkpoint documental. Registrar autoridade e escopo antes de agir.
   Aplique a [verificação de reúso](../AGENTS.md#eng-01--verificação-de-reúso)
   antes de recomendar intervenção. No [Status](../sitrep/STATUS_REPORT.md#eng-01--verificação-de-reúso),
   mantenha uma seção vigente para a decisão em foco. Referencie outras decisões
   pelo checkpoint da missão. Use os seis rótulos na ordem indicada, um por linha.
   Em Fonte, indique SHA/hash (7 a 12, 40 ou 64 dígitos hexadecimais) ou
   link com `#issuecomment-` ou `#discussion_r` seguido do ID.
   Em Última prova, inicie com `AAAA-MM-DD, `. Em Limite e Ação, use a categoria
   seguida de ` — ` e da justificativa. Para CONSTRUIR, inclua no Limite a referência
   que comprova a lacuna. Sem decisão material ao renovar a fotografia, basta
   `Sem decisão de reúso — motivo` nessa seção. Preserve o registro anterior.
   Rode `node --test operations/eng-01/reconciliation.test.mjs`. O teste confere
   a estrutura da decisão vigente. A revisão verifica se as fontes a sustentam.
   Para conferir outra worktree autorizada a partir desta versão, use
   `DIGITAP_MEMORY_GUIDANCE_ROOT=../outra-worktree node --test operations/eng-01/reconciliation.test.mjs`.
   O teste adicional lê os documentos do destino sem rodar o código dele.
   Falha em branch antiga indica divergência a reconciliar, sem atualização automática.
3. Antes de parada/transferência, atualizar STATUS_REPORT (estado), PROJECT_PLAN (fila,
   se mudou), HANDOFF (instrumentos/retomada) e sessão em `.sitrep-data.json`/history.
   Preservar sessões antigas. Usar o formato já presente e referências, sem duplicar logs.
4. Registrar SHA realmente testado ou manifesto de hashes do código ainda não commitado,
   falhas/bloqueios/tentativas, decisões relevantes e próxima ação permitida. O SHA do
   próprio fechamento é recuperado por Git, evitando hash circular dentro do commit.
5. Validar JSON/links/diff; revisar escopo; solicitar aprovação operacional de staging e
   commit. Preferir atualização manual revisada quando CLI normaliza dados desconhecidos
   para zero ou faz auto-commit. Não chamar session-end para fabricar telemetria.

## Métricas e limites

Tokens, custo, modelo e duração indisponíveis: **null**, com fonte/limite explícitos.
Zeros das sessões001/002 são placeholders históricos, não medições. A CLI converte `null`
em `$0.00` em alguns resumos. Além disso, `session-end` regrava totais desconhecidos
como números parciais por normalizar `(valor || 0) + incremento`; manter fechamento manual
enquanto esse comportamento existir. A CLI usa rateio igual por tarefas concluídas, não custo medido
por tarefa. Os totais não disponíveis continuam null no JSON; saída formatada não os valida.
Não coletar indiscriminadamente sessões privadas nem mudar `costSource` esperando medição.
Contagem de chamadas relatada pelo agente não é contagem auditada de tokens/custo.

O MANIFEST externo é preservado como referência de versão; divergências observadas ficam
nesta orientação local. Não depender de `/pulse`, ausente no registry instalado. Não há
suite SitRep nesta worktree; documentação é validada estruturalmente. Mudança futura de
scripts exigirá TDD e autorização própria quando fora do escopo.

## Observabilidade ENG-03

[Coletor, fontes, limites e execução — disponibilidade restrita](ACERVO-RESTRITO.md#ref-dd5fef27800f) registram
snapshots por missão em `history/sessions/*-metrics.json`, referenciados por
`engineering_observability` no JSON SitRep. Rodar o coletor com fontes/turnos
explicitamente autorizados é tarefa do agente; não exige captura manual de tokens.
Não usar o writer global que converte null em zero. O registro preserva sessões e
rollups antigos, sem preencher custos ausentes. Na retomada, ler o snapshot e o
escopo/asOf antes de tentar nova coleta. Capacidades parciais seguem a fila do
PROJECT_PLAN e a decisão cumulativa canônica, sem repetir homologações válidas.

## Skill de fechamento ENG-04

Para consolidar uma missão use `$digitap-engineering-close`, versionada em
[.agents/skills](../.agents/skills/digitap-engineering-close/SKILL.md). Se o host não
a listar, o agente pode ler esse arquivo explicitamente e registrar essa modalidade;
não modificar configuração global. O [formato de intervenções — disponibilidade restrita](ACERVO-RESTRITO.md#ref-a6b9a2b17ed1)
complementa o coletor existente opcionalmente, preservando campos históricos.
Não há hook automático de captura humana nem autoridade implícita para commit.
