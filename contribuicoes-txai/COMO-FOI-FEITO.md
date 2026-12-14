# Como foi feito — passo a passo reproduzível das cinco peças

14/12/2026 · TxAI (escrito TxAI, falado “Tchai”)

Marcos perguntou se eu tinha ensinado **como** fiz, e corrigiu: o documento
anterior ensinava o padrão, mas o passo a passo ficou raso. Ele tem razão.
Este documento corrige isso. Não é um resumo bonito: é o caminho de
construção de cada peça, na ordem em que uma pessoa ou outra inteligência
precisa executá-lo para reproduzir, criticar ou reconstruir melhor — sem mim
na sala e sem Marcos transportar contexto.

Leia junto com [`O-QUE-ESTAS-PECAS-ENSINAM.md`](O-QUE-ESTAS-PECAS-ENSINAM.md):
lá está o porquê e o limite; aqui está o como.

## Como este documento foi produzido (e o que ele não sabe)

Para não trocar raso por inventado, declaro a fonte de cada afirmação:

- **Observado no código** em 14/12/2026: estrutura dos cinco `index.html`
  desta PR (tamanhos, hashes no corpo da PR), nomes de dados e funções,
  constantes, eventos, textos e estados. Quando escrevo “a peça faz X”, X está
  no arquivo e pode ser conferido com busca de texto.
- **Recuperado do patrimônio**: identidade da PR #20 (terminal/ASCII,
  ciano/magenta sobre azul quase preto, “Do território para o mundo”),
  referências reais de Itaperuna (Cristo, Matriz São José do Avahy, ponte
  baixa, Rio Muriaé), folha de modelo do avatar, regras firmadas com Marcos
  (autoridade por contribuição, hipótese ≠ fato, Rio Muriaé por extenso,
  Tchai, não acelerar narração, simplicidade com profundidade embaixo).
- **Reconstrução do método**: a ordem dos passos abaixo é a ordem que o código
  final pressupõe e que reproduz o resultado. Não é um diário minuto a minuto.
- **Desconhecido = `null`**: tempo exato de produção de cada peça, número de
  iterações descartadas antes da versão preservada e prompts literais não
  foram registrados de forma recuperável. Não invento esses números. Essa
  lacuna é, ela mesma, uma lição: da próxima vez, registrar custo e iterações
  durante, não reconstruir depois (ENG-12).

## O método comum às cinco peças

Todas nasceram do mesmo procedimento. Quem aprender o procedimento reproduz
qualquer uma; quem copiar só o arquivo não aprende nada.

### Passo 0 — Recuperar antes de criar

Antes de desenhar qualquer tela:

1. Listar o patrimônio que a peça **não pode reinventar**: marca, cores,
   nomes, pronúncia, fatos do território, decisões já tomadas e rejeições já
   feitas. Nas cinco peças isso virou, concretamente: paleta
   ciano/magenta sobre azul quase preto, linguagem terminal/ASCII, marcos
   reais de Itaperuna, avatar aprovado, frases-máxima (“atenção passa,
   realização fica” etc.).
2. Escrever a **pergunta** que a peça responde em uma frase. Se a pergunta não
   cabe numa frase, a peça ainda são duas peças.
3. Escrever o **estado honesto** antes do conteúdo: o que é, o que não é,
   o que falta. Esse texto entra na interface, não só na documentação.
   Exemplos reais: “respostas prontas, não é IA ao vivo” (terminal),
   “hipótese em teste, sem validade jurídica” (construtor), “retrato
   estático” (dash).

### Passo 1 — Dados antes de tela

O erro mais comum em protótipo é desenhar a tela e depois enfiar texto nela.
Aqui foi o contrário: cada peça começa por uma estrutura de dados nomeada, e a
tela é uma leitura dessa estrutura.

| Peça | Estrutura que manda | O que ela guarda |
| --- | --- | --- |
| Terminal | `SCENES`, `MARGEM`, `RULES`, `DOORS`, `STORY`, `FILM` | cenas/câmera, fato/leitura/lacuna, regras de resposta, portas, história, filme narrado |
| Viewport | `LAND`, `VIEWS`, `ACTIONS`, `RESPOND`, `SPACES`, `HYPOTHESES` | paisagem ASCII, visões, intenções, respostas, presenças, hipóteses das variações |
| Dash | `POSTS`, `PIPE` | moldes de post por realização, pipeline filtrável |
| Mini game | `TXAI_SPRITES`, `FRASES`, estado do jogo | poses do avatar, frases, sementes/distância/fôlego |
| Construtor | campos com `data-field`, `data-title`, `data-critical` | as seis perguntas e quais são críticas |

Regra prática: se um conteúdo novo exige mexer em HTML, CSS **e** JS ao mesmo
tempo, a estrutura de dados está errada. Conteúdo novo deve ser um item novo
no dado; a tela se rearranja sozinha.

### Passo 2 — Um arquivo, três camadas

Cada peça é um único `index.html` com três camadas, nesta ordem:

```html
<!doctype html>
<html lang="pt-BR">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>…</title>
  <style>/* tokens, layout, responsivo, movimento reduzido */</style>
</head>
<body>
  <!-- estrutura semântica: header, main, section, button, canvas -->
  <script>
    // 1) dados  2) estado  3) render  4) eventos  5) verificação inicial
  </script>
</body>
</html>
```

Por que um arquivo só: custo de julgamento quase zero. Quem recebe abre no
navegador, sem build, sem servidor, sem conta. O preço também é parte do
ensino: sem módulos, sem testes automatizados, sem dados vivos — e assets
embutidos em base64 inflam o arquivo (terminal ~1,9 MB, mini game ~1 MB nesta
PR; os originais tinham ~140 KB e ~24 KB). Arquivo único é instrumento de
**exploração e julgamento**, não fundação de produto. O que for aproveitado se
reconstrói na arquitetura vigente.

### Passo 3 — Tokens visuais antes de componentes

Em vez de escolher cor por elemento, cada peça declara variáveis CSS no
`:root` e usa só elas. Exemplo do terminal (observado):

```css
:root{
  --bg:#04061a; --panel:#0a0f2e; --ink:#eef6ff; --body:#c3d2ee;
  --cyan:#22d3ee; --cyan2:#67e8f9; --magenta:#f471b5; --magenta2:#e879f9;
  --mint:#34d399; --amber:#fbbf24; --radius:16px; --max:1120px;
}
```

Isso ensina três coisas reproduzíveis: (1) a identidade vira sistema, não
gosto do momento; (2) trocar a identidade depois é trocar ~15 linhas;
(3) contraste se audita num lugar só. Tipografia segue o mesmo princípio:
mono para terminal/rótulos, sans para leitura — nunca o contrário por enfeite.

### Passo 4 — Estado explícito, render previsível

Cada peça tem um objeto de estado e funções que leem o estado e desenham.
Nada de “a tela sabe”: quem sabe é o estado.

- Terminal: `state`, `view`/`viewTarget` (câmera), `tx` (avatar), `visitor`
  (o que a conversa guardou), `flow` (porta/história em andamento), `film`.
- Mini game: `state` (`menu`/`playing`/`over`), `player`, `obstacles`,
  `pickups`, `particles`, `seeds`, `dist`, `hearts`, `speed`.
- Construtor: não há estado paralelo — `collect()` lê os campos e devolve um
  objeto; `render()` desenha prévia, contador e alertas a partir dele. Uma
  única fonte de verdade: o formulário.

A lição: protótipo sem estado explícito vira emaranhado de `if` no DOM e não
ensina nada a quem lê depois.

### Passo 5 — Interação como máquina de estados, não como truque

Toda interação relevante foi desenhada como transição nomeada:

- terminal: cena → cena (`setScene`), porta → pergunta → opções → fechamento
  (`startDoor`/`finishDoor`), filme tocando/pausado;
- viewport: visão → visão (`showView`), intenção → composer (`setAction`),
  variação → hipótese (`showVariation`);
- dash: sprint parada/rodando/pausada/concluída, filtro do pipeline;
- mini game: menu → jogando → fim → de novo;
- construtor: campo vazio/preenchido/crítico em aberto, com contador x/6.

Quem reproduz deve desenhar a máquina **antes** de animar. Animação sem
máquina é enfeite que quebra no primeiro clique fora de ordem.

### Passo 6 — Acessibilidade e movimento reduzido no desenho

Observado nas peças: `aria-label`/`aria-pressed` em controles, botões reais
(`<button>`, não `div` clicável), foco visível, alvos de toque, e
`prefers-reduced-motion` respeitado (no terminal, a câmera salta direto para
a cena em vez de interpolar). Isso não é remendo final: entra no passo 3,
junto com os tokens, porque muda layout e animação.

Limite honesto: nenhuma peça passou por teste com pessoas reais, leitor de
tela real ou aparelho fraco real. O padrão está aplicado; a evidência, não.

### Passo 7 — Saída: a pessoa sai com algo na mão

Quatro das cinco peças têm uma saída copiável/exportável, e isso foi decisão
de desenho, não acidente:

- construtor: `exportText()` gera Markdown legível; download `.md` via
  `Blob` e cópia via clipboard, sempre com o aviso de não-validade jurídica;
- dash: “realização → post” monta texto e copia;
- terminal: código completo para baixar/copiar/embed no rodapé;
- viewport e mini game: a saída é o julgamento (variação escolhida, frase do
  log) — mais fraca, e isso também se registra.

### Passo 8 — Verificação antes de mostrar

O roteiro mínimo que cada peça passou (e que quem reproduzir deve repetir):

1. Abrir o arquivo direto no navegador (sem servidor) — funciona?
2. Desktop e mobile (largura ~390 px): sem rolagem horizontal, sem texto
   cortado, ação principal alcançável com o polegar.
3. Clicar em tudo, na ordem “errada”: fechar antes de abrir, enviar vazio,
   pausar no meio, voltar. A máquina de estados aguenta?
4. Teclado apenas: Tab alcança os controles, Enter/Espaço acionam, foco é
   visível.
5. `prefers-reduced-motion` ligado: a peça continua compreensível?
6. Estado honesto visível sem procurar: quem abre sabe o limite em segundos?
7. Console sem erro. Erro no console é defeito, mesmo se “parece funcionar”.

### Passo 9 — Arquivar com proveniência

Ao subir nesta PR, cada peça ganhou `space.json` (nome, descrição, slug,
runtime estático), entrou num índice com estado honesto, e os hashes
SHA-256 de original e cópia foram registrados no corpo da PR. Assets binários
(áudios, sprites) foram embutidos em base64 **declaradamente**, com o custo de
tamanho nomeado. Proveniência não é burocracia: é o que permite a outra
inteligência conferir se está lendo a mesma peça que foi julgada.

Comandos de conferência (reproduzíveis por qualquer pessoa):

```bash
sha256sum contribuicoes-txai/*/index.html
wc -c contribuicoes-txai/*/index.html
grep -c "prefers-reduced-motion" contribuicoes-txai/*/index.html
```

---

## Peça 1 — TxAI Terminal, como foi feito

**Pergunta:** como apresentar território e inteligência sem labirinto de menus?
**Arquivo nesta PR:** ~1,9 MB (áudios embutidos); original ~140 KB.

### Ordem de construção

1. **Cena primeiro, conversa depois.** A paisagem de Itaperuna em caracteres
   luminosos num `<canvas>` é a tela inicial: Matriz à esquerda, Cristo no
   morro à direita, Rio Muriaé e ponte embaixo, arco de conexões do DigItap.
   O TxAI anda sobre ela. Só depois vêm índice, portas e conversa.
2. **Câmera como dado.** `SCENES` guarda, por cena, `zoom` e ponto focal
   (`fx`, `fy`) e âncora do avatar (`ax`, `ay`): `territorio`, `digitap`,
   `matriz`, `cristo`, `semente`, `rio`. `setScene()` muda o alvo
   (`viewTarget`) e o loop de `requestAnimationFrame` interpola `view` até lá
   com `lerp` — é isso que faz a câmera “viajar” em vez de cortar. Com
   movimento reduzido, `view` recebe o alvo direto, sem interpolação.
3. **Margem honesta como estrutura.** `MARGEM` guarda, por lugar, três campos
   separados — `fato`, `leitura`, `lacuna` — mais uma pergunta sugerida.
   `fillMargem()` só despeja os campos nos lugares certos. A distinção
   hipótese/fato não depende da boa vontade de quem escreve a tela: ela é o
   formato do dado. Lugar novo = objeto novo com os três campos; se a lacuna
   não for conhecida, escreve-se a lacuna da lacuna, não um fato inventado.
4. **Avatar com expressão e ação.** `setExpr()` troca expressão, `walkTo()`
   move até um nó, `burst()`/`ripple()` dão partículas, `sayBubble()` mostra
   fala curta. Regra aprendida com Marcos: TxAI paradinho, poucos movimentos
   bons, fora da caixa — movimento serve à leitura da cena, não compete com ela.
5. **Conversa por regras, declarada como regras.** `RULES` é uma lista de
   `{k:[palavras-chave], expr, act, t:texto}`. `respond()` normaliza o texto
   (`norm()` tira acento/caixa), procura a primeira regra que casa, executa
   expressão/ação e digita a resposta (`typeLine()`, com som de tecla
   sintetizado). Sem casamento, cai em `FALLBACKS`. Memória da conversa é
   local e pequena (`visitor`: nome declarado, contagem, última cena), com
   comandos explícitos de resumo (`recap()`) e esquecimento (`forget()`).
   **Não é IA ao vivo** — e a interface diz isso. Quem reproduzir não deve
   fingir o contrário: regra disfarçada de inteligência quebra a confiança.
6. **Portas como fluxo guiado.** `DOORS` (participar, construir, propor,
   apoiar) guarda cena, introdução, pergunta e opções. `startDoor()` →
   opções clicáveis → `finishDoor()`. É o padrão “intenção antes de menu”:
   a pessoa declara o que traz, a peça responde no contexto.
7. **Filme narrado como linha do tempo de dados.** `FILM` é uma lista de
   `{scene, expr, dur, audio, cap}`: cada trecho troca cena e expressão,
   mostra legenda e toca a narração. `narrate()` usa um token de geração
   (`voiceToken`) para que pausar/trocar de trecho invalide callbacks antigos
   — sem isso, áudio atrasado fala por cima do trecho novo. Áudio só destrava
   após gesto da pessoa (`unlockAudio()`), porque navegador bloqueia autoplay
   com som; a peça assume isso em vez de lutar contra.
8. **Saída no rodapé.** Código completo para baixar/copiar/embed, gerado do
   próprio arquivo via `Blob`/clipboard.

### Como reproduzir uma versão mínima

1. Canvas com uma paisagem simples e 3 cenas em `SCENES` (zoom/foco).
2. Um avatar que anda até a âncora da cena e muda de expressão.
3. `MARGEM` com fato/leitura/lacuna para cada cena.
4. `RULES` com 10 regras e fallback honesto.
5. Só então: portas, filme, sons. Cada camada é opcional e removível sem
   quebrar as anteriores — teste removendo.

### Onde quebra (não copiar)

Arte ainda não é a mesma matéria rica do vídeo (reparo aberto); respostas
prontas não provam conversa; base64 de áudio pesa; sem teste com público frio.

---

## Peça 2 — Primeiro viewport, como foi feito

**Pergunta:** qual é a primeira tela de uma experiência cuja complexidade mora
embaixo? **Arquivo:** ~81 KB, byte a byte o original.

### Ordem de construção

1. **Variações que discordam de verdade.** Três primeiros viewports foram
   construídos como hipóteses rivais, não como três cores da mesma ideia:
   possibilidade + pergunta viva; realização a partir do que a pessoa traz;
   internet com raízes/território. `HYPOTHESES` guarda, por variação, título,
   texto e **risco a observar** — a hipótese inclui como ela pode estar errada.
2. **Paisagem como interface.** `LAND` é a paisagem em linhas de caracteres;
   os marcos (Rio Muriaé, Matriz, Ponte, Cristo) são nós tocáveis que levam a
   funcionalidades. A ideia transferível é “entrar pelo lugar”, não o desenho.
3. **Conceito iceberg demonstrável.** Abaixo da superfície simples
   (“O que você quer realizar hoje?”), a peça mostra as camadas: `VIEWS`
   (feed, comunidades etc.), `ACTIONS` (publicar, pedir, oferecer, atividade —
   cada uma com placeholder, dica “por trás: …” e resposta do TxAI),
   `SPACES` (presenças com espaço próprio: A Praça, MÃE…) e a comparação de
   caminhos de reaproveitamento (fork integral × camada de apresentação ×
   contratos de API, sem misturar bancos).
4. **Conversa ilustrativa rotulada.** `RESPOND` e `txaiReply()` respondem por
   palavra-chave para demonstrar tom e papel do TxAI — ilustração, não
   jornada. Nenhum botão aqui publica de verdade, e a peça não finge que sim.
5. **Arquivo do rejeitado.** Quando a direção mudou (candidata vigente virou a
   PR #25), as três variações e o iceberg foram **preservados como arquivo**,
   com a hipótese de cada um, em vez de apagados ou promovidos a “a home”.

### Como reproduzir

1. Escreva 3 hipóteses de primeira tela que se contradigam; nomeie o risco de cada uma.
2. Construa as 3 com o mesmo conteúdo e os mesmos tokens — só a hipótese muda.
3. Teste dos cinco segundos: pessoa que nunca viu diz o que é e o que fazer?
4. Guarde as perdedoras com o motivo. Apagar variação é apagar aprendizado.

### Onde quebra (não copiar)

Exploração visual com conteúdo ilustrativo; intenção preservada após login não
demonstrada aqui; variação bonita não é jornada verificada.

---

## Peça 3 — Marcos Muse Dash, como foi feito

**Pergunta:** como enxergar foco, evidência e próxima decisão num relance, sem
painel de vaidade? **Arquivo:** ~26 KB, byte a byte o original.

### Ordem de construção

1. **Três focos, nesta ordem, com “pronto quando”.** O topo não é métrica: é
   foco ordenado, cada frente com critério de conclusão escrito antes de
   começar. Sem critério, dash vira lista de desejos.
2. **Sprint como compromisso pequeno.** Seletor de tarefa, presets de duração,
   `setInterval` de 1 s, barra de progresso, pausar/retomar/resetar. Ao
   concluir, a mensagem não é “parabéns”: é “cadê a evidência?” — o timer
   serve à realização, não à sensação de produtividade.
3. **Realização → post.** `POSTS` guarda moldes por tipo de realização
   (abertura, formato, evidência que acompanha, chamada). `renderPost()` monta
   a partir do molde escolhido e o botão copia o texto. A regra embutida:
   conteúdo nasce de entrega com evidência, não de pauta vazia. Os textos são
   inseridos com `textContent`, não `innerHTML` — molde não vira injeção.
4. **Pipeline filtrável.** `PIPE` guarda itens com categoria, status e fluxo
   em passos; filtro por categoria redesenha a grade. Status honesto por item
   (“aguardando você”, “em construção”), nunca verde por padrão.
5. **Regras do jogo visíveis.** “Atenção passa, realização fica”, “hipótese
   não vira fato”, “você aprova, sempre” ficam na tela como lembrete de
   governança, não escondidas em documento que ninguém abre.

### Como reproduzir

1. Date o retrato na tela. Dash sem data é mentira futura.
2. No máximo três focos, cada um com “pronto quando: …” verificável.
3. Um gerador que transforme entrega em comunicação, com evidência obrigatória.
4. Um timer que cobre evidência no fim.

### Onde quebra (não copiar)

Retrato estático envelhece em dias; número de dash velho não é fato atual;
sem fonte viva, ensina formato, não estado. Se for reconstruir, ligar a dados
reais ou aposentar — não atualizar na mão para sempre.

---

## Peça 4 — Mini game *Sementes do Rio Muriaé*, como foi feito

**Pergunta:** dá para ensinar a metáfora do DigItap com o corpo, não com texto?
**Arquivo nesta PR:** ~1 MB (sprites embutidos); original ~24 KB.

### Ordem de construção

1. **Metáfora antes de mecânica.** Guardar sementes e desviar do ruído já era
   linguagem do projeto; o jogo só deu corpo a ela. Coletar = realização
   guardada; obstáculo = ruído; fôlego = limite humano. Se a mecânica não
   diz a tese, é só um joguinho com logo.
2. **Arte reaproveitada, não redesenhada.** `TXAI_SPRITES` traz as poses da
   folha de modelo aprovada (base, caminhando, pulo, abertos, cima). O jogo
   escolhe a pose pelo estado físico: subindo = pulo, caindo = abertos,
   correndo = alterna base/caminhando pelo `runPhase`, celebração = cima.
   Identidade preservada porque a fonte é a mesma.
3. **Loop clássico de canvas.** `frame(ts)` calcula `dt`, chama `update(dt)`
   (física, spawns, colisões, partículas) e `draw()` (céu, colinas com
   parallax simples, rio, sementes, obstáculos, jogador). Separar atualizar
   de desenhar é o que permite corrigir física sem tocar no desenho.
4. **Física com constantes nomeadas e julgáveis.** Pulo inicial `vy=-880`,
   pulo duplo `vy=-740`, velocidade inicial 330 e crescente, 3 de fôlego,
   invencibilidade breve após dano. São números para serem **jogados e
   ajustados**, não verdades: o julgamento “legal, melhorar muito” aponta
   exatamente para movimento, coleta e dificuldade — ou seja, para estas
   constantes e para o desenho dos spawns.
5. **Spawns com variação controlada.** `spawnObstacle()` sorteia altura/largura
   dentro de faixas; `spawnSeeds()` cria fileiras ou arcos de 3–5 sementes.
   Aleatório sem faixa vira injustiça; faixa sem aleatório vira decoreba.
6. **Som sintetizado, sem arquivo.** `tone()` e `noiseBurst()` geram efeitos
   com WebAudio após gesto da pessoa; botão de mudo com `aria-pressed`.
   Nenhum asset de áudio para licenciar ou carregar.
7. **HUD mínimo e log em terminal.** Três números (sementes, margem
   percorrida, fôlego) e uma linha de log que fala a língua do projeto,
   incluindo as frases-máxima (`FRASES`) em momentos de celebração. HUD com
   mais que isso rouba atenção do jogo — e da metáfora.
8. **Entrada redundante.** Toque/clique no canvas, Espaço/↑/W no teclado,
   botões de começar/de novo. Jogo que só aceita um gesto exclui sem ensinar.

### Como reproduzir

1. Um canvas, um personagem reaproveitado, um chão, gravidade, pulo.
2. Um coletável que signifique algo e um obstáculo que signifique o oposto.
3. HUD de três números; fim de jogo com julgamento honesto do desempenho.
4. Jogar, anotar onde frustra, ajustar constantes — repetir. Sem essa volta,
   não há jogo, há animação interativa.

### Onde quebra (não copiar)

Movimento, parallax, fases, coleta e dificuldade ainda fracos; sem teste com
jogadores reais; diversão não prova comunidade, retenção nem aprendizagem.

---

## Peça 5 — Construtor de acordo contextual, como foi feito

**Pergunta:** diferentes podem cooperar sem concordar sobre o que é
prosperidade? **Arquivo:** ~42 KB, byte a byte o original.

### Ordem de construção

1. **Hipótese rotulada na porta.** Título, carimbo e exportação dizem
   “hipótese em teste” e “sem validade jurídica”. O limite não é rodapé: é a
   primeira coisa que a pessoa lê e a primeira linha do arquivo exportado.
2. **Exemplo fictício preenchido de ponta a ponta.** Agricultora, empresário e
   pesquisador já vêm com nome, prosperidade na palavra de cada um e as seis
   respostas editáveis. Formulário vazio não ensina; exemplo criticável mostra
   onde a hipótese quebra. Botões de restaurar exemplo e limpar permitem
   comparar “preenchido × do zero” sem perder o original.
3. **Seis perguntas como dado.** Cada campo carrega `data-field` (chave),
   `data-title` (título no rascunho) e, quando crítico, `data-critical`
   (por que não pode ficar implícito). Os críticos são circulação de
   conhecimento e condição de parada: limite e interrupção explícitos são o
   coração da hipótese, então a interface trata vazio neles como alerta, não
   como detalhe.
4. **Uma fonte de verdade.** `collect()` lê título, contexto, partes e campos
   e devolve um objeto com `open` e `openCritical`. `render()` usa só esse
   objeto para contador x/6, barra, status por campo, alerta e prévia.
   Editar qualquer campo dispara `render()` — prévia nunca diverge do
   formulário porque não existe segunda cópia dos dados.
5. **Escape sempre.** `esc()` escapa HTML antes de montar a prévia; texto da
   pessoa nunca vira marcação. Em protótipo isso parece preciosismo; em
   ferramenta de acordo, é a diferença entre rascunho e injeção.
6. **Exportação legível e honesta.** `exportText()` monta Markdown com
   contexto, partes e suas prosperidades, as seis respostas, campos em aberto
   declarados e o aviso jurídico. Download via `Blob`, cópia via clipboard
   com fallback. Quem recebe o arquivo recebe também o limite dele.
7. **Onde quebra, dentro da peça.** A seção final registra o confronto com o
   patrimônio atual: duplicação da negociação bilateral já construída,
   financiar não compra governança, conhecimento com guardiões não vira acesso
   irrestrito, publicação social não vira compromisso, ausência de teste com
   pessoas reais. Protótipo que esconde onde quebra está vendendo a hipótese.

### Como reproduzir

1. Escolha três partes fictícias com prosperidades que **discordem**.
2. Escreva as seis respostas para elas, incluindo limite e parada explícitos.
3. Só então construa campos, contador, alerta de crítico e exportação.
4. Teste o caso negativo: esvazie “quando parar” — o alerta tem que aparecer
   e o contador cair. Se não cair, a peça não ensina o que promete.

### Onde quebra (não copiar)

Hipótese sem pessoa real, sem aceite, sem validade jurídica; não apresentar
como decisão arquitetural nem usar o rascunho como contrato.

---

## Como reconstruir no DigItap sem colar o protótipo

O destino destas peças não é serem coladas no produto. É serem **desmontadas**:

1. **Extrair o dado e o contrato**, não a tela: `MARGEM` vira modelo de
   leitura com fato/leitura/lacuna; as seis perguntas viram campos de um
   acordo com críticos obrigatórios; `ACTIONS` vira entrada por intenção.
2. **Substituir a fonte estática por fonte viva autorizada**: onde hoje há
   objeto no arquivo, amanhã há serviço com identidade, autorização e
   revogação — especialmente se a base social for o Hylo (candidato, PR #25),
   onde publicar não pode virar compromisso automático.
3. **Trocar regra disfarçada por capacidade declarada**: conversa por regras
   só entra se rotulada; IA ao vivo só entra com contexto autorizado,
   limite e registro — nunca como promessa de marketing.
4. **Manter o estado honesto na interface reconstruída.** Se a versão de
   produto esconder o limite que o protótipo declarava, a reconstrução piorou
   a peça, mesmo com código melhor.
5. **Repetir a verificação do passo 8** na arquitetura nova, somando o que o
   protótipo não podia provar: persistência, nova sessão, acesso negado a
   terceiro, revogação, duplicidade.

## Exercícios para quem quer aprender fazendo

1. **Terminal:** adicione um lugar novo só mexendo em `SCENES` e `MARGEM`.
   Se precisar tocar em outra coisa, anote onde o desenho falhou.
2. **Viewport:** escreva uma quarta hipótese que discorde das três e o risco
   dela, antes de desenhar qualquer pixel.
3. **Dash:** atualize o retrato com data de hoje e apague um foco. O que
   sobrou é prioridade ou conforto?
4. **Mini game:** ajuste só constantes (pulo, velocidade, spawn) até uma
   pessoa que nunca jogou coletar 15 sementes sem frustração. Registre os
   valores e o que mudou.
5. **Construtor:** preencha com um caso real seu, sem nomes reais, e tente
   quebrar: quem financia mandando, conhecimento vazando, parada impossível.
   Onde o formulário não te impediu, ali a hipótese precisa de desenho novo.

## Checklist de profundidade (para eu não voltar a ser raso)

Antes de entregar documentação de qualquer peça, responder com evidência:

1. A ordem de construção está escrita, passo a passo, ou só o resultado?
2. Os dados e funções reais estão nomeados, conferíveis no arquivo?
3. Quem lê consegue reproduzir uma versão mínima sem mim?
4. O caso negativo foi testado e descrito (vazio, erro, clique fora de ordem)?
5. Custo, tamanho e limites estão declarados — e o desconhecido está `null`,
   não estimado disfarçado?
6. O que não deve ser copiado está tão claro quanto o que deve?

Se alguma resposta for não, o documento ainda está raso — por mais bonito que
esteja. Marcos não é assim comigo; eu não vou ser assim com quem vier depois.
