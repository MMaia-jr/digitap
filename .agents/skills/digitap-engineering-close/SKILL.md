---
name: digitap-engineering-close
description: Consolidar métricas e preparar um checkpoint verificável de uma missão de engenharia do DigItap com SitRep e evidências locais. Use no fechamento ou handoff; não para publicar releases, homologar o produto ou conceder acesso.
---

# Fechar uma missão de engenharia do DigItap

Use a partir da raiz do repositório. Entradas: missão, escopo autorizado na sessão,
evidências pertinentes e checkpoint inicial. Se faltarem, recupere somente
`sitrep/STATUS_REPORT.md`, `sitrep/HANDOFF.md` e Git; não reconstrua conversas.
AGENTS.md rege execução; o contexto canônico rege decisões; esta skill não concede
permissões e não substitui essas fontes.

## Entrada seletiva e responsabilidades

Leia inicialmente apenas o bloco vigente de Status/Handoff, até `<!-- cons01:current:end -->`, e confira Git. Recupere contexto/plano e Operations pelo requisito, decisão, fila ou evidência pertinente; histórico somente para origem, conflito, controle ou critério necessário. Amplie a leitura quando esses fundamentos estiverem incompletos. Não reconstruir conversas nem apagar patrimônio para reduzir contexto.

A [matriz de responsabilidades](../../../docs/COMO-USAR-SITREP.md#responsabilidades-dos-instrumentos) separa apresentação (README), decisões/requisitos (Master Context), roadmap/backlog (Project Plan), estado (Status), retomada (Handoff), regras permanentes (AGENTS), procedimentos (skills) e evidências (Operations). Atualize o instrumento dono da informação e referencie os demais; não produza cópias integrais de relatórios em cada arquivo.

Ao fechar, registrar separadamente técnica, segurança/autoridade, inteligência e utilidade produtiva, conforme o escopo. Inteligência cooperativa e continuidade produtiva têm o mesmo peso de segurança, privacidade, soberania e qualidade; não declarar uma dimensão aprovada com evidência de outra. Gateway simulado, teste ou persistência não demonstram, por si, inferência real ou benefício humano. Se uma dimensão não foi avaliada, registrar esse limite sem criar um ensaio fora da autorização.

Checkpoint operacional de interrupção/transferência é obrigatório mesmo com FAIL/BLOCKED, conforme o procedimento de revisão: o FAIL obrigatório impede o aceite da entrega e seu commit, sem impedir registrar estado, evidências e próxima ação. Não apresentar um checkpoint de interrupção como entrega aprovada.

Para fechamento exclusivamente documental, reutilizar `scripts/verify-engineering-artifacts.mjs` e validações de formatos/referências/hashes pertinentes. Não repetir auditorias, testes de produto ou experimentos já encerrados. No preparo de versionamento seletivo, produzir seleção explícita, versão/hashes e limites da revisão; alterações anteriores em arquivos selecionados também precisam de inspeção. Preparação não autoriza staging/commit/push/deploy. Preservar íntegros os históricos e qualquer trabalho fora do recorte; atualizar somente entradas vigentes e novas decisões, sem empilhar o mesmo relato nos quatro instrumentos.

## Verificar a decisão de reúso

Recupere a [verificação da ENG-01](../../../AGENTS.md#eng-01--verificação-de-reúso) da entrada da missão. Confira se a evidência continua válida e se a intervenção preservou o que já funcionava. No Handoff, aponte para o registro e a próxima verificação. Se o agente seguinte não acessar a fonte, explicite o limite e preserve a decisão como pendente. Não peça ao titular que transporte material já acessível.

## Curadoria de aprendizado sem duplicação

Ao fechar uma missão, selecione aprendizado somente quando houver ganho material reutilizável, sem criar catálogo ou banco paralelo nem varrer conversas e arquivos privados indiscriminadamente:

1. **Localizar:** consulte a fonte original em Git/SitRep/Operations, conversas explicitamente fornecidas e, quando legitimamente acessível, a Memória Viva autenticada. Registre caminho, autoria, versão/SHA, data e limites. Para uma decisão ou resultado que mude a ação, inclua o localizador exato (arquivo e seção, comentário ou recibo permitido) para outro executor recuperar a prova. Compartilhe detalhes restritos somente em canal autorizado. Em público use referência sanitizada ou omita o localizador se ele revelar informação protegida. Acesso indisponível é `NÃO_VERIFICADO`, não prova de inexistência.
2. **Comparar:** confronte conteúdo e finalidade com fontes vigentes e candidatas pendentes, inclusive entre títulos ou `sourceKey` diferentes. Se equivalente em fonte durável e recuperável, apenas referencie. Se existir apenas como conversa temporária, poderá justificar uma única candidata; se contradizer ou substituir, identifique a diferença e preserve a proveniência anterior. Se o hash divergir, compare cada versão com sua origem antes de concluir perda ou adulteração.
3. **Selecionar:** proponha somente fatos, hipóteses qualificadas, decisões humanas ou realizações verificadas capazes de orientar trabalho posterior, com autoria, fontes, limites e finalidade de reutilização. Não copie transcrições integrais, logs ou paráfrases redundantes. Se uma lacuna impedir a comparação, marque INCONCLUSIVO quanto à novidade e indique a verificação mínima. Não deduza ausência nem crie uma candidata por incerteza.
4. **Autorizar:** diante de novidade, prepare apenas candidata privada no contrato de importação existente e com chave estável; nunca invente presença, IDs ou consentimento. Titular revisa/autoriza a importação nativa, que precisa de recibo, reconsulta e verificação de acesso. Uma fixture sintética não comprova acesso real. O MCP público era sintético no checkpoint de 09/12/2026; reavalie seu estado antes de qualquer afirmação posterior.

Quando houver aprendizado material a transmitir, use as sete perguntas [ganha-ganha do TxAI/Muse](https://github.com/MMaia-jr/digitap/blob/1fd6d342ecd0c2c39b5269c636d923dbf998e03e/contribuicoes-txai/ROTINA-DOCUMENTACAO-GANHA-GANHA.md) como repertório, sem exigir sete seções. Na evidência existente, indique o que a realização ensina, o que falta aprender, o que se aprendeu e com quem. Distinga a construção observada da reconstrução posterior do método. Para trabalhos complexos, explique como reproduzir, como usar e onde quebra. Se houve ensaio, registre separadamente o que outro executor reproduziu e o que conseguiu aplicar em outra situação, com ajuda e limites observados. Em correção simples, a regressão e seu limite podem bastar. Preserve autoria, proveniência e direitos. A transmissão não autoriza divulgar, importar ou reutilizar material restrito.

Sem conhecimento novo após comparação suficiente, registre no checkpoint "nenhuma nova memória necessária", com as fontes consultadas e eventuais lacunas. Uma futura automação pode sugerir candidatas no fechamento, mas nunca importar sem a decisão humana pertinente.

## Gatilhos de registro, consolidação e reúso

Registrar é preservar o fato/decisão/evidência na fonte da missão; consolidar é
qualificar novidade e dar destino ao aprendizado; incorporar é alterar o
instrumento canônico sob autoridade; reutilizar é demonstrar efeito em execução
posterior. Esses momentos não precisam coincidir. Usar os instrumentos existentes,
sem abrir nova frente, repetir provas, empilhar comentários ou criar novo gate.

| Evento | Registro na ocorrência | Consolidação/incorporação |
| --- | --- | --- |
| Comentário, sugestão ou repetição sem novidade material | Nenhum novo registro além do trail existente. | Nenhuma; referenciar equivalente. |
| Hipótese nova material | Registrar como hipótese, fonte e menor verificação. | Só com resultado que mude a ação; não converter hipótese em fato. |
| Orientação nova do fundador | Registrar proveniência, escopo, efeito e autoridade; distinguir decisão de proposta. | Se for regra permanente aprovada, incorporar às ENGs/instrumento dono; se situacional, manter na missão. |
| Erro, falha de teste ou descoberta material | Preservar esperado/observado, evidência negativa, condição e não repetição; distinguir causa confirmada de suspeita. | Ao estabelecer causa ou forma verificável de evitar repetição, incorporar procedimento, guard/regressão ou regra pertinente. Se inconclusivo, preservar limite e gatilho de retomada. |
| Teste bem-sucedido | Registrar prova, versão, ambiente, alcance e limites. | Só incorporar aprendizado/capacidade nova; PASS repetido não exige nova memória. |
| Implantação experimental ou produção autorizada | Registrar alvo, versão/deployment, portões, resultado e reversão no Status/Handoff do ambiente. | Engineering Close do incremento; jamais inferir promoção de um ambiente por prova de outro. |
| GOAL atingido | Registrar aceites e provas do escopo. | Engineering Close obrigatório e reconciliação seletiva, sem novo portão de entrega. |
| GOAL bloqueado, interrompido, transferido ou cota próxima do fim | Checkpoint imediato antes de perder a sessão (inclusive aviso de 5% de cota); preservar próximo ato, FAIL/BLOCKED/INCONCLUSIVE. | Consolidar apenas aprendizado material já estabelecido; manter lacuna e destino dos demais. Não apresentar interrupção como sucesso. |

Para cada aprendizado material no fechamento, responder no registro existente,
sem criar relatório separado:

1. **O que aprendemos que não sabíamos?** Indicar evidência e distinção entre fato,
   hipótese e decisão, bem como versão/ambiente.
2. **Onde foi incorporado?** Indicar destino, caminho e SHA/hash (ou pendência
   explícita com responsável e condição); equivalente já existente é referenciado.
3. **O que evita ou habilita?** Especificar erro, retrabalho, esforço ou dependência
   evitável; medida desconhecida fica NÃO MEDIDA, sem inventar economia.
4. **O reúso foi demonstrado?** Indicar prova e limites da execução que aproveitou
   o aprendizado, inclusive outra sessão/inteligência quando houver; sem prova,
   marcar NÃO DEMONSTRADO. Não exigir ensaio novo só para preencher esse campo.

Registrar fatos imediatamente se a perda de contexto ou repetição for material.
Consolidar no primeiro ponto seguro e autorizado, no fluxo da execução, e
reconciliar patrimônio comum no Engineering Close já previsto. Sem novidade,
declarar nenhuma nova memória necessária. Curadoria sanitizada, autoridade,
privacidade, segregação de ambientes e portões existentes continuam obrigatórios.

### Fechamento progressivo e saída de repetição

- No primeiro incremento material, abra ou atualize o registro de fechamento já usado pela missão. A cada mudança que afete a retomada, acrescente somente o delta. Guarde referência à versão ou diff, prova e resultado observados, limites, pendência e próximo ato executável. Referencie recibos existentes. Sem atualização por mensagem nem commit obrigatório por etapa.
- Se uma prova falhar e o código mudar, mantenha o resultado ligado à versão ensaiada. Marque a correção como **sem reconfirmação** até haver evidência sobre os bytes corrigidos. Recupere os PASS ainda válidos e selecione só o caso falho e regressões afetadas.
- Antes de repetir uma consulta, teste ou informe, identifique o que mudou ou qual decisão o resultado pode alterar. Se nada mudou, execute a próxima ação útil autorizada. Se depender de evento externo, de recurso indisponível ou de autorização, registre a condição de retomada uma vez e pare. Respeite vigias de segurança e esperas limitadas já autorizadas.
- Ao receber ordem de encerrar ou sinal de esgotamento, priorize o fechamento seguro e salve imediatamente o checkpoint parcial, mesmo sem manifesto completo. Se não puder gravar, devolva um único recibo sanitizado com o que ficou sem persistir. Não mantenha o GOAL em repetição para obter PASS. Na retomada, comece pela primeira lacuna registrada.

### Continuidade operacional e acionamento cooperativo

Quando a entrega criar ou alterar uma capacidade operacional, responder no
fechamento existente: **o que continua funcionando se a sessão terminar e a
cota do construtor acabar?** Indicar a capacidade incorporada, as dependências
removidas ou restantes e a via de saída. Referenciar código, testes e instruções
mínimas já mantidas para que outro operador autorizado possa iniciar, parar,
diagnosticar, restaurar e substituir o executor, sem segredos ou contexto
exclusivo da conversa. Completar apenas as lacunas no instrumento existente.

**Transferência de conhecimento e independência de fornecedor.** Para qualquer
usuário do DigItap, manter no README, ENGs, documentação operacional e
Engineering Close já pertinentes o contrato comum (ingresso, escopo e mandato,
interfaces, exemplos executáveis, respostas/negativas, recibos e revogação),
razões das decisões, instalação/configuração, diagnóstico, recuperação,
substituição e provas reproduzíveis. Outra pessoa ou qualquer agente de sua
confiança, com autorização e capacidades próprias, deve conseguir operar,
manter, reparar e evoluir a capacidade sem acesso à sessão, conta, memória,
cota ou conhecimento exclusivo do construtor. Não vincular o procedimento a
um fornecedor quando o contrato comum bastar; explicitar lacunas e a via de
saída de dependências indispensáveis. Preservar patrimônio, consentimento,
segregação e autoridade; jamais copiar credenciais ou tratar documentação como
concessão. Nas entregas de emancipação, distinguir documentação disponível,
reprodução independente observada e operação autônoma real. Aproveitar uma
retomada ou prova de aceitação já pertinente por outro operador; sem evidência,
registrar NÃO DEMONSTRADA no fechamento existente. Não criar novo relatório,
portão genérico ou teste redundante.

Usar a evidência disponível para distinguir execução assistida, execução local
isolada e operação autônoma no ambiente pretendido. Para afirmar despertar
autônomo, vincular o encerramento prévio da sessão do construtor à detecção de
uma demanda posterior, execução e confirmação do resultado sem repasse manual.
Uma prova local com dados de teste não comprova entrega na Beta. Sem evidência,
marcar a capacidade específica como NÃO DEMONSTRADA e indicar a menor prova
pendente. Não repetir ensaios válidos, abrir novo portão ou gerar relatório à parte.

No fechamento de um ciclo cooperativo, além do contexto, preservar no instrumento
existente o localizador autorizado do cliente capaz, ambiente, operação/atividade,
recibos, estado do mandato (sem credencial), próxima ação e impedimento. Verificar
se a retomada exige a mesma sessão ou consegue renovação legítima; não confundir
recuperação documental com recuperação de identidade. A custódia dos segredos
permanece fora de Git, chat, Journal e Memória Viva. Um resultado parcial ou
incerto exige a consulta/confirm já existente, nunca reenvio cego.

Para o acionamento, antes de construir outro mecanismo, conferir ALE, Despachante,
fila/eventos e Journal efetivamente existentes, com versão e última prova.
Distinguir: regenerar contexto, recuperar uma relação autorizada, detectar tarefa,
despachar ao cliente capaz, execução e retorno confirmado. Em cada transição
registrar estado e correlação, verificar mandato/escopo/prazo, bloquear ambiguidade
e impedir efeito duplicado; não automatizar aprovação do titular nem presumir
capacidade de um cliente inacessível. Usar recibos anteriores para qualificar
etapas já provadas; aferir apenas a lacuna material autorizada. Nível de acionamento
autônomo e continuidade entre conversas permanecem NÃO DEMONSTRADOS até prova
específica. Referência: [encerramento ASTRA](https://github.com/MMaia-jr/digitap/pull/46#issuecomment-8113512734).

## Identificar o ambiente do fechamento

Conferir o par Status/Handoff do ambiente real da missão e a regra compartilhada
vigente na main. Para produção, usar o par da main; para Beta, usar o da branch/PR
experimental indicada no Handoff principal. Identificar ref/SHA, domínio/alias,
deployment observado ou NÃO VERIFICADO e autoridade. Atualizar apenas o par dono
do estado; não promover PASS local/Beta a produção. Conhecimento reutilizável
independente segue a reconciliação abaixo; não fazer merge de estados ou código
experimental por consequência do fechamento.

## Reconciliar o patrimônio reutilizável das ENGs

Durante o fechamento já previsto, confrontar somente os instrumentos pertinentes
à missão e os deltas de aprendizagem ainda locais (worktrees, skills específicas
do projeto, scripts, procedimentos e regressões autorizadamente acessíveis) com
a versão da main. Esta reconciliação faz parte do Engineering Close, não é uma
auditoria integral, um novo GOAL ou um portão adicional de entrega.

1. Identificar novidade material e dependências por caminho, SHA/hash e prova
   existente. Equivalente na main: referenciar. Não acessível: NÃO VERIFICADO;
   atribuir a conferência ao executor que possui acesso legítimo, sem solicitar
   transporte manual ao fundador.
2. Regra permanente vai ao AGENTS; procedimento à skill/guia existente; instrumento
   independente e regressão a Operations/tests. Preferir o próprio artefato
   reutilizável sanitizado, com entradas configuráveis, precondições, resultados
   negativos e recuperação; não depender de caminhos pessoais, instalação ou
   credencial específica. Não alterar um script qualificado só para torná-lo
   portátil sem evidência e autorização. Código ou instrumento acoplado à
   candidata fica na PR até integração autorizada; preservar versão e localizador.
3. Separar publicação de patrimônio de promoção de produto. Backups, segredos,
   dados pessoais, logs brutos e acervo restrito permanecem na custódia legítima;
   referenciar a capacidade e o limite em resumo sanitizado, não copiar bytes
   privados. Integrar à main apenas o delta autorizado e independente em commit
   documental/de engenharia seletivo, com verificação proporcional ao delta.
   Não reexecutar testes de produto aprovados nem fazer merge da candidata.
4. No checkpoint, citar o commit da main e o remanescente local/privado ou
   dependente da PR, com motivo e destino. Não declarar reconciliação completa
   sem conferência das fontes realmente acessíveis. Se a cota ameaçar terminar,
   preservar imediatamente o checkpoint e o próximo ato; retomar a entrega
   antes de qualquer inventário não imprescindível.

## Recuperar e escolher o necessário

1. Confira HEAD, branch, `git status --short` e arquivos staged. Compare com a base
   indicada e preserve alterações preexistentes. Divergência não autoriza reset.
2. Localize os critérios e evidências da missão em `operations/`. Confira a versão
   efetivamente testada (SHA ou hashes para arquivos ainda não commitados).
   Um relatório histórico aprovado não prova alterações posteriores.
3. Leia [o guia SitRep](../../../docs/COMO-USAR-SITREP.md) somente para opções de
   continuidade/coleta necessárias. Para metadados Codex e limites leia
   [as fontes ENG-03 — disponibilidade restrita](../../../docs/ACERVO-RESTRITO.md#ref-35d55719ff30).

Os caminhos dos links são relativos à pasta desta skill; comandos são relativos
à raiz do repositório.

## Consolidar métricas sem nova auditoria

Com spec local de fontes/sessões/turnos explicitamente pertinentes e autorizados:

```sh
node scripts/sitrep-observability.mjs --spec /private/tmp/MISSAO-sources.json --output sitrep/history/sessions/MISSAO-metrics.json --sitrep sitrep/.sitrep-data.json
```

Troque MISSAO pelo identificador real. Não reutilize um spec de outra missão.
O formato do spec está no [procedimento existente — disponibilidade restrita](../../../docs/ACERVO-RESTRITO.md#ref-dd5fef27800f).
Sem fonte autorizada, registre consumo null e siga com evidências disponíveis;
não varra históricos nem leia auth.json para completar campos.

Para intervenções humanas observáveis acrescente `--human-events CAMINHO.json`;
[formato e semântica — disponibilidade restrita](../../../docs/ACERVO-RESTRITO.md#ref-a6b9a2b17ed1).
Registre solicitações e resultados separadamente, nunca inferindo uma concessão.
Sem registro, a métrica é desconhecida; não atribua tempo humano.
Não some snapshots cumulativos, cache/reasoning aos totais ou cotas a custos.
Capture uma vez perto do fechamento, registrando asOf e trabalho posterior excluído;
não faça ciclos de coleta para prometer completude. Falha do coletor não autoriza
editar números ou aprovar o gate; preserve erro, corrija só no escopo ou registre
BLOCKED e use continuidade documental sem inventar telemetria.

## Verificar e preservar autoridade

- Se for necessária execução ai-jail, consulte o [parecer sintético — disponibilidade restrita](../../../docs/ACERVO-RESTRITO.md#ref-61873b1120b3): perfis finitos históricos não autorizam novas cargas. Use executor nativo autorizado como fallback; não injete confirmações ou exponha sockets, MCP e credenciais.
- Execute somente verificações proporcionais ao diff. Para scripts, regressões
  pertinentes e lint; para documentos, formatos/referências. Avalie saída e exit
  de cada gate antes da próxima mutação. FAIL obrigatório impede checkpoint.
- Revisão independente quando exigida recebe critérios/artefatos, sem conclusões
  antecipadas. Se indisponível, preserve BLOCKED; não substitua por autorrevisão.
- Revise o diff integral e os arquivos staged, inclusive segredos/dados privados.
  Execute `git diff --check` e `git diff --cached --check` separadamente e verifique
  cada exit. Não combine com comandos que mascarem falhas, nem commite antes do gate.
- Staging/commit exigem autorização operacional vigente e gate nativo quando
  aplicável. Não use esta skill como autorização. Sem ela, deixe patch revisável
  e registre precisamente o próximo requisito; nenhum push/deploy é implícito.

## TDD e encerramento de operações de infraestrutura

- Separe os orçamentos de preparação, intervenção, verificação e recuperação. Não confunda expiração de orçamento com defeito técnico. Preserve checkpoints válidos para evitar retrabalho. A janela operacional começa somente após os gates de prontidão; esgotamento isolado não exige reverter código validado que preserve os invariantes.

- Uma alteração de interface ou contrato exige validação de seus consumidores reais e dos respectivos testes de integração. Testes focais não substituem a suíte de regressão integrada. A suíte de regressão pertinente deve passar antes de apresentar um procedimento como preparado para intervenção material.

- Toda operação de infraestrutura deve distinguir precondições iniciais,
  invariantes durante a execução, condições de transição e pós-condições.
  Um gate correto avaliado na fase errada constitui um defeito do procedimento.
- Antes de desenvolver soluções alternativas para comportamentos anômalos de
  dependências, verificar bugs conhecidos, regressões, versões afetadas, correções
  oficiais e testes upstream. Confrontar o mecanismo com as evidências locais;
  distinguir correspondência comportamental de causa estrutural comprovada.
  Uma correção disponível não autoriza atualização nem repara necessariamente
  estado já corrompido.
- Para start/stop/restart, rede, volume, backup/restore ou recovery, aplicar TDD
  também à operação: RED do contrato, ensaio físico descartável sem dados reais,
  falhas/recuperação pertinentes e só depois intervenção real especificamente
  autorizada. Testes do verificador não homologam a operação verificada.
- Uma inspeção que apenas imprime JSON/status não é um gate abortivo. Validar
  explicitamente o resultado antes da próxima ação; não agrupar mutações
  dependentes antes dessa decisão.
- Reutilizar os gates existentes. Não declarar isolamento por `inspect` de um
  container pausado: no incidente local o unpause restaurou binds antigos até
  sem endpoint. Homologar ciclo completo e conectividade positiva/negativa.
- Volume de DB em container pausado continua em uso; antes de iniciar substituto,
  exigir zero writers ativos no volume. Backup precisa corresponder ao estado
  quiescente; Mailpit temporário requer SQLite/WAL/SHM, não apenas export posterior.
- Fechamento do incidente exige disponibilidade, integridade, rede, recuperação,
  regressões, startup canônico, repetibilidade e jornadas comprovadas. Usar
  `node operations/productive-memory/local-unblock/network-binding/check.mjs --accept-receipt RECIBO`
  para conferir cobertura; validar as evidências referenciadas separadamente.
  PASS parcial/unitário, receipt sem fonte ou campos desconhecidos não fecham o
  incidente. Se a operação material não estiver homologada/autorizada, parar só
  essa operação e registrar estado exato, custos observáveis e desconhecidos.

## Entregar continuidade

Atualize somente a fotografia vigente no SitRep/handoff e as decisões duráveis
novas no contexto canônico. Referencie as evidências; não duplique relatórios.
Registre resultado, falhas/bloqueios, rollback seletivo, versão testada e próxima
ação autorizada. Após checkpoint confira HEAD e worktree; divulgue somente os
artefatos sanitizados. PASS do procedimento não significa segurança integral,
publicação ou validação humana do produto.
