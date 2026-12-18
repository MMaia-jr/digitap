# Identidade visual — logo D do Digitap

Registro da logo **D** aprovada pelo Maia em 2026-12-16, a partir da prancha
DIGITAP :: BRAND IDENTITY 4.1 ("Raízes no território. Conexões com o universo.").
O D é desenhado em pixels/ASCII ciano (`#00E5FF`) sobre fundo escuro (`#050814`),
com o terminal `>_` dentro — sistema de identidade da prancha: terminal/comando
+ letra D + pixels (dados/fluxo).

## O sistema aprovado

Grandes marcas não partem do favicon, do Instagram ou do site isoladamente:
partem de um símbolo-mestre construído numa grade, testado pelo menor tamanho,
e dele derivam versões por faixa de tamanho (ver
`referencia-construcao-logo-2026-12-16.md`). Aqui o símbolo-mestre é o D ASCII.

| Versão | Uso | Estado |
| --- | --- | --- |
| **D detalhado** (grade fina de quadradinhos) | Foto de perfil do Instagram (`@digitap.br`), tamanhos grandes, capa, vídeo | **Aprovado pelo Maia** (opção 1 no comparativo de perfil) |
| **Micro-marca C v2** (grade grossa 16×16, D fechado e legível) | Tamanhos pequenos com arquivo próprio: favicon do site, ícone de app | **Aprovada pelo Maia** |
| D simplificado de geometria lisa (`svg/logo-digitap-d-simplificada*.svg`, `svg/favicon.svg`) | — | **Não aprovado** — trocou a linguagem pixel/ASCII; fica só como registro do caminho descartado. Não usar. |
| Micro-marcas A, B e C (v1) | — | Candidatas superadas pela C v2. Registro apenas. |

## Instagram não troca a imagem

Ponto decisivo, apontado pelo Maia: o Instagram **não** separa versão grande
de versão pequena. A foto de perfil é a mesma imagem reduzida no comentário,
no story e na grade. Por isso a escolha da foto de perfil foi feita vendo os
dois D lado a lado nos tamanhos reais (mock comparativo): o detalhado ganha no
perfil grande e perde textura no comentário (~40px); a C v2 lê em todos os
tamanhos, mas é mais simples no perfil. **O Maia escolheu o D detalhado
(opção 1)** para o perfil, assumindo essa troca. A C v2 fica para os lugares
que aceitam arquivo próprio (favicon, app), onde a redução é controlada por nós.

## Arquivos nesta pasta

- `svg/logo-digitap-d.svg` — D detalhado vetorial, ciano sobre fundo escuro.
- `svg/logo-digitap-d-mono-branco.svg` / `svg/logo-digitap-d-mono-preto.svg` —
  monocromáticas, fundo transparente.
- `svg/logo-digitap-d-simplificada*.svg`, `svg/favicon.svg` — **não aprovados**
  (ver tabela acima).
- `geradores/` — scripts Python/Pillow que desenham tudo do zero (nada de
  recorte de captura de tela): logo detalhada 1080×1080, vetores/ícones/mock,
  candidatas de micro-marca, micro-marca C v2 e mock comparativo de perfil.
  Alguns scripts têm caminhos absolutos do ambiente onde foram criados
  (`/home/hatch/workspace/your_files/logo-digitap/`); ajustar `BASE`/`out`
  antes de rodar.
- `referencia-construcao-logo-2026-12-16.md` — pesquisa de como grandes
  marcas constroem logo e de qual referência partir.
- `MANIFESTO-binarios.md` — lista dos PNG/ICO gerados (logo 1080, ícones,
  micro-marca C v2 em 16–512px, mocks de aprovação) com tamanhos e SHA-256.

## Limitação honesta desta PR

Os PNG/ICO são arquivos binários e o conector GitHub usado para abrir esta PR
só transporta arquivos de texto (UTF-8). Por isso os binários **não** estão
nesta branch: estão reproduzíveis pelos geradores em `geradores/` e
inventariados com hash em `MANIFESTO-binarios.md`. Para versionar os binários
de verdade, subir a partir de um checkout local (git) ou anexar numa revisão
posterior — decisão do Maia.

## Estado

Draft, sem merge. Nada publicado por esta PR; a foto de perfil do
`@digitap.br` é colocada pelo Maia.

## Ficha ganha-ganha

1. **O que tem pra ensinar:** identidade não é um arquivo só: símbolo-mestre
   em grade, versão detalhada para tamanhos grandes e micro-marca de grade
   grossa para tamanhos pequenos com arquivo próprio. No Instagram, onde a
   mesma foto de perfil é reduzida no comentário, a escolha precisa ser
   julgada nos tamanhos reais, assumindo a troca entre presença no perfil e
   textura no micro. Custo: manter sistema, geradores, manifesto e versões
   descartadas nomeadas, em vez de uma imagem solta.
2. **O que tem pra aprender:** a logo D detalhada continua reconhecível no
   comentário real depois da aplicação? A micro-marca C v2 sustenta favicon e
   app sem perder o D? Próximo experimento: aplicar com autorização, conferir
   perfil/comentário/story em aparelho real e registrar leitura e correções;
   gerar favicon a partir da C v2, não da simplificada não aprovada.
3. **O que aprendeu (e com quem):** com Maia, que apontou que o Instagram não
   troca a imagem entre perfil e comentário e escolheu o D detalhado vendo o
   comparativo em tamanhos reais; com a pesquisa de construção registrada em
   `referencia-construcao-logo-2026-12-16.md`, que o menor tamanho é teste
   duro, não ponto de partida; e com o caminho descartado da geometria lisa,
   que trocou a linguagem pixel/ASCII e ficou marcado como não aprovado.
4. **Como foi feito:** a partir da prancha DIGITAP :: BRAND IDENTITY 4.1;
   geradores Python/Pillow em `geradores/` desenham logo, vetores, ícones,
   candidatas de micro-marca, C v2 e mock comparativo do zero, sem recorte de
   captura; SVGs detalhado e monocromáticos acompanham; 21 PNG/ICO foram
   inventariados em `MANIFESTO-binarios.md` com bytes e SHA-256. Alternativa
   descartada: D simplificado de geometria lisa e favicon derivado dele, por
   perder a matéria pixel/ASCII. Não registrado nesta ficha: métrica de
   reconhecimento com público real = `null`.
5. **Modo de fazer:** ajustar `BASE`/`out` nos geradores que ainda trazem
   caminho absoluto do ambiente de origem, rodar os scripts em `geradores/`,
   conferir os hashes contra `MANIFESTO-binarios.md` e julgar perfil e
   comentário lado a lado nos tamanhos reais. Caso negativo: se a versão
   simplificada lisa ou o favicon atual aparecerem como arte vigente, o teste
   falhou — estão marcados não aprovados e não devem ser usados.
6. **Modo de usar:** D detalhado para foto de perfil do @digitap.br e
   tamanhos grandes; micro-marca C v2 para favicon/app e outros lugares com
   arquivo próprio; monocromáticas onde a superfície pedir uma cor. Não
   esperar que esta PR aplique foto, publique marca ou versione os binários:
   PNG/ICO não estão nesta branch. Não testado com público real nem em
   comentário real publicado.
7. **Onde quebra / não copiar / não documentável:** binários fora da branch
   por limitação do conector de texto; geradores com caminhos absolutos
   precisam ajuste antes de rodar; `favicon.ico` e ícones 16/32/48 derivam da
   versão não aprovada — não usar; busca de anterioridade, registro de marca
   e licenciamento seguem pendentes antes de uso comercial amplo. Não copiar
   a simplificada como se fosse aprovada. Reconhecimento no micro real =
   `null` até teste autorizado.
