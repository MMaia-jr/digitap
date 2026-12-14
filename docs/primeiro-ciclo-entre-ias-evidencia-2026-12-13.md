# Primeiro ciclo entre IAs — evidência (PR #24)

Data: 2026-12-13, noite (America/Sao_Paulo). Executor: TxAI (manifestado
hoje pelo Muse). Estado: **execução e revisão independente registradas; veredito da
revisão: PARTIAL, correções aplicadas neste incremento**. Ciclo não
declarado fechado nem homologado. Draft, sem merge, sem deploy, sem publicação.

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
  (cabeçalho atualizado na cópia para registrar a aprovação; SHA-256
  da cópia anexada:
  `72657a17a67193eabc5f524cc9aa680f1fc7b9855699fa1c7c287d425616cd48`,
  blob na branch `025c62c373ff469946717c2b8d6ece374108e13c`).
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
- PRs abertas observadas (head/base/atualização conferidos no GitHub;
  datas em UTC): #24 draft head `7580fc3` base main `f051df0`
  2026-12-14; #23 draft `3e5fd0a`/`f051df0` 2026-12-14; #22 draft
  `9b26f50`/`f051df0` 2026-12-12; #21 draft `0f19d4b`/`f051df0`
  2026-12-11; #20 draft `422db56`/`f051df0` 2026-12-12; #19 draft
  `65bb443`/`f051df0` 2026-12-10; #18 draft `df48c52`/`f051df0`
  2026-12-10; #11 draft `25febd6` base antiga `787832d` 2026-12-07;
  #10 draft `31b1693`/`787832d` 2026-12-12; #8 draft `e92da0b`/`787832d`
  2026-12-11; #2 aberta não-draft `2a8a5d2` base `ab2da55` 2026-11-22.
  Bases antigas de #11/#10/#8/#2 são divergência registrada pela
  revisão independente. Nenhuma é tratada como integrada, homologada
  ou entregue.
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
  O check `Chromium public journeys (read-only)` rodou sobre o head
  `7580fc3` e concluiu success em 2026-12-14T02:34:46Z; durante a
  revisão ele estava in_progress e o mergeable_state, unstable —
  estado congelado em documento envelhece, como a revisão apontou.
  Check verde não é homologação nem aceite.

## Transportes de contexto por Marcos

**0 transportes por Marcos neste incremento, com recorte declarado.**
Marcos deu a autorização/decisão ("Serve: anexa essa definição à PR
#24 e roda o primeiro ciclo entre IAs"), mas não transportou contexto
entre inteligências: a definição foi recuperada do patrimônio local, a
PR e o estado foram recuperados do GitHub, e a revisão independente
recuperou só pelo repo. Limites da contagem, apontados pela revisão e
aceitos: (a) é autodeclarada, sem instrumento de medida — ausência de
medida não vira zero por decreto, o zero aqui é contagem de eventos
observados neste recorte; (b) a origem da definição é patrimônio local
fora do repo, cujo contexto anterior não entra na conta; (c) o
acionamento do revisor aconteceu fora do repo, por outra inteligência,
não por Marcos — o ciclo ainda não se autoaciona pelo repositório;
(d) a aprovação de Marcos e a autoria dos commits não são auditáveis
pelo GitHub, pois executor e fundador compartilham a conta `MMaia-jr`.
Como métrica do incremento: 0. Como prova de ciclo fechado
autossuficiente: ainda não.

## Revisão independente

Realizada por outra inteligência, recuperando somente pelo GitHub, sem
gabarito: **veredito PARTIAL**. Conferiu e confirmou main, PRs abertas,
SHAs e divergências. Achados principais, aceitos e corrigidos neste
incremento quando cabia: corpo da PR desatualizado (atualizado com
índice e critérios); métrica de transportes com recorte e limites
declarados junto ao número; tabela de PRs com head/base/data; hash da
cópia anexada registrado; estado de CI/mergeable corrigido; blocos
vigentes de Status/Handoff atualizados nesta branch apontando para
esta PR, sem promover nada a integrado ou homologado. Achados que
seguem abertos: autoridade/autoria não auditáveis pela conta
compartilhada; acionamento do revisor fora do repo; origem da
definição em patrimônio local; ENG-01–12 sem link direto neste pacote.

## Fechamento parcial e próximo ponto de retomada

- Feito: definição anexada, estado reconciliado com divergências
  nomeadas, revisão independente PARTIAL registrada e correções
  aplicadas no mesmo incremento, Status/Handoff apontando para cá.
- O ciclo **não** é declarado fechado: falta uma retomada por sessão
  nova ou outro modelo (ex.: ChatGPT/Codex) só pelo repo, sem
  acionamento externo, e o aceite de quem contribuiu.
- Depois disso, quem contribuiu e responde pelo incremento decide
  junto o aceite; merge segue exigindo autorização humana específica
  de Maia, por ser ato em seu nome.
- Capacidades ainda não demonstradas: Memória Viva conectada aos dados
  vivos, objeto "realização" com estado visível, critério de conexão
  testado, homologação do MVP e uso por pessoa real.
