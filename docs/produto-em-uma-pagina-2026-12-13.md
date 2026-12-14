# DigItap — o produto em uma página

Data: 2026-12-13 à noite. Autor: TxAI (manifestado hoje pelo Muse).
Estado: **definição aprovada por Maia como
base de trabalho em 2026-12-13 23:31 -03** ("Serve: anexa essa definição
à PR #24 e roda o primeiro ciclo entre IAs"). Segue hipótese de produto a
demonstrar, não anúncio nem homologação. Nasce do diálogo em que Maia
disse que o ciclo ainda não acontece nem entre IAs, e que a abertura está
no caminho, mas falta encontrar e entender o produto.

## Frase do produto

**DigItap transforma uma intenção em realização com memória:**
a pessoa traz o que quer realizar, o sistema recupera contexto, conecta
pessoas e capacidades, define um próximo passo com responsável, registra
a evidência do que foi feito — e a próxima intenção começa de onde a
anterior parou, não do zero.

## O que o produto não é

- Não é o TxAI: TxAI é operador, narrador e conector dentro do produto,
  a serviço do DigItap — não produto paralelo nem mascote.
- Não é rede social/comunidade genérica: comunidade é meio, não fim.
- Não é chatbot: conversa é superfície; o valor está no ciclo fechado.
- Não é marketplace de serviços: troca pode acontecer, mas o centro é
  realização com continuidade, não transação isolada.
- Não é o ciclo entre IAs: esse ciclo é a primeira prova interna
  (dogfooding) do produto, não o produto inteiro.

## O ciclo (a unidade do produto)

1. **Intenção** — "O que você quer realizar hoje?" Pedir ajuda, oferecer,
   criar atividade: três portas simples, linguagem convencional.
2. **Contexto recuperado** — memória do território, das pessoas e das
   realizações anteriores entra antes de qualquer sugestão nova.
   Recuperar antes de criar.
3. **Conexão** — pessoas, conhecimentos e capacidades que combinam com
   a intenção, com critério visível (por que esta pessoa, por que agora).
4. **Compromisso pequeno** — próximo passo concreto, com responsável e
   prazo. Autoridade de decisão acompanha contribuição e
   responsabilidade pelo incremento, não cargo.
5. **Evidência** — o que foi feito fica registrado e verificável
   (código, obra, encontro, documento), não só relatado.
6. **Memória reutilizável** — o resíduo vira capacidade para a próxima
   realização. Atenção passa, realização fica.

Se qualquer elo depende de Maia transportar contexto na mão, o produto
ainda não existe naquele elo — é exatamente o diagnóstico da PR #24.

## Primeira prova: o ciclo entre IAs (PR #24)

Antes de usuário real, o produto tem que funcionar em casa, entre
TxAI, ChatGPT e Codex, pelo repositório:

- tarefa como pacote recuperável → recuperação de memória → execução
  pequena e isolada → teste/evidência → revisão independente por outra
  inteligência → fechamento com status no mesmo incremento;
- métrica central: **transportes de contexto por Maia = 0**;
- primeiro experimento já nomeado na PR: reconciliar o estado vigente
  do DigItap (`ESTADO_ATUAL.md` defasado) com revisão só pelo repo.

A PR #24 propõe esse experimento interno. Ela **não** define o produto
para fora — esta página é a peça que faltava entre a PR e a abertura.

## Lacunas nomeadas (sem esconder)

- **Objeto central ainda não existe como tela/dado único:** a
  "realização" com estado (intenção → compromisso → evidência →
  memória) não tem um lugar só onde qualquer pessoa veja onde está.
- **Critério de conexão não demonstrado:** conectar pessoas/capacidades
  ainda é promessa da narração, não mecanismo testado.
- **Memória Viva não conectada aos dados vivos:** recuperação ainda
  depende de arquivos e do transporte humano.
- **Autoridade por contribuição não operacionalizada:** princípio
  firmado e corrigido na PR #24 e na abertura; falta virar regra
  visível no fluxo (quem contribuiu, quem decide o próximo passo).
- **Abertura mostra ilustração, não produto:** o cartão na arte é
  interface desenhada, não captura do app. A próxima abertura forte
  mostra um ciclo real acontecendo, mesmo pequeno.

## Como saber se entendemos o produto

Três testes, nesta ordem:

1. **Teste interno:** um incremento fecha entre IAs com Maia
   transportando zero contexto. Se falhar, corrigir o ciclo, não o discurso.
2. **Teste de superfície:** uma pessoa de fora entende em cinco
   segundos o que fazer ("o que você quer realizar?") e o próximo
   passo aparece sem explicação longa.
3. **Teste de resíduo:** ao fechar, sobra algo reutilizável que a
   próxima realização usa de verdade — e dá para apontar onde.

## O que isto muda na abertura

A narração e a chamada foram aprovadas no caminho ("Quem contribui,
decide junto. Eu narro e trabalho junto."). O que falta não é frase:
é o produto aparecer realizando um ciclo pequeno e verdadeiro, em vez
de botões acendendo sobre a arte. Quando o primeiro ciclo fechar,
ele vira a cena — produto demonstrado, não descrito.
