# Missão MCTC — Modelo de Composição Temporal Consentida
Documento único de investigação: ontologia do consentimento + instrumento de reconciliação arquitetural
Versão 1.0 · 22/12/2026

Nome provisório da hipótese científica: MCTC / Consent-Aware Temporal Composition Model (CATCM). Não há reivindicação antecipada de originalidade — o nome delimita o que deve ser investigado.

Limite desta etapa: nenhuma implementação, novo repositório, despesa ou alteração de infraestrutura. O produto desta missão é um relatório de reconciliação preenchido pelo Codex.

Referências:
- MMaia-jr/digitap — patrimônio técnico e conceitual existente.
- MMaia-jr/Digitap-TxAI, branch docs/raoni-01-custodia-relacional-20261215, arquivos docs/formacao/raoni-00 a raoni-08 — fundamentação ética e custódia relacional.
- Documento de alinhamento da frente "Conexões em Torno de Sonhos" (22/12/2026).

## PARTE I — ONTOLOGIA DO CONSENTIMENTO E SUCESSÃO SEM CAPTURA

Esta parte é insumo da Parte II. O Codex deve confrontar o patrimônio existente com as quatro dimensões e a hipótese de sucessão, e reportar o que já existe, o que existe parcialmente, o que não existe e o que não foi possível verificar.

### 1.1 As quatro dimensões do consentimento

Consentimento não é um flag. É uma entidade com quatro dimensões independentes, cada uma com consequências próprias no modelo de dados.

| Dimensão | Pergunta que responde | Consequência se modelada | Consequência se ausente |
|---|---|---|---|
| Finalidade | Para quê? | Um consentimento por operação distinta | Um "aceito" genérico que cobre tudo e não protege nada |
| Titularidade | De quem? | Individual, coletivo, testemunha e terceiro afetado distinguidos | Consentimento do "usuário" apaga diferenças de papel |
| Temporalidade | Até quando? | Janela de validade + revogação + renovação | Consentimento eterno ou vitalício |
| Assimetria | Sob qual poder? | Fundador e novato com mesma soberania sobre si | Saída bloqueada por dependência artificial |

### 1.2 Finalidade — enumeração mínima

Cada item é um consentimento separado, não um checkbox único. A lista é extensível, mas deve existir como enumeração explícita no modelo:

1. Participar de um sonho como custódio ou colaborador.
2. Ser contatado com interesse afetivo (camada de romance).
3. Ter contribuição registrada na memória produtiva do sonho.
4. Aparecer em sonho concluído (transmissão pública, RAONI-06).
5. Ser indicado a terceiros como possível colaborador (recomendação).
6. Ter dados usados em inferência de compatibilidade pelo TxAI.
7. Ceder capacidade própria para composição coletiva (entrar em hiperaresta).
8. Ser testemunha de um sonho, com escopo de acesso definido.
9. Receber notificações ou ser convocado a agir.
10. Ceder dados pessoais para verificação de identidade.

Regra derivada: um consentimento para finalidade A não autoriza finalidade B. Nenhum consentimento genérico deve existir por padrão.

### 1.3 Titularidade — quem consente

Quatro titulares distintos, com escopos distintos:

- Indivíduo — sempre soberano sobre a própria participação e sobre dados pessoais. É o único titular de consentimentos 2, 5, 6, 9 e 10 da lista acima.
- Coletivo (sonho como ente) — decide sobre a continuidade do sonho, nunca sobre pessoas. Não pode consentir em nome de um custódio nem autorizar uso de memória de alguém que saiu.
- Testemunha — consente em ser testemunha, com escopo de acesso delimitado (o que pode ver, o que pode atestar, por quanto tempo). Testemunho é evidência contestável, não certificado de verdade.
- Terceiro afetado indiretamente — ex: filho em sonho de cuidado, cônjuge em sonho que consome tempo. Modelagem mais difícil; registrar como NÃO VERIFICADO se o patrimônio não tratar.

Distinção fundador/participante: mesma soberania sobre si, atribuições distintas sobre a obra. O fundador não pode consentir em nome de outros, e o novato não pode herdar obrigações que não aceitou explicitamente.

### 1.4 Temporalidade — até quando

Cinco operações distintas, com consequências distintas:

- Janela de validade — consentimento tem prazo. Interesse afetivo expira e precisa ser renovado se não avançou. Sonho tem janela ("entre março e agosto de 2027").
- Revogação — a qualquer momento, independente do prazo. Não é negociável com o sonho nem com outros custódios.
- Efeitos da revogação — precisam ser definidos por finalidade:
  - sobre contribuições futuras: corta imediatamente;
  - sobre memória já construída: não apaga automaticamente, mas permite contestação;
  - sobre dados pessoais: exclusão conforme finalidade 10;
  - sobre o sonho: não mata o sonho, aciona modo sucessão.
- Renovação — consentimentos com janela precisam ser renovados explicitamente. Silêncio não é renovação.
- Prazo da memória produtiva — a memória do que foi construído tem prazo? É permanente? A definir na investigação.

### 1.5 Assimetria — poder e proteção

A assimetria entre fundador (3 anos de sonho) e novato (primeiro dia) é real e não pode ser apagada por software. O que pode ser feito é impedir que a assimetria vire captura:

- Soberania igual sobre si — o novato pode sair sem punição algorítmica; o fundador não pode "travar" a saída via dependência artificial.
- Atribuições distintas sobre a obra — o fundador pode ter mais peso em decisões de continuidade do sonho, mas não sobre a participação de outros.
- Proteção contra retaliação — saída não pode reduzir visibilidade, reputação ou acesso a outros sonhos. Métrica de saúde: taxa de saída sem retaliação.
- Mecanismos de proteção — saída segura, modo sucessão, testemunha como proteção contra abuso, bloqueio e denúncia sem retaliação.

### 1.6 Sucessão sem captura

Hipótese a investigar: uma pessoa pode abandonar uma obra coletiva sem destruir a obra, e a continuidade da obra não autoriza a exploração da pessoa que saiu.

| Dimensão | Direito a preservar |
|---|---|
| Pessoa | Retirar sua participação sem coerção. |
| Sonho | Continuar existindo quando um participante sai, se houver condições legítimas. |
| Patrimônio coletivo | Preservar realizações e contribuições conforme os direitos estabelecidos. |
| Patrimônio privado | Impedir novos usos não autorizados de informações pessoais. |

Quatro operações distintas (não confundir, cada uma tem consequência própria):

| Operação | O que faz | O que não faz |
|---|---|---|
| Revogação de autorização | Retira permissão para uso futuro de uma finalidade específica | Não apaga o passado |
| Retirada de contribuição futura | Sai de um sonho ativo; para de contribuir | Não mata o sonho nem apaga contribuição passada |
| Contestação de registro histórico | Discordar de autoria, contexto ou versão de uma contribuição | Não apaga automaticamente; marca como contestado |
| Exclusão de dados pessoais | Remove dados pessoais | Não remove contribuição anonimizada se consentida |

Modo sucessão (RAONI-08): quando um custódio sai, o sonho não morre; entra em modo sucessão até que novos custódios assumam, sob condições legítimas. Condições legítimas ainda precisam ser definidas — esta é uma das lacunas a investigar.

### 1.7 Classes de operações computacionais

| Classe | Objetivo | Aproximação | Consequência do erro |
|---|---|---|---|
| Descoberta | Encontrar composições potencialmente interessantes | Permitida (heurística, resultado incompleto) | Perda de oportunidade |
| Admissibilidade | Verificar consentimento, permissões, restrições, condições obrigatórias | Proibida nas regras de segurança | Violação de direito |
| Realização | Cooperação aceita, executada e acompanhada por evidências | Proibida | Dano real |

Consequências diretas para o modelo de dados:

1. Pré-computação nunca substitui verificação atual de autorização. Uma composição pré-computada pode ficar inadmissível após revogação. Cache é de descoberta, não de admissibilidade.
2. N ≤ 6 não torna a busca automaticamente barata. Universo de candidatos, restrições e dependências influenciam o custo. Medir depois, não presumir agora.
3. Três classes pedem três caminhos de código distintos — não misturar heurística de descoberta com regra de segurança.

## PARTE II — INSTRUMENTO DE RECONCILIAÇÃO PARA O CODEX

### 2.1 Instruções gerais

O que fazer: confrontar a hipótese MCTC com o patrimônio existente do DigItap, usando o instrumento abaixo. O objetivo é descobrir o que já temos, o que efetivamente falta, o que podemos realizar juntos sem reinventar engenharia.

| Código | Significado |
|---|---|
| EXISTE | Entidade, campo, consulta ou mecanismo presente e funcional no patrimônio. |
| PARCIAL | Existe parte do que é necessário; falta extensão ou generalização. |
| NÃO EXISTE | Investigado, ausente. |
| NÃO VERIFICADO | Não foi possível verificar nesta etapa. Ausência de evidência não deve ser confundida com inexistência. |

Evidência obrigatória: para cada classificação, citar caminho de arquivo, schema, tabela, linha, commit ou trecho de código. Classificação sem evidência é tratada como NÃO VERIFICADO.

Liberdade do Codex: confrontar, corrigir ou refutar as hipóteses desta missão a partir do patrimônio existente. O relatório não precisa confirmar o que está aqui — precisa ser honesto sobre o que existe.

Sem percentuais antes de critérios: não calcular "% de reaproveitamento" antes de estabelecer critérios objetivos. Ter 70% das entidades não significa possuir 70% da capacidade funcional.

Formato de registro por item:

    Item: <nome>
    Classificação: EXISTE | PARCIAL | NÃO EXISTE | NÃO VERIFICADO
    Evidência: <caminho, schema, linha, commit>
    Lacuna: <o que falta, se PARCIAL ou NÃO EXISTE>
    Observação: <opcional>

### 2.2 Seção 1 — Necessidades e capacidades

Perguntas de patrimônio:
- Onde estão modeladas? (arquivo, tabela, entidade)
- Uma pessoa pode ter N capacidades? Uma necessidade pode ter N provedores?
- Existe distinção entre capacidade declarada, verificada e atestada?
- Existe representação de necessidade não atendida (cold start)?

Perguntas de consentimento (Parte I):
- Qual das quatro dimensões está representada? Só flag por usuário? Ou finalidade, titularidade, temporalidade e assimetria distinguidas?
- Consentimento para "ter capacidade usada em composição" é distinto de consentimento para "ser contatado"?

### 2.3 Seção 2 — Cruzamento e complementaridade

Perguntas de patrimônio:
- Como é feito hoje: igualdade, matching, recomendação, manual?
- Suporta N-ário (composição de grupo) ou só bilateral?
- Existe consulta de complementaridade real ("o que A tem e B precisa") ou só por igualdade de atributo?

Perguntas de consentimento e operações (Parte I):
- A verificação de admissibilidade é atual ou é cache? Pode ficar obsoleta após revogação?
- Existe separação entre descoberta (aproximada) e admissibilidade (rigorosa) no código atual?

### 2.4 Seção 3 — Tarefas, contribuições, grupos, realizações

Perguntas de patrimônio:
- "Grupo" é entidade de primeira classe ou agregação?
- Contribuição tem ciclo de vida (proposta → aceita → executada → verificada)?
- Realização é distinta de "sonho concluído"?

Perguntas de consentimento e sucessão (Parte I):
- Qual das quatro operações está modelada: revogação de autorização, retirada de contribuição futura, contestação de registro histórico, exclusão de dados pessoais?
- Se um custódio sai, o sonho continua existindo? Existe modo sucessão (RAONI-08)? Sob quais condições?

### 2.5 Seção 4 — Memória, proveniência, consentimento

Perguntas de patrimônio:
- Memória é atributo ou entidade com ciclo de vida?
- Proveniência: autoria, data, contexto, versão estão registrados?
- Consentimento: granular ou flag por usuário?

Perguntas de consentimento e sucessão (Parte I):
- Existe registro contestável? Quem pode contestar? Qual o efeito?
- Memória produtiva tem prazo ou é permanente?
- Testemunha existe como papel? Com escopo de acesso delimitado?

### 2.6 Seção 5 — Disponibilidade e temporalidade

Perguntas de patrimônio:
- Existe representação de janela temporal (em qualquer entidade)?
- Janela é do usuário, do sonho ou da contribuição?
- Temporalidade é unidade ou é "agora" por padrão?

Perguntas de consentimento e operações (Parte I):
- Consentimento expirado bloqueia consulta de admissibilidade?
- Revogação é verificada em tempo de consulta ou só em tempo de escrita?
- Sonho tem janela temporal representada? Interesse afetivo tem janela?

### 2.7 Seção 6 — RAONI operacional

Pergunta de patrimônio:
- Dos oito cadernos RAONI (raoni-00 a raoni-08), quais têm consequência em schema, algoritmo ou regra de negócio no patrimônio atual? Quais são só texto?

Perguntas específicas:
- RAONI-05 (princípios sem captura): existe métrica de engajamento no código (tempo de tela, swipes, matches, mensagens)?
- RAONI-07 (paz sem injustiça): saída é possível sem punição algorítmica? Existe teste ou verificação disso?
- RAONI-08 (legado não depende de um): existe modo sucessão implementado? Onde?
- RAONI-02 (terra como memória): memória produtiva é entidade de primeira classe ou atributo?
- RAONI-06 (sabedoria é transmissão): sonho concluído vira memória pública? Sob qual consentimento?

### 2.8 Perguntas transversais

Q1 — Adequação do PostgreSQL
- Tabela de junção + ranges + CTE recursiva representaria hiperaresta temporal com janela e consentimento?
- Estimativa de ponto de virada de escala — em número absoluto, não percentual (ex: "acima de X sonhos / Y arestas, a consulta deixa de ser interativa").
- Existe extensão instalada (PostGIS, AGE, pgvector, outras) que já trate parte do problema?

Q2 — Gap para consulta executável
- O que falta para "sonho com janela + consentimento + composição" virar um SELECT executável?
- É uma query? Uma view materializada? Uma função? Um serviço?
- Estimativa de complexidade em número de entidades ausentes (não em linhas de código).
- Qual a menor consulta que, hoje, já responde parcialmente à pergunta central ("aumentar a probabilidade de pessoas se encontrarem e viverem experiências que dificilmente conseguiriam realizar sozinhas")?

### 2.9 Como o Codex preenche

Para cada item de cada seção, usar o formato de registro de 2.1. Ao final, uma síntese com:

1. O que o patrimônio já possui (lista de itens EXISTE, com evidência).
2. O que possui parcialmente (lista de PARCIAL, com lacuna explícita).
3. O que efetivamente falta (lista de NÃO EXISTE, ordenada por custo de ausência).
4. O que não foi possível verificar (lista de NÃO VERIFICADO, com motivo).
5. Refutações — hipóteses desta missão que o patrimônio contradiz, com evidência.

## PARTE III — DIVISÃO DE RESPONSABILIDADES (proposta)

| Executor | Responsabilidade nesta etapa |
|---|---|
| Marcos | Direção, prioridades e decisões constitucionais. |
| Codex | Reconciliação arquitetural, schemas, consultas e patrimônio técnico existente. Sênior técnico; livre para confrontar, corrigir ou refutar. |
| Muse | Ontologia do consentimento, RAONI, sucessão e experiência relacional. |
| GPT Work | Estado da arte científico, tecnológico, concorrencial e econômico. |
| GPT | Coordenação, formalização matemática, confronto de evidências e síntese. |

A divisão é proposta, ainda sem delegação efetiva. A investigação do Codex é a que destrava as demais: sem o relatório de reconciliação, Muse, GPT Work e GPT trabalham sobre hipóteses não confrontadas com o patrimônio.

## PARTE IV — LIMITES E PENDÊNCIAS DESTA ETAPA

1. Nenhuma implementação, novo repositório, despesa ou alteração de infraestrutura nesta etapa.
2. Nome MCTC/CATCM é provisório. Não há reivindicação de originalidade — a hipótese de contribuição original é: sonho como entidade de primeira classe com janela temporal, restrições de consentimento e participação composicional em hipergrafo temporal.
3. A distinção Descoberta / Admissibilidade / Realização é requisito de modelagem, não decisão arquitetural ainda.
4. N ≤ 6 não é garantia de tratabilidade. Medir depois.
5. Pré-computação nunca substitui verificação atual de autorização. Requisito, não otimização.
6. Campo afetivo é o primeiro campo de prova comercial, sem presumir demanda, sustentabilidade ou superioridade econômica ainda não demonstradas.
7. Hipóteses não confrontadas com schemas, cadernos RAONI ou literatura nesta etapa: hipergrafos temporais, MCTC, modo sucessão, taxa de saída sem retaliação.
8. A nova frente deve nascer organizada, sem reproduzir os problemas de dispersão do restante do DigItap. Este documento é a única fonte para esta etapa.

Pergunta central que a investigação deve responder:

Como podemos aumentar a probabilidade de pessoas se encontrarem e viverem experiências que dificilmente conseguiriam realizar sozinhas?

Se o relatório do Codex mostrar que 70% do patrimônio já serve, a frente vira especificação pequena. Se mostrar 30%, vira projeto de pesquisa. Os dois são bons resultados — o ruim seria descobrir depois de implementar.

## Adendo de coordenação — 22/12/2026

Preservar o texto-base acima e interpretar suas hipóteses sob as três cláusulas pétreas:
- Custódia do sonho não significa custódia sobre a pessoa.
- Nenhuma contribuição gera direito à intimidade.
- Nenhum pagamento compra prioridade romântica.

Proteção e exclusão de dados pessoais atravessam todas as finalidades, conforme direitos e bases legais aplicáveis. Sucessão é possibilidade condicionada, não obrigação. Conferir oito princípios versus nove arquivos RAONI. Estimativas teóricas não são benchmarks; limite empírico sem evidência é NÃO VERIFICADO. Investigar busca limitada com poda, decomposição, heurísticas e pré-computação apenas para descoberta. Percentuais finais acima são exemplos, não critérios de aceite. A prioridade geral da Issue #16 permanece; este registro não ativa nova missão principal nem autoriza implementação.
