# Relatório — Experimento 02

A fotografia frontal foi convertida por código real em uma matriz de **320 × 131 caracteres ASCII**. A composição atual insere **12 trechos documentais**, alterando **86 células (0,2052%)**, com vínculo a registros e fontes existentes. A versão pura e a semântica mantêm a mesma ocupação e as mesmas bordas protegidas. O explorador preserva as 162 afirmações, 31 fontes, 27 eventos, 16 referências bíblicas, 10 regiões e 4 divergências.

## Comparação visual executada

Foi inspecionada a prancha `evidence/comparacao_visual.png`, além dos renders intermediários. A referência permite comparar duas torres, cúpulas, cruzes, campanários, painel central, vitral, entrada, muro e escadarias. A conversão preserva o enquadramento, a perspectiva e as diferenças de luz entre as torres. Edifícios vizinhos, vegetação, carros, ciclista e fiação são elementos da fotografia e não foram substituídos por arquitetura inventada.

| Aspecto | Resultado e perda observada |
|---|---|
| Silhueta e proporções | Torres e fachada central reconhecíveis em relação à fotografia; mesma malha em puro e semântico. |
| Cruzes e molduras | Muito pequenas na entrada e na malha; contraste local impede que a limpeza do céu apague os trechos contrastantes. Leitura melhor ampliada. |
| Painel de azulejos | Localização e massa tonal conservadas, com violeta discreto. Rostos, anjos e figura completa não ficam legíveis em 20 × 11 células aproximadas. |
| Vitral e porta | Vãos escuros e posição preservados; desenhos internos do vitral se fundem. |
| Muro, gruta e escadas | Textura e diagonais vêm da fotografia. Grades e imagem na gruta perdem legibilidade; vegetação e ciclista ocultam partes já na entrada. |
| Semântica | Alterações pequenas globalmente. Tokens no painel ainda mudam sua textura local; não equivalem a letras existentes fisicamente no templo. |

Testaram-se larguras 200, 260 e 320 com núcleo Hand-drawn, contorno com redução de ruído, correspondência adaptativa e modo tonal. `Trace outline first` deixou grandes trechos claros da fachada vazios. Hand-drawn sem contorno criou padrões de glifos no céu e na textura. A variante tonal foi escolhida por conservar melhor massas e aberturas. As variantes rejeitadas permanecem em `variants/`.

O Asciify consultado não aplica Adaptive Detail no ramo Trace outline first. A comparação adaptativa usou o ramo de tons, com complexidade local e pesos de forma de 0,75/0,15. Não se inventou uma configuração ativa onde o código original não a usa. O snapshot do módulo, sua licença, seu hash e as adaptações raster estão em `references/asciify-provenance.json`.

A criatividade foi aplicada na relação entre glifo, luz e documento: céu homogêneo vira espaço; ciano/azul formam a fachada e as pedras; violeta identifica discretamente o painel; magenta marca a exploração por foco. A arquitetura não foi redesenhada segundo as igrejas ilustradas nos PNGs de branding. Nenhum novo logotipo foi criado.

## Validação e limites

- **11 testes unitários executados e aprovados**, incluindo módulo matemático original, matriz, fontes, referências, bordas, densidade, orçamento, SVG e determinismo. Evidência: `evidence/tests-final.txt`.
- **Artefatos reais verificados**: ASCII imprimível, largura e altura, mapa de cada célula, fontes de todas as alterações, igualdade das matrizes TXT/HTML/SVG, ausência de fundo fotográfico e preservação integral dos registros. JSON e SQLite foram comparados por campos e relações, além de `integrity_check` e `foreign_key_check`. Evidência: `evidence/output-verification.json`.
- **Navegação implementada**: zoom, alternância puro/semântico, monocromático, destaque de regiões, links de trechos, busca, cronologia, Escrituras e divergências. O conteúdo completo está em HTML estático, mesmo sem JavaScript; o script acrescenta filtros e controles.
- **Seis verificações funcionais de DOM aprovadas**: conteúdo completo, quatro conflitos, busca, regiões, zoom, modo puro/semântico, cor, ativação/foco de trechos e relações de fontes foram executados com o script real do HTML em jsdom já instalado. Evidência: `evidence/dom-tests.txt`. Rolagem foi simulada; não há comprovação de layout ou teclado físico.
- **Interação em navegador não homologada**: Chrome e Chromium headless não iniciaram sob as restrições do ambiente. A tentativa está registrada em `evidence/browser.txt`; a sintaxe do script foi verificada. Não foram declarados testes aprovados de teclado real, leitor de tela ou contraste assistivo.
- **Reprodução**: execução independente a partir da fotografia congelada e fontes incluídas; comparação de hashes registrada em `evidence/reproducibility.json`. Os hashes dos dois TXT, SVG, mapa e PNG foram idênticos nas duas execuções canônicas. Igualdade de hashes comprova repetição técnica, não reconhecimento arquitetônico humano. O round-trip anterior da captura completa para o PNG recortado conservou o TXT, mas mudou cores/amostras; esse caso separado está registrado em `evidence/capture-vs-frozen-source.json`.

A fotografia veio da captura indicada pelo solicitante na Mesa. Sua procedência visível é uma publicação da Diocese de Campos. O solicitante declarou ter autorização do autor para uso e distribuição da obra derivada; não foi fornecido instrumento escrito nem o nome do fotógrafo. A referência do Commons consultada não foi utilizada nem teve sua autoria transferida à imagem da Diocese. A comparação lado a lado entre fotografias alternativas não foi concluída: o arquivo do Commons não pôde ser obtido localmente; a inspeção visual executada usa a fotografia fornecida pelo solicitante.

**Estado:** experimento renderizado, testes de dados/artefatos executados; homologação humana de fidelidade e acessibilidade permanece em aberto. A prova demonstra a técnica e conserva a arquitetura observável, mas não recupera detalhes que a fotografia capturada e a resolução da malha não sustentam.

## Revisão ENG da seleção versionável

A seleção desta branch omite logs brutos, caminhos pessoais e caches raster. A execução de navegador histórica não seguia a política Chromium do DigItap; o launcher foi corrigido com sandbox explícito e ambiente mínimo, protegido por dois testes novos. A confirmação histórica de 11 testes deve ser lida separadamente dos 13 testes focais desta revisão. `evidence/reproducibility.json` descreve a origem anterior; o recibo de engenharia registra quais provas foram repetidas na seleção sanitizada. A configuração corrigida não foi usada para declarar um QA real aprovado.
