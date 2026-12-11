# DigItap — referência-mestra aprovada em 11/12/2026

**Decisão humana vigente para branding.** Natureza: REUTILIZAR / CONECTAR. Mesma BETA INTEGRADA 01 / MVP-01. Adendo à [documentação histórica](../README.md); preserva o manifesto anterior. Origem: [decisão registrada na PR #20](https://github.com/MMaia-jr/digitap/pull/20#issuecomment-7626784660).

O fundador reprovou a implementação visual anterior quanto à arte e à logo. Escolheu a logo da primeira imagem, a linguagem de site/páginas da segunda e aprovou a composição integrada da terceira. Esta composição é uma prancha de repertório, **não a homepage literal**, nem aprovação de funcionalidades, código ou vetorização. A presente seleção documental não homologa o MVP.

## Hierarquia das referências

| Arquivo no pacote original | Autoridade |
|---|---|
| `referencias/01-logo-identidade-original.png` | Fonte primária da marca: lettering branco/magenta, arco de conexões, gesto de tap, território e assinatura DO TERRITÓRIO PARA O MUNDO. Variante horizontal como referência para cabeçalho. |
| `referencias/02-linguagem-ascii-original.png` | Fonte da estética: interface terminal, tipografia computacional, painéis, ciano/magenta, paisagem ASCII e conexões cósmicas. O D pixelado não substitui a marca escolhida. |
| `referencias/03-prancha-mestra-aprovada-original.png` | Síntese de branding aprovada, gerada com assistência de IA a partir das duas referências. Não copiar a página inteira ou seus textos como especificação. |
| `referencias/04-prancha-mestra-aprovada-4x.png` | Ampliação Lanczos da síntese (6688 × 3764 px), sem redesenho, apenas inspeção. Não é vetor nem recupera detalhe inexistente. |
| `detalhes/logo-principal-recorte-3x.png` e `detalhes/logo-horizontal-recorte-3x.png` | Recortes ampliados de inspeção da referência 01; não são assets finais transparentes/vetoriais. |

**Transferência:** neste commit os binários ainda não foram incorporados. [Manifesto](manifesto-ativos.json) registra os hashes dos arquivos exatos conferidos no pacote local `DigItap_Branding_2026-12-11.zip`. Três originais são a seleção canônica para versionamento; os três derivados são reproduzíveis e opcionais para inspeção, evitando duplicação volumosa no histórico. Não confundir os arquivos WebP do lote anterior com estes PNGs. O Codex deve verificar sua presença e os hashes antes de declarar transferência concluída.

## Genealogia tecnológica e artística

- [PR #19](https://github.com/MMaia-jr/digitap/pull/19) e [relatório do Patrimônio Vivo 02](https://github.com/MMaia-jr/digitap/blob/65bb44327aafb79052bbb4f15f7255b1bd13918e/experiments/patrimonio-vivo-02/RELATORIO.md): fotografia frontal da Matriz São José do Avahy convertida por código em 320 × 131 caracteres; 12 trechos documentais, 86 células alteradas na variante semântica. Conversão tonal selecionada após comparação de variantes, não arquitetura redesenhada.
- [Proveniência fotográfica](https://github.com/MMaia-jr/digitap/blob/65bb44327aafb79052bbb4f15f7255b1bd13918e/experiments/patrimonio-vivo-02/references/fotografia.json): referência da Diocese de Campos; autorização do autor declarada pelo fundador para o uso e distribuição da derivada naquele experimento. Nome do fotógrafo e instrumento escrito não fornecidos. Não generalizar a autorização.
- [Asciify](https://github.com/MMaia-jr/digitap/blob/65bb44327aafb79052bbb4f15f7255b1bd13918e/experiments/patrimonio-vivo-02/references/asciify-provenance.json): módulo matemático de dwooods/asciify, licença MIT registrada, snapshot consultado em 10/12, SHA-256 fixado, rasterização adaptada. Não inventar commit upstream nem transferir a licença a fotos ou marcas.
- [Compositor territorial](https://github.com/MMaia-jr/digitap/blob/65bb44327aafb79052bbb4f15f7255b1bd13918e/experiments/digitap-site-ascii/README.md): malha 192 × 82, reaproveitamento do cameo da igreja fotorreferenciada, Cristo, ponte, praça, rio, céu cósmico e fontes. Paisagem interpretativa, não cartografia.
- [PR #20](https://github.com/MMaia-jr/digitap/pull/20): estudos de interface e branding por superfície; decisão anterior de não concentrar tudo na home. A proposta de duas entradas daquele lote é histórica: BETA INTEGRADA 01 passou a três intenções.
- Estudo integrado atual: arte generativa raster assistida por IA, a partir das duas imagens selecionadas pelo fundador. Não é saída do algoritmo Asciify, nem evidência de cópia pixel a pixel do compositor. A origem integral e as licenças dos dois PNGs anteriores não foram demonstradas. Reutilização produtiva depende de direitos e fidelidade.

## Gramática de identidade

Território (Itaperuna como origem, não limite), linguagem computacional (caracteres, código, terminal), inteligência cooperativa (redes e conexões), universo/expansão (constelações e galáxias) e tap/realização (ação humana). Ciano, magenta, branco e fundo azul quase preto; acentos verdes/dourados conforme referência. A implementação precisa de tokens, contraste e legibilidade, sem fixar arbitrariamente uma paleta definitiva. A identidade deve sobreviver à ausência da logo monumental e da paisagem em telas de trabalho.

| Superfície existente | Aplicação visual proposta |
|---|---|
| Home | Marca, capa territorial e mensagem enxuta; três caminhos reais. |
| Cabeçalho | Marca horizontal, navegação compacta, terminal; menu mobile funcional. |
| Exploração / Encontros | Constelações, relações, paisagem e descoberta real. |
| Memória Viva | Leitura, fontes, versões, proveniência e continuidade. |
| Presenças / capacidades / necessidades | Identidade, portfólio, saberes e demandas reais. |
| Projetos / iniciativas / cooperação | Etapas e compromissos; estados e permissões reais. |
| Atividades / realizações | Trajetória, evidência e resultados. |
| Biblioteca de Ações | Metodologias e ações realmente disponíveis. |
| Meu Espaço / visão A / login / onboarding | Menor ornamentação; foco na tarefa, controles claros e autorização existente. |

Distribuição é orientação estética, não ordem para redesenhar todas as páginas. Não transformar a prancha em background com hotspots, criar módulos pelos rótulos do mockup, repetir a cidade e a marca em toda tela, inventar métricas ou logs online.

## Continuidade de engenharia

Preservar incrementos A/B, visão protegida em `/meu-espaco/mvp-01`, três entradas (Explorar, Continuar meu trabalho, Contribuir), identidade, autorização, dados e fluxos existentes. Conferir o estado local pelo AGENTS/SitRep e ENG-01–12. Comparar os ativos e capturas reais com os originais antes de escolher o menor delta. Preservar glifos, fontes, cinco marcos e controles quando aplicáveis; não importar PR #19 inteira nem criar outro compositor por reflexo. Qualquer asset vetorial/transparente novo deve ter origem, transformação, comparação visual e aceite explícito. Proteger os originais contra substituição.

Primeiro testes de regressão e proposta focal autorizada; evidências antes/depois em desktop/mobile, teclado, foco, nomes acessíveis, contraste, zoom, movimento reduzido, overflow e rollback seletivo. Não repetir gates imutáveis sem delta material. Aprovação visual do fundador é independente dos testes e da homologação privada. Sem Auth, banco, Docker, migrations, serviços, merge, deploy ou ampliação do escopo por causa deste adendo.

Ver [handoff operacional](PARA-O-CODEX.md). Nenhuma implementação ou homologação decorre desta documentação.

## Decisão posterior do fundador — superfície territorial contínua (11/12/2026)

Esta direção complementa a seleção das imagens e prevalece sobre a leitura da paisagem como banner isolado. A referência-mestra continua sendo repertório; não é uma homepage pronta nem uma imagem de interface para receber botões sobrepostos.

A arte deve oferecer visão macro integrada do território e áreas temáticas reconhecíveis: Cristo, Rio Muriaé, ponte/infraestrutura, área urbana, igreja/centro e horizonte/expansão. A navegação pode aprofundar do micro ao macro. O fundador reconheceu a logo horizontal como correta; rejeitou a repetição da composição ASCII simples e pediu superar o recorte territorial pobre. Isso não constitui aceite da interface inteira.

| Área | Sentido de aprofundamento, mediante fontes |
|---|---|
| Cristo | História, patrimônio, identidade e investimentos públicos. |
| Rio Muriaé | Enchentes, biodiversidade, clima, bacia e dados ambientais. |
| Ponte/infraestrutura | Mobilidade, drenagem e conexão urbana. |
| Área urbana | Ruas, serviços, comércio, moradia e diagnósticos participativos. |
| Território | Integração de dados territoriais e inteligência pública. |

**Recorte da Beta:** preservar a sensação de paisagem inteira, integrar melhor a home, conservar Explorar/Continuar meu trabalho/Contribuir e preparar o reúso futuro. Um ou dois aprofundamentos conceituais são suficientes; não criar GIS completo, nova frente, backend ou plataforma de dados por consequência desta decisão.

A candidata local agora demonstra a visão macro na largura da composição e dois zooms conceituais reversíveis, Cristo/Rio, sobre a mesma ilustração da referência 03. A matriz ASCII real da PR #19, seus caracteres e fontes permanecem em exploração explícita. As fontes já disponíveis não provam séries sobre investimentos, enchentes ou biodiversidade; a interface identifica esses conjuntos como ainda não reunidos. Não houve ingestão ou pesquisa adicional de dados neste incremento.

**Limite do ativo:** a seleção ilustrada é uma região raster da prancha aprovada, preservada pixel a pixel. A visão macro não adiciona cortes sobre esse ativo; isso não recupera pixels fora da prancha, detalhe inexistente ou um original panorâmico separado. Ainda não há fundo contínuo em todas as páginas, novas rotas temáticas ou GIS. A evolução não autoriza reconstrução artística automática.

**Evidência local, não aceite:** os ensaios de interação macro/Cristo/Rio e as capturas completas ficam na candidata; o checkpoint técnico e os hashes constam no manifesto da proposta abaixo. A implementação permanece somente local. Homologação funcional privada, aceite visual do fundador e DOG-E02 mantêm seus gates próprios.

### Proposta artística posterior — resolução e dados (11/12/2026)

O fundador rejeitou também a resolução do ensaio macro: ampliar um recorte de 662 × 314 pixels não cria detalhe para zoom. Os testes de interação permanecem evidência técnica, nunca aceite da arte.

Foi preparada uma [nova proposta gerada](propostas/territorio-generativo-01.png), com cinco referências, incluindo fotografia real da Matriz, ASCII original e vocabulário de duas fontes públicas de código. [Manifesto](propostas/territorio-generativo-01.json) e [prompt integral](propostas/territorio-generativo-01-prompt.txt) preservam a origem e os limites. A saída efetiva é **1672 × 941 pixels nativos**, não 4K nem ampliação do recorte anterior. É proposta pendente de avaliação; ainda não está aplicada ao produto.

Os glifos de uma imagem gerada não comprovam bytes de código, linhagem por fragmento ou dados reais. A camada artística e a camada verificável de fontes/código/dados devem permanecer distintas. A cor organiza temas artísticos; não certifica autoridade. Dados públicos novos, séries ambientais, valores de investimento e memórias privadas não foram incorporados por esta geração. Não refazer a logo reconhecida como correta, não promover essa proposta ao lugar dos três originais aprovados e não abrir outra frente de produto.
