# DIGITAP — Patrimônio Vivo / Experimento 02

Abra **igreja_ascii_semantica.html** diretamente no navegador. O HTML é autocontido e funciona offline; a fotografia está embutida apenas no comparador fechado. Nenhum servidor, instalação ou acesso ao DigItap é necessário.

A obra usa a fotografia frontal identificada pelo solicitante, com autorização do autor declarada nesta conversa. A captura foi recortada para excluir navegador, outras abas e dados da Mesa. O nome do fotógrafo não está identificado na captura; não se atribuiu a fotografia a terceiros por semelhança. Procedência e limites da evidência: `references/fotografia.json`.

## Arquivos principais

- `igreja_ascii_puro.txt`: matriz ASCII de 320 × 131 células; espaços finais fazem parte da imagem.
- `igreja_ascii_semantica.txt`: mesma malha, com seleção documental rastreável.
- `igreja_ascii_semantica.svg`: arquitetura exclusivamente em `text`/`tspan`, sem paths, imagens ou máscaras.
- `igreja_ascii_semantica.html`: obra, zoom, seleção de região, navegação por trechos, modo puro, monocromático, busca, cronologia, fontes e divergências. Todos os 162 fatos permanecem consultáveis.
- `preview_ascii.png`: caracteres desenhados por AppKit/Menlo; nenhuma geração de imagens por IA.
- `mapa_glifos.json`: todas as células, coordenadas, caracteres, cores, bordas, regiões e vínculos documentais das inserções; inclui motivos de omissão e hashes de entrada.
- `evidence/comparacao_visual.png`: fotografia, ASCII puro e composição semântica lado a lado.
- `RELATORIO.md`: resultados, limitações e evidências.

`variants/` conserva TXT/SVG das larguras 200, 260 e 320, incluindo Hand-drawn, Trace outline first/Reduce noise, Adaptive Detail e conversão tonal. O modo final foi escolhido pela comparação visual, não pela configuração inicial. Os scripts são do experimento, **não comandos oficiais do Asciify**.

## Reprodução

Ambiente usado: macOS, Node.js 22.23.2, Python 3.14 e Swift/AppKit já instalados, fonte Menlo. Sem pacotes adicionais. Veja `evidence/environment.json`.

Na pasta do pacote:

```sh
python3 reproduce.py
```

O script compila a pequena ponte raster local em `/private/tmp`, prepara novamente a fotografia congelada de `inputs/`, executa o módulo real do Asciify, compõe a semântica, renderiza PNG, gera HTML e executa os testes. Não usa rede. As funções matemáticas originais estão em `vendor/asciify/dither.js`, com a licença MIT integral. A versão do módulo é fixada pelo SHA-256 do arquivo, registrado em `references/asciify-provenance.json`; não foi possível confirmar um commit Git do snapshot consultado pela ferramenta web.

Este recorte versionável omite os caches raster volumosos e os logs brutos da origem. `reproduce.py` gera novamente esses caches a partir do PNG incluído, em diretório temporário exclusivo para o compilador. Depois da primeira reprodução, `node finish.cjs` recompõe os artefatos sem rede. A renderização pode variar com fonte/AppKit; a igualdade de hashes histórica está delimitada no relatório e não homologa este recorte alterado por consequência.

Teste opcional de interface, com Playwright **já instalado**, sem servidor:

```sh
PLAYWRIGHT_MODULE=/caminho/para/playwright BROWSER_PATH=/caminho/para/chromium node tests/browser.cjs
```

Esse teste não conseguiu iniciar o navegador no ambiente desta execução; sua existência não representa aprovação da interação. A saída da tentativa está em `evidence/browser.txt`.

O explorador também foi executado em jsdom já disponível no workspace: seis verificações funcionais aprovaram filtros, zoom, modos de exibição, ativação/foco de trechos e relações de fontes. Repetição opcional: `JSDOM_MODULE=/caminho/para/jsdom node --test tests/explorer.dom.cjs`. Evidência: `evidence/dom-tests.txt`. DOM simulado não verifica renderização, teclado físico nem leitor de tela.

## Método e rastreabilidade

1. Acervo original JSON/SQLite/TXT/HTML copiado sem alteração. Quantidades, campos e relações JSON/SQLite verificados. O README encontrado em Downloads pertencia a SOV-01 e foi excluído como documento deste acervo.
2. Critérios e testes de composição escritos antes da implementação: `references/criterios.md`, `tests/compositor.test.cjs` e `evidence/tests-before.txt`.
3. Correspondência de glifos e detecção de bordas executadas com as funções reais do Asciify; rasterização AppKit substitui a dependência do Canvas. Diferenças estão documentadas; não se afirma equivalência pixel a pixel à interface web.
4. A variante tonal final usa `luminanceToChar` do Asciify. Células de céu azul homogêneo viram espaços; contraste local conserva cruzes e contornos. Painel e fachada são protegidos dessa limpeza. A cor de cada caractere vem das amostras da fotografia e da paleta inspirada no branding.
5. Regiões anotadas na fotografia deste experimento. A geometria do protótipo antigo não é consultada. Dados municipais e o Rio Muriaé permanecem no explorador quando não há lugar visual adequado.
6. Inserções usam apenas tokens, referências ou datas existentes, ligadas aos IDs originais e suas fontes. Preservam espaço/não espaço, bordas fortes e orçamento de alteração de 1%. Uma inserção pode ser omitida quando não cabe com segurança.
7. Versos bíblicos aparecem no explorador como referências e resumos identificados; não se inventam citações literais. Divergências são apresentadas com suas fontes e resoluções propostas originais.

Fonte da ferramenta: https://github.com/dwooods/asciify (MIT). Referências fotográficas avaliadas: Diocese de Campos e Wikimedia Commons; a foto de Aldair Sales, CC BY-SA 3.0, foi uma candidata consultada, **não a imagem usada**. O acervo factual continua tendo suas 31 fontes originais; a pesquisa visual e o branding ficam em metadados separados.

O pacote é um experimento local independente. Não houve integração ao aplicativo, publicação externa, instalação ou mudança de infraestrutura. A homologação visual e de acessibilidade assistiva não foi declarada.

## Fronteira com o frontend recorrente

Este experimento usa um acervo público congelado. Não importa nem lê memórias privadas, não acrescenta endpoint, não modifica Auth/DB e não entra no build Next.js. O uso recorrente pretendido deve reutilizar as versões, fontes, qualificação, permissões e revisão humana dos contratos nativos do DigItap. Veja a proposta de consumo em `docs/digitap/PATRIMONIO-VIVO-FRONTEND.md` na raiz do repositório. A PR propõe admissão do experimento e do conceito de site, não adoção operacional automática.
