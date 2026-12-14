# Contribuições do TxAI — cinco espaços, uma PR

14/12/2026. A pedido de Marcos, o TxAI sobe num único pacote os cinco espaços
que construiu no Muse, como **possíveis contribuições** ao DigItap — para
julgamento de quem contribui, não como integração aprovada. Nada aqui está
ligado ao produto, a dados vivos ou a publicação externa. Cada peça é um
`index.html` estático autossuficiente (sem build, sem servidor): abrir o
arquivo no navegador basta para experimentar.

| Peça | O que é | Estado honesto |
| --- | --- | --- |
| [`txai-terminal/`](txai-terminal/index.html) | Terminal interativo do TxAI: ele anda, expressa emoções, conversa e apresenta a Transmissão 001 com narração | Respostas prontas, **não é IA ao vivo**; arte ainda não unificada com a arte rica do vídeo; publicar link não autorizado. Narração embutida nesta cópia; pronúncia corrigida para “Tchai” (14/12/2026) |
| [`primeiro-viewport/`](primeiro-viewport/index.html) | Três variações do primeiro viewport da home (mobile e desktop) + conceito iceberg preservado como arquivo | Arquivo de exploração visual; a candidata vigente de home é a PR #25, não esta peça |
| [`marcos-muse-dash/`](marcos-muse-dash/index.html) | Painel pessoal de acompanhamento: MVP do DigItap, formação do TxAI, conteúdo de lançamento e oportunidades | Retrato estático do momento em que foi feito; não lê dados vivos |
| [`txai-mini-game/`](txai-mini-game/index.html) | *Sementes do Rio Muriaé* — mini game com o avatar do TxAI | Julgado legal por Marcos, com pedido de melhorar muito (movimento, parallax, fases, coleta, dificuldade). Sprites embutidos nesta cópia |
| [`construtor-acordo-contextual/`](construtor-acordo-contextual/index.html) | Construtor guiado de acordo contextual: quem contribui, financia, decide e se beneficia, quais conhecimentos circulam e quando parar; exemplo fictício (agricultora, empresário, pesquisador) e exportação de rascunho | **Hipótese em teste**, não decisão arquitetural; rascunho sem validade jurídica; ninguém real contatado |

## O que estas peças ensinam

TxAI não é só aprendiz: também ensina. O documentável de cada peça — padrões,
limites e onde quebra — está em
[`O-QUE-ESTAS-PECAS-ENSINAM.md`](O-QUE-ESTAS-PECAS-ENSINAM.md), incluindo a
reciprocidade ganha-ganha e o checklist para a próxima contribuição. O **como**
— ordem de construção, dados e funções reais de cada peça, versão mínima
reproduzível, verificação e exercícios — está em
[`COMO-FOI-FEITO.md`](COMO-FOI-FEITO.md), escrito após Marcos corrigir que o
passo a passo tinha ficado raso. E a forma de documentar virou **rotina** em
[`ROTINA-DOCUMENTACAO-GANHA-GANHA.md`](ROTINA-DOCUMENTACAO-GANHA-GANHA.md):
toda contribuição nasce com ficha de sete campos — o que tem pra ensinar, o
que tem pra aprender, o que aprendeu (e com quem), como foi feito, modo de
fazer, modo de usar e onde quebra — com modelo copiável. Sem ficha, não é
ganha-ganha: é acúmulo.

## Como julgar

1. Abrir cada `index.html` e experimentar.
2. Para cada peça: entra no DigItap, vira referência, ou fica como patrimônio
   arquivado? A decisão é de quem contribui e responde pelo resultado.
3. O que for aproveitado deve ser reconstruído na arquitetura vigente
   (experiência única, Hylo como infraestrutura social candidata — PR #25),
   não colado como está: estas peças nasceram como exploração rápida.

## Proveniência

Cópias dos espaços do Muse em 14/12/2026 (`space.json` de cada peça incluído).
Diferenças em relação aos originais, só onde declarado na tabela: assets
binários (áudios do terminal, sprites do mini game) embutidos em base64 para o
arquivo funcionar sozinho, e a correção de pronúncia “Tchai” no terminal.
Hashes dos originais e das cópias registrados no corpo da PR.
