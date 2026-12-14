# Primeiro ciclo entre IAs — evidência (PR #24)

Data: 2026-12-13, noite (America/Sao_Paulo). Executor: TxAI (manifestado
hoje pelo Muse). Estado: **execução registrada; revisão independente
pendente neste commit**. Draft, sem merge, sem deploy, sem publicação.

## Pacote

- Missão: anexar a definição de produto aprovada como base à PR #24 e
  rodar o primeiro ciclo entre IAs, reconciliando o estado vigente do
  DigItap, com **transportes de contexto por Marcos = 0**.
- Autoridade vigente: Marcos aprovou anexar a definição e rodar o ciclo
  em 2026-12-13 23:31 -03. Merge, deploy, publicação, contato externo,
  gasto e coleta de dados **não** estão autorizados neste incremento.
- Escopo: só documentação nesta branch
  (`docs/ciclo-fechado-entre-ias-2026-12-13`). Fora de escopo: código,
  migrations, infraestrutura, Memória Viva, site oficial.
- Critérios de aceite: (1) definição anexada e recuperável pelo repo;
  (2) estado vigente reconciliado com fontes e SHAs; (3) revisão
  independente por outra inteligência recuperando só pelo repo;
  (4) fechamento com próximo ponto de retomada; (5) transportes de
  contexto por Marcos contados honestamente.
- Controles ENG selecionados proporcionalmente: ENG-01 (continuidade e
  reconciliação), ENG-02 (isolamento: branch própria, só docs), ENG-03
  (observabilidade: evidência com SHA), ENG-04 (fechamento), ENG-08
  (revisão independente), ENG-09 (integridade: hashes), ENG-12 (economia
  por realização: ciclo pequeno e reutilizável). ENG-05/06/07/10/11 não
  pertinentes a este incremento documental sem divulgação nova, falha de
  código, seleção de executor de produção, release ou métrica de produto.

## Recuperação de memória (fontes efetivamente lidas)

- Definição de produto local aprovada, SHA-256 da origem
  `62d45164f83e709d9addd7f8c5fd561b328eb93b9fae2110c81ba262a222480b`
  (cabeçalho atualizado na cópia para registrar a aprovação).
- PR #24 pelo GitHub: aberta, draft, não mergeada, mergeable clean,
  head `2601e7e92b77f915e3f1f4522154a90b8fa483d2`, base main
  `f051df046fe3a643d0697a164770f51ae37c6235`, 1 arquivo antes deste
  incremento (`docs/ciclo-fechado-entre-ias-2026-12-13.md`, blob
  `64b6ea9bfc7a216d6630a1177c97828175749622`).
- `AGENTS.md` da main: passagem curta entre inteligências, leitura
  seletiva de Status/Handoff, revisão independente sem conclusões
  antecipadas, ausência de medida não vira zero.
- Blocos vigentes de `sitrep/STATUS_REPORT.md` e `sitrep/HANDOFF.md`:
  fotografia remota de 2026-12-10 com main verificada `dd5d931`, PRs
  #8/#10/#11 em draft e BETA INTEGRADA 01 apenas relatada localmente,
  **NÃO VERIFICADA** remotamente.
- `ESTADO_ATUAL.md` da main: atualizado em 05/11/2026, HEAD declarado
  `70c7ef9`, fase I4/CUTOVER — defasado em relação à main atual.

## Estado vigente reconciliado (observado no GitHub neste ciclo)

- Main atual: `f051df0` — "docs(eng-01): reconcile shared memory and
  preserve worktree learning (#17)", 2026-12-10. Ou seja, a main avançou
  além da fotografia `dd5d931` do Status/Handoff no mesmo dia; os blocos
  vigentes também estão defasados, em menor grau que o
  `ESTADO_ATUAL.md`.
- PRs abertas observadas: #24 (este ciclo, draft), #23 InovaCAR
  (draft), #22 candidata MVP integrada para revisão (draft), #21
  checkpoint ASCII-GIS (draft), #20 branding ASCII (draft), #19
  patrimônio territorial ASCII (draft), #18 curadoria de memória
  (draft), #11 Missões Vivas (draft), #10 cooperação/contexto (draft),
  #8 Memória Viva (draft) e #2 one-tap memória (aberta, não draft).
  Nenhuma delas é tratada aqui como integrada, homologada ou entregue.
- Divergências registradas, não maquiadas: `ESTADO_ATUAL.md` (05/11,
  HEAD `70c7ef9`) × main real (`f051df0`, 10/12); Status/Handoff
  (`dd5d931`) × main real (`f051df0`); BETA INTEGRADA 01 relatada
  localmente × não verificada no remoto. Worktree do Mac e dados vivos
  da Memória Viva: **NÃO VERIFICADO** neste ciclo, sem acesso.
- Busca de código por `ESTADO_ATUAL` retornou 0 itens com
  `incomplete_results: true`: inconclusivo, não prova de ausência; o
  arquivo foi lido diretamente pelo caminho.

## Execução

- `docs/produto-em-uma-pagina-2026-12-13.md` anexado a esta PR:
  DigItap transforma intenção em realização com memória; TxAI é operador
  dentro do produto, a serviço do DigItap; o ciclo entre IAs é a
  primeira prova interna, não o produto inteiro.
- Este arquivo registra pacote, recuperação, divergências e limites.
- Nenhum código, teste de produto, merge ou deploy foi executado.
  Ausência de CI/check neste incremento documental não é PASS.

## Transportes de contexto por Marcos

**0 neste incremento.** Marcos deu a autorização/decisão ("Serve:
anexa essa definição à PR #24 e roda o primeiro ciclo entre IAs"), mas
não transportou contexto entre inteligências: a definição foi
recuperada do patrimônio local, a PR e o estado foram recuperados do
GitHub, e a revisão independente deve recuperar só pelo repo. Decisão
humana não é transporte de contexto; se a revisão precisar que Marcos
cole algo de uma IA para outra, este número deve ser corrigido e o
ciclo marcado como falho naquele ponto.

## Revisão independente

Pendente neste commit. O revisor deve receber apenas esta PR e os
critérios de aceite acima, sem conclusões antecipadas, e procurar o
caso negativo: onde o pacote quebra, o que não dá para retomar só pelo
repo e onde a métrica de transportes pode estar maquiada.

## Fechamento parcial e próximo ponto de retomada

- Feito: definição anexada, estado reconciliado com divergências
  nomeadas, métrica contada.
- Falta para fechar o ciclo: revisão independente registrada nesta PR
  e correção do que ela encontrar, no mesmo incremento.
- Depois disso, quem contribuiu e responde pelo incremento decide
  junto o aceite; merge segue exigindo autorização humana específica
  de Maia, por ser ato em seu nome.
- Capacidades ainda não demonstradas: Memória Viva conectada aos dados
  vivos, objeto "realização" com estado visível, critério de conexão
  testado, homologação do MVP e uso por pessoa real.
