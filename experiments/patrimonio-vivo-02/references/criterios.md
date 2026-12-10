# Critérios registrados antes da composição

1. Entrada obrigatória: exportação TXT real do Asciify, 200/260/320 colunas, ASCII U+0020–U+007E e LF; fotografia com dimensões e procedência, direitos e hash; versão/configuração do Asciify explícitas. Sem esses insumos, não gerar obra nem alegar fidelidade.
2. Proporção: altura = round(colunas × altura_foto/largura_foto × 0,55), tolerância de uma linha. O recorte, se necessário, deve ser explícito e aplicado à fotografia e à conversão.
3. Regiões anotadas na fotografia utilizada, sem importar a geometria do protótipo. Verificar duas cúpulas/cruzes, campanários, painel central, cruz, vitral, porta, ornamentos, muro, gruta e duas escadas. O que não estiver visível deve constar como limitação.
4. Composição: preservar exatamente a ocupação espaço/não espaço, nenhum glifo alterado em bordas protegidas; até 1% das células alteradas; diferença média de cobertura de tinta de cada trecho <= 0,12. Isso limita distorção, mas não comprova reconhecimento arquitetônico humano.
5. Toda inserção deve apontar para F####, E### ou B### existente e seus S##; texto somente visual_token, referência bíblica ou data do registro. Apenas fatos confirmados e eventos documentados/derivados; divergências excluídas da malha.
6. Explorador mantém todos os 162 fatos, 31 fontes, 27 eventos, 16 referências e 4 conflitos, preservando texto e estados originais. Teclado, regiões, busca, zoom e leitura integral.
7. TXT, SVG e PNG reproduzem a mesma malha; SVG sem paths/imagens; HTML sem fundo fotográfico. Fotografia aparece apenas no comparador explicitamente identificado.
8. Repetição determinística de entradas/configuração gera matrizes e mapa idênticos. Renderização PNG pode variar entre fontes e versões do navegador; registrar ambiente e hashes.
9. Inspeção humana lado a lado é obrigatória e separada dos testes numéricos. Não homologar reconhecimento por teste de ASCII ou preservação de contorno.
