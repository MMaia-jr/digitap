# De qual referência as grandes marcas partem para construir a logo?
### E qual referência o Digitap deve adotar — 2026-12-16

## Resposta curta

Grandes empresas **não partem do favicon, nem do Instagram, nem do site isoladamente**.
Elas partem de **um símbolo-mestre vetorial construído numa grade**, pensado desde o início
para sobreviver ao menor tamanho — e dele derivam um **sistema de versões por faixa de tamanho**.
O favicon é o **teste mais duro**, não a referência de partida; o perfil social e o app icon
são **aplicações** desse sistema, cada uma com máscara e tamanho mínimo próprios.

Em uma frase: **parte-se da geometria do símbolo + do menor tamanho onde ele precisa ser reconhecido;
todas as outras versões são derivações documentadas dessa referência.**

---

## Evidências

### 1. O sistema tem 4 degraus (logo responsiva)
A prática consolidada de identidade digital organiza a marca em quatro tiers, cada um com
faixa de tamanho e função próprias — não é um arquivo encolhido, são desenhos relacionados:

| Degrau | O que é | Onde vive | Faixa típica |
|---|---|---|---|
| 1. Assinatura completa | símbolo + nome + descritivo | site (hero), impresso, apresentação | 200–240px+ |
| 2. Assinatura principal | símbolo + nome | cabeçalho do site, documentos | 80–300px |
| 3. Símbolo / monograma | só o símbolo | avatar social, app icon, menu mobile | 32–140px |
| 4. Micro-marca | redução geométrica / silhueta | favicon 16–32px, notificação | 16–32px |

Regra que rege os degraus: **quanto menor o tamanho, mais simples a versão** — cada degrau
remove o detalhe que para de ler no tamanho anterior (linhas finas <2px, espaços internos
apertados, gradientes). Ao simplificar, engrossa-se o traço 15–30% em relação à caixa do símbolo.

Fontes: https://brainy.ink/paper/responsive-logo-systems ·
https://brainy.ink/paper/responsive-logo-design ·
https://publishkaro.com/blog/how-to-design-responsive-logos-for-brands ·
https://trace-logos.ru/en/blog/adaptivnyj-logotip/

### 2. O teste começa pelo menor tamanho
Checklist recorrente de quem constrói sistema: **desenhar/testar o degrau do ícone primeiro,
em 32×32px; se funciona ali, escala para cima.** Nenhum traço pode renderizar abaixo de ~2px
no tamanho mínimo; no máximo 3 cores no símbolo pequeno; testar no tamanho real de uso,
não no mockup a 100%. Ou seja: o menor contexto é o **critério de aprovação da geometria**,
mesmo que a referência de desenho seja o símbolo-mestre grande.

Fonte: https://brainy.ink/paper/responsive-logo-design

### 3. Google (2015): o exemplo canônico
O redesign de 2015 não partiu do favicon: partiu de uma **fonte geométrica própria (Product Sans)**
e de um sistema de três estados da mesma marca — logotipo completo, pontos dinâmicos e o **"G"
compacto para contextos pequenos**. O G é derivado direto da letra do logotipo, mas com
**peso visual aumentado para aguentar tamanhos pequenos**, desenhado **na mesma grade da
iconografia de produto** e refinado opticamente. O logotipo foi "testado exaustivamente em
vários tamanhos e pesos" e ganhou padrões de espaçamento, área de proteção e especificações
técnicas (redlines) para tela e impresso.

Lição: a versão pequena **não é o desenho grande encolhido** — é o mesmo desenho **redesenhado
mais pesado** para o tamanho pequeno, na mesma grade.

Fonte primária: https://design.google/library/evolving-google-identity

### 4. Spotify: regras com número
Manual público: logo completa nunca abaixo de **70px** em tela (20mm impresso); ícone sozinho
nunca abaixo de **21px** (6mm); área de proteção = **metade da altura do ícone** em todos os lados;
ícone sozinho só quando falta espaço ou a marca já está estabelecida; o nome nunca aparece sem o ícone.
É o padrão de manual: **cada versão tem tamanho mínimo escrito e área de respiro medida numa
unidade da própria logo** (para escalar junto).

Fonte primária: https://developer.spotify.com/design

### 5. Apple / app icon: mestre quadrado, sistema mascara
Para app icon, a referência é um **mestre quadrado 1024×1024** (vetor como arquivo de trabalho,
PNG como entrega); o sistema aplica a máscara (cantos arredondados/círculo) e gera os tamanhos
menores. Não se desenha o canto arredondado nem sombra: entrega-se quadrado, conteúdo essencial
centrado, longe dos cantos. Google Play: mestre 512×512, raio de canto de 30% aplicado pela loja.
Instagram segue a mesma lógica: foto quadrada, máscara circular aplicada pela plataforma —
por isso margem segura dentro do círculo.

Fontes: https://www.lolasquared.com/blog-app-icon-size · https://jusnod.com/image-sizes/app-icon

### 6. Grade de construção e área de proteção
Manuais sérios definem: grade geométrica de construção (círculos/módulos dos quais as formas
são cortadas), unidade X tirada da própria logo para a área de respiro (ex.: altura da letra,
metade do ícone — Unilever usa 2× a altura do "U"; GitLab, a altura do "a"), tamanho mínimo
em px e mm por versão, versões monocromáticas/negativas e galeria de usos proibidos.
A grade é o que permite redesenhar a versão pequena **sem trair** a grande: mesmas proporções,
mesmos ângulos, só peso e detalhe ajustados.

Fontes: https://logoblockchain.com/blog/logo-clear-space ·
https://dardo.studio/en/blog/brand-guidelines/

---

## Então, qual é "a referência" de partida?

1. **A geometria do símbolo-mestre** (vetor, numa grade) — é a fonte única da verdade.
2. **Validada pelo menor tamanho** (favicon/comentário, 16–32px) — é o teste que aprova ou reprova a geometria.
3. **Derivada em degraus documentados** — assinatura completa → principal → símbolo → micro-marca,
   cada um com tamanho mínimo, área de respiro e arquivos próprios (SVG/PNG/ICO, cor/mono/negativa).
4. **Aplicada nas máscaras de cada plataforma** — círculo do Instagram, squircle do iOS, aba do navegador —
   sem redesenhar para cada uma: quem mascara é a plataforma.

Quem parte do favicon perde identidade; quem parte só do desenho grande perde legibilidade.
Quem parte do **sistema** ganha os dois.

---

## Recomendação para o Digitap

Contexto: o **D ASCII detalhado está aprovado nos tamanhos grandes** (perfil, capa, vídeo);
o **favicon simplificado liso NÃO foi aprovado pelo Maia** — e a pesquisa mostra por quê ele
soava errado: ele trocou a linguagem (pixel/ASCII) por geometria lisa, ou seja, quebrou a
identidade em vez de redesenhar dentro dela. O Google não trocou a letra no G pequeno:
engrossou a mesma letra. O caminho certo aqui é o equivalente:

**Referência de partida do Digitap: o D ASCII como símbolo-mestre vetorial, numa grade de pixels
declarada** (ex.: grade 16×16 ou 24×24 módulos), do qual derivam os degraus:

1. **Assinatura completa** — D + DIGITAP + "Raízes no território. Conexões com o universo."
   (prancha 4.1; site hero, apresentações, impresso).
2. **Assinatura principal** — D + DIGITAP (cabeçalho do site, documentos, collab).
3. **Símbolo** — só o D ASCII detalhado (foto de perfil @digitap.br, app icon, capa de episódio).
   Tamanho mínimo a declarar, ex.: nunca abaixo de ~48px.
4. **Micro-marca (a redesenhar e aprovar)** — o **mesmo D, na mesma grade de pixels, mas com
   pixels maiores e menos módulos**: grade grossa (ex.: 8×8 ou 10×10), traço engrossado,
   terminal `>_` mantido se ler em 16px ou reduzido a `>` se não ler. Continua ASCII/pixel —
   é o D em baixa resolução por desenho, não uma forma lisa estranha. Testar em 16, 24, 32px
   reais (aba do navegador + comentário do Instagram) antes de aprovar.

Regras para fechar junto:
- **Área de respiro:** X = altura de 1 módulo da grade (ou metade da altura do D no símbolo),
  em todos os lados.
- **Tamanhos mínimos escritos** por degrau, em px (e mm para impresso), no manual.
- **Máscaras:** entregar sempre quadrado; Instagram/iOS/navegador mascaram. Conteúdo essencial
  dentro do círculo seguro.
- **Arquivos:** SVG mestre de cada degrau + PNGs exportados + favicon.ico/SVG; versões
  ciano sobre escuro, mono branca, mono preta.
- **Nada da versão pequena entra em uso sem aprovação do Maia no tamanho real** — foi exatamente
  o teste que reprovou o favicon atual, e é o teste certo.

Próximo passo sugerido: desenhar 2–3 candidatas de micro-marca **em grade de pixels grossa**
(mantendo a pegada ASCII) e mostrar em mock nos tamanhos reais — comentário, aba, notificação —
para o Maia aprovar ou reprovar vendo, não imaginando.
