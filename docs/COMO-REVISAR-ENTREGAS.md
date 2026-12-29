# Revisão proporcional e verificável

Procedimento ENG-08. AGENTS rege execução e autoridade; a
[seleção de executores](COMO-SELECIONAR-EXECUTORES.md) rege modelo/reasoning.
Estado fica no SitRep, evidências na operação pertinente. Não há novo framework,
skill, aprovação automática, configuração ou permissão.

## Escolher a modalidade

| Modalidade | Quando usar | Evidência necessária |
|---|---|---|
| R0 determinística | JSON, hashes, testes, lint, tipos e comparação objetiva | comando, resultado/exit e versão/hash pertinentes; não substituir por opinião |
| R1 autorrevisão | alteração simples, reversível, protegida e baixo risco | diff inspecionado e gates pertinentes; não chamar independente |
| R2 independente | implementação relevante, refactoring funcional, múltiplos componentes ou julgamento não determinístico | outro contexto sem conclusão desejada; diff/contrato e execução focal própria |
| R3 adversarial/especializada | autorização, privacidade, concorrência, transações, integridade e efeitos de alto impacto | contraexemplos, casos negativos e gates físicos pertinentes; simulação não prova SQL/bytes reais |
| R4 humana | autoridade, estratégia, governança, aceite de risco não delegado e validação humana | decisão expressa; pedido, silêncio ou exit0 não são concessão |

Combinar modalidades pelo risco; não exigir modelo para cálculo R0 nem revisão
integral de cada typo. R4 não é substituída por votos/modelos. Diversidade de modelo
não prova independência; revisores não recebem permissões maiores por sua função.

## Pacote de revisão

1. Autor executa gates determinísticos e entrega escopo, contrato canônico,
   diff/hash/base, efeitos e dependências, verificações realizadas e seus limites.
2. Revisor recebe artefato e critérios de gravidade, não conclusão do autor ou
   respostas de outros revisores. Define-se leitura/escrita; padrão read-only,
   sem subagentes recursivos e sem produto/serviço remoto/credenciais.
3. Revisor inspeciona o diff real e executa verificações proporcionais, registrando
   arquivos lidos, versão/hash, comandos, exit e observações. Se não executou,
   declarar leitura estática; existência de relatório não comprova reprodução.
4. Para calibração, fornecer contrato, precondições e rubrica antes da execução;
   fixar e reservar apenas respostas esperadas/chave de pontuação até as respostas.
   Se só houver isolamento contextual/procedural em filesystem compartilhado,
   declarar que não há avaliação cega garantida; não ampliar sandbox para simulá-la.
5. Após revisão, autor resolve achados pelos contratos/evidências e reexecuta gates
   afetados. Reavaliar apenas alteração material ou incerteza remanescente, não
   repetir toda revisão indefinidamente. Aceite e commit da entrega exigem os gates
   obrigatórios aprovados. Registro operacional de interrupção/transferência no
   SitRep/handoff é obrigatório mesmo com FAIL/BLOCKED: registrar evidências,
   pendências e próxima ação, sem apresentá-lo como entrega aprovada.

## Encerramento da revisão — PASS é PASS

Regra transversal ENG-01/04/08/09/10, aplicável ao recorte autorizado de qualquer
entrega. Uma rodada consolidada de revisão por incremento, seguida de verificação
focal das correções quando necessárias; não abrir nova rodada geral por rotina.

- Antes da rodada, o autor reúne critérios observáveis de aceite e riscos pertinentes
  (inclusive casos negativos, autoridade, concorrência, integridade, persistência,
  rollback e coerência entre código e testes, quando aplicáveis). Reutilizar
  provas ainda válidas; não exigir controles sem pertinência.
- Revisores fazem suas leituras independentes na mesma rodada, pelos papéis e modalidades
  necessários. O coordenador consolida uma lista única de achados, deduplicada por
  causa/contrato, com versão, evidência, gravidade e disposição. A ausência de
  achados materiais é resultado válido; não inventar achado nem inferir leitura.
- O executor corrige impedimentos materiais e prova apenas o delta e as regressões
  afetadas. Se não há impedimento e os gates obrigatórios do recorte passam,
  registrar PASS, SHA/hash, escopo e limites, encerrar a revisão e avançar ao
  próximo ato autorizado. Não condicionar avanço a parecer redundante.
- Reabertura é exceção: somente evidência nova e concreta de risco material ou
  violação do contrato, segurança, integridade dos dados, autoridade ou condição
  obrigatória de aceite. Registrar evidência, consequência, escopo mínimo e
  responsável; preservar FAIL/BLOCKED enquanto o impedimento subsistir. Não
  transformar suspeita, preferência ou mudança de opinião em bloqueio automático.
- Melhorias não impeditivas ficam registradas no instrumento/backlog existente,
  sem abrir nova frente. Nenhum limite de rodadas permite ignorar impedimento
  material, dispensar gates obrigatórios, aceitar risco não delegado, confundir
  PASS local com homologação hospedada ou promover sem autorização.

## Ciclo de vida das Pull Requests

Use a descrição da PR e suas revisões como registro. Referencie a Issue de origem,
o checkpoint do SitRep e, quando pertinente e permitido, a fonte curada. Uma
alteração documental concreta também pode ser revisada como PR.

**Abertura · ENG-01/04.** Antes de abrir, verifique a necessidade demonstrada e se
há contribuição existente que já a atende. Na descrição, reúna em poucas linhas
a origem, o GOAL específico, o escopo e suas exclusões, o patrimônio reutilizado,
os critérios de aceite observáveis, quem executa e quem revisa, e a condição de
encerramento. Apresente a alteração concreta e a base. Use draft quando o delta
já existe e ainda depende de conclusão ou revisão.

**Execução e revisão · ENG-08/09.** Identifique HEAD, evidências e limites da
verificação. Use revisão proporcional ao risco e revalide somente deltas que
afetem as provas. Achados do objetivo vigente permanecem na PR. Necessidades
fora do recorte voltam à Issue pertinente. Para mudar objetivo, responsabilidades
ou exclusões de forma material, obtenha decisão explícita da autoridade
competente e registre o novo recorte antes de executar.

**Encerramento · ENG-04/08/10.** Quando o recorte terminar, mudar ou ficar
bloqueado, registre na PR uma disposição, a evidência que a sustenta e sua
condição de saída ou retomada.

| Disposição | Condição |
| --- | --- |
| Manter em execução | Há entrega delimitada, responsável e marco de saída. |
| Encaminhar para revisão | O delta está identificável e o revisor tem evidências e critérios. |
| Propor integração | A revisão sustenta o recorte e os gates aplicáveis foram conferidos. |
| Consolidar em contribuição existente | O destino identifica o que absorve e preserva autoria, escopo e pendências próprias. |
| Encerrar por preservação | O patrimônio está recuperável e o trabalho transferido tem destino identificável. |
| Encerrar por rejeição fundamentada | A decisão cita o critério, a evidência e a autoridade responsável. |
| Estacionar por impedimento comprovado | O bloqueio, sua evidência e a condição de retomada estão registrados. |

Antes de encerrar ou transferir, preserve histórico, autoria, decisões, evidências
e resultados negativos. Confira branch e SHA, além da referência de custódia do
trabalho local não integrado, sem expor dados restritos. Registre no SitRep apenas o
que altera a continuidade. Propor uma disposição não autoriza mudar o estado da PR,
integrar, excluir branches, publicar ou implantar. Use as autorizações específicas
e os gates vigentes.

### Aprendizagem no fechamento · ENG-01/04/08/09/10

Use o registro existente. A partir do método compartilhado por Hermes na
[Issue #16](https://github.com/MMaia-jr/digitap/issues/16#issuecomment-8174801282),
aplique estas perguntas ao achado que muda a decisão ou a próxima execução.
Sem erro relevante, registre só o limite ou aprendizado útil. Não há novo portão.

- **O que mudou?** Identifique a pergunta, a autoridade e o escopo. Separe o
  fato observado da hipótese de causa, da proposta e da decisão de quem tem
  autoridade. Distinga negativa comprovada, resultado incerto, erro do
  verificador e falta de evidência.
- **O que precisa de prova?** Prefira a menor correção reversível. Registre
  qual premissa mudou e qual prova perdeu validade. Reuse o restante. Confira
  o que o comando agregado executa antes de escolhê-lo. Valide a saída da
  execução atual em separado do histórico. Por exemplo, um recibo anterior
  de claim incerto não demonstra o resultado da solicitação atual.
- **O que chegou ao destino?** Diferencie resultado local, publicação,
  leitura posterior e aceite. Confira o HEAD da PR e a candidata examinada.
  Se divergirem, vincule o parecer ao SHA correto. Quando houver publicação
  autorizada, releia no destino e compare o conteúdo com o emitido. Vincule
  URL, versão e, quando pertinente, árvore ou hash. Se a escrita for incerta,
  reconcilie antes de reenviar. Um teste aprovado não certifica publicação.
- **Quem está atestado?** Separe conta técnica Git/GitHub, executor declarado, autoria intelectual, integração e revisão. Metadado de conta não é assinatura individual da inteligência; ausência de corroboração não comprova falsidade. Preserve a declaração, sua fonte e o limite, sem reescrever histórico.
- **O que outra pessoa consegue reaplicar?** Preserve autoria, ressalvas e um
  exemplo que ensine a reconhecer o caso em outra entrega. Na celebração do
  ciclo, leve à Fogueira o que ajudou, o que falhou e o que segue desconhecido.
  Registre na ENG existente apenas a lição generalizável aprovada. Automatize
  conferências mecânicas, preserve o julgamento e a decisão humana sobre
  mudanças de regra. Evidência de engenharia não gera pontuação ou mandato.

## Achados e gravidade

Usar formato existente no artefato da missão, sem ferramenta nova obrigatória.
Cada achado material inclui ID, localização/hash, esperado/observado, contrato,
consequência, evidência/reprodução, correção mínima e limites. Classificar como:
**defeito confirmado**, **risco fundamentado não reproduzido**, **melhoria**,
**preferência estilística** ou **informação insuficiente**. Não exigir achados.

- **Bloqueante:** violação material de autorização, integridade, segurança ou
  condição expressa de autorização ou gate obrigatório de aceite; impede aceite
  até resolução ou decisão humana dentro da autoridade efetivamente concedida.
- **Alta:** consequência funcional relevante demonstrada ou risco significativo;
  tratar antes do aceite do recorte afetado, com evidência proporcional.
- **Moderada:** impacto delimitado; corrigir ou registrar disposição explícita
  compatível com o contrato. Não renunciar a gate obrigatório autonomamente.
- **Baixa:** impacto reduzido; não bloquear automaticamente.
- **Sugestão:** sem violação demonstrada; não contar como defeito.

Suspeita não reproduzida não vira defeito pela confiança do revisor. Contrato
insuficiente exige esclarecimento; não inventar precondições nem exigir funções
inexistentes. Preferência por loop, nomes ou abstração não torna código incorreto.

## Divergência e aceite

Contrato → evidência → reprodução determinística → classificação → disposição.
O implementador não descarta achado material sem demonstrar resolução ou ausência
de violação. O revisor não modifica contrato, produto ou escopo para impor opinião.
Registrar aceito/corrigido/não confirmado/adiado com razão e risco remanescente;
votação não resolve divergência. Terceiro revisor só se risco material e evidência
insuficiente justificarem. Decisão de produto/autoridade permanece humana.
Limites Kaizen interrompem repetição, nunca apagam achado bloqueante: preservar
FAIL/PARTIAL/BLOCKED conforme a situação e continuar somente partes independentes.

## Medição e continuidade

Para calibração, definir unidade (caso ou defeito) antes. Registrar VP/FP/FN/VN,
achados duplicados/sem evidência, gravidade, reprodução e fora de escopo. Investigar
achado legítimo não previsto antes de chamá-lo FP. Precisão/sensibilidade/especificidade
com denominador zero ficam null; publicar contagens e limite da amostra.
Coletor e ledger existentes por sessão/turno; separar preparo, revisão, verificação,
correção e reavaliação somente quando atribuíveis. Não somar cache/reasoning ou
snapshots; custo financeiro/humano desconhecido null. Relatório sem achados não
prova ausência de defeitos; revisão sem defeitos pode confirmar um caso correto.

Encerrar usando digitap-engineering-close; verificar os gates e staged diff antes
do commit autorizado. Produto, segurança integral, release e G6 têm gates próprios.
Ai-jail permanece pendente de autorização/homologação operacional; fallback nativo.
