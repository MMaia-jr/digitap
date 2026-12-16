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
