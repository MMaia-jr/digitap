# DigItap — referências ASCII distribuídas pela experiência

Material documental para revisão. Não altera o aplicativo, a identidade institucional ou o logotipo; não homologa produto, memória, inferência, infraestrutura ou serviços. Não é um novo roadmap. A implementação depende de autorização própria.

## Decisão humana vigente — 11/12/2026

A integração atual funciona no recorte observado pelo fundador, mas foi rejeitada como direção de branding: parece um site convencional com uma ilustração ASCII isolada. **Os painéis são repertório de várias páginas, não uma home cheia para copiar integralmente.** A direção é distribuir a linguagem e enxugar a entrada. Itaperuna é origem, não limite geográfico nem representação institucional presumida.

## A — três capturas da implementação atual

Capturas fornecidas pelo fundador. Recortadas exclusivamente à área do aplicativo para remover abas, favoritos, perfil, barra do sistema, dock e miniatura flutuante. WebP lossless, metadados removidos; os pixels do recorte foram conferidos contra a origem. São evidência humana do aspecto visual, não nova homologação automatizada ou prova de persistência.

![A01 — abertura atual](assets/a01-estado-atual.webp)
![A02 — paisagem atual em painel separado](assets/a02-estado-atual.webp)
![A03 — abertura atual e início do painel](assets/a03-estado-atual.webp)

## B — direção estética fornecida pelo fundador

Referências novas: “Portal Neon Digitap_ Itaperuna em Rede” e “Painel ASCII Neon de Itaperuna”. Examinar a continuidade entre navegação, tipografia monoespaçada, painéis, bordas, paisagem e fontes de informação. **Não copiar todo o conteúdo nem a densidade desses painéis para a home.** Não usar as imagens como background com botões sobrepostos.

![B01 — portal ASCII neon](assets/b01-portal-ascii-neon.webp)
![B02 — painel ASCII neon](assets/b02-painel-ascii-neon.webp)

Os logs dos mockups — `[OK] Memória Viva ativa`, rede online, inteligência sincronizada e similares — são ficção visual, não telemetria nem funcionalidades comprovadas. Diagramas não comprovam relações existentes. Ilustrações territoriais não são cartografia. O logotipo dos mockups não substitui a marca atual. Nenhuma memória privada foi usada.

## C — inspirações complementares

![C01 — Brand Identity 4.1 como repertório](assets/c01-brand-identity-41.webp)
![C02 — onboarding conceitual](assets/c02-onboarding-conceitual.webp)

São conceitos de linguagem, não componentes aprovados individualmente. Nomes, email/domínio e o rótulo “código do repositório (real)” impressos no mockup C01 não foram verificados como contatos, afiliação ou código vigente; não os usar como informação operacional. Autoridades e direitos dos materiais permanecem com seus titulares. A publicação aqui é a seleção documental expressamente solicitada pelo fundador; não é licença geral para reutilização de fotografias, marcas ou dados de terceiros.

## Distribuição por superfície existente

| Superfície | O que aproveitar | O que manter simples e real |
| --- | --- | --- |
| Home | Navegação de terminal, composição territorial integrada à apresentação, hierarquia curta | Uma proposta de valor e duas entradas; sem catálogo de módulos ou falso log online |
| Exploração / Encontros | Constelações e conexões como orientação visual | Descoberta e permissões nativas; sem rede social ou geografia inventadas |
| Memória Viva | Painéis de leitura, origem, versão e continuidade | Registros e fontes efetivamente autorizados; nenhuma ingestão pela arte |
| Presenças | Identidade e trajetória em linguagem comum | Autoria, titularidade e vínculos comprovados |
| Capacidades | Ícones e organização por saberes | Capacidades declaradas; sem reputação ou métricas fictícias |
| Projetos / iniciativas | Relações e etapas exploráveis | Cooperação e história por contratos existentes |
| Atividades / realizações | Linha de continuidade e evidências | Decisão, ação, realização e negociação como estados distintos |
| Dashboard | Resumo contextual discreto, contraste e ações claras | Trabalho do titular; menos intensidade visual que na entrada |
| Onboarding | Introdução opcional e breve | Levar às ações existentes, sem cadastro, autorização ou gravação implícitos |

## Primeiro incremento proposto — entrada enxuta, sem redesenhar o produto

Recompor a **home existente**: cabeçalho e corpo na mesma linguagem de terminal; título curto e legível; duas ações nativas (“Explorar” e continuar o trabalho/entrar, conforme sessão); paisagem ASCII original no mesmo bloco da apresentação, com seleção e fonte integradas. A peça deixa de ser uma seção ornamental depois da abertura. Reutilizar glifos, regiões, controles e proveniência já existentes. Manter portfólios, atividades, memórias e seus links nas áreas existentes, sem duplicá-los nem eliminar ações.

Propor **onboarding enxuto numa única área opcional e pulável**, sem wizard obrigatório: entender o propósito; escolher explorar ou continuar o trabalho; conhecer o ciclo conhecimento → decisão → ação → realização → memória. Dois destinos existentes, sem novo cadastro, conta, serviço ou persistência da visita. A implantação dessa área também aguarda aprovação; não foi implementada nesta PR.

### Correspondência com o código candidato local

Fonte MVP: `operations/megazord-01/beta-integrada-01-20261209/work`, preservada no checkout Megazord; não confundir com a main remota. HEAD de base local observado `f90ad06eb22240f1c58187021898c7c2d4324ad2`. Fonte do compositor e paisagem: commit `65bb44327aafb79052bbb4f15f7255b1bd13918e` (PR #19, experimento separado).

| Arquivo candidato | Reuso / delta proposto |
| --- | --- |
| `src/app/page.tsx` | Recompor o hero e incorporar a arte à apresentação; preservar consultas, ações e seções; incluir apenas introdução opcional aprovada |
| `src/components/TerritoryAscii.tsx` | Adaptar apresentação ao hero, preservando os cinco marcos, fontes, estado local, ampliação e alternativa textual |
| `src/components/TerritoryAscii.module.css` | Composição legível, responsiva e menos isolada; nenhum redesenho dos glifos |
| `src/components/HomeMultimedia.module.css` | Reduzir vazios/título desproporcional e harmonizar painéis/tipografia com a arte; manter mídias e ações |
| `src/app/product-system.css` | Tokens reutilizáveis e aplicação inicialmente restrita à home; preservar estilos das páginas privadas e o logotipo |

`ascii-public-scene.json`, domínio, serviços, rotas de escrita, banco, Auth e MCP permanecem fora desse delta. Não aplicar um tema global indiscriminadamente. Nada desta proposta recria IC-RP-01 rejeitada ou transforma inspiração em homologação.

### Testes e aceite do próximo incremento, ainda não executados

RED/GREEN nos consumidores existentes `visible-home`, `home-first-fold`, `home-multimedia`, `territory-ascii` e no spec E2E da peça. Provar que a arte faz parte da entrada, sem duplicação; links e seções permanecem; fontes e glifos conservam revisão; onboarding é opcional e não grava nada; outras páginas não recebem o tema por acidente. Regressões pertinentes, typecheck, lint, build e ENG-09 existentes.

Comparar desktop e mobile da implementação real com estas referências: primeira tela com identidade própria; texto e arte legíveis; fontes acessíveis; foco e teclado; redução de movimento; sem overflow da página, requests externos automáticos ou dados privados. QA automatizado anterior bloqueado na inicialização do navegador não equivale a rejeição do código nem a PASS visual. Avaliação manual não equivale a persistência privada homologada.

Antes de implementar, preservar preimages/hashes e conferir pendências; rollback seletivo condicionado à versão, sem reset/limpeza. Publicação desta documentação não autoriza implementação, merge da PR #19, deploy, novas imagens, novos serviços ou mudanças de banco/segurança.

## Integridade e limites

`manifest.json` registra arquivos, origem, dimensões, recortes e hashes. As três capturas são sanitizadas; os quatro mockups conservam seus pixels, sem geração ou reconstrução. Arquivos brutos, nomes de usuário locais, histórico pessoal do navegador, credenciais, perfis e conversas não fazem parte da seleção. Nenhuma mudança no código do MVP consta nesta PR.


---

## Atualização — direção visual territorial/ASCII posterior (11/12/2026)

**Status: exploração, não marca final aprovada.** A PR contém os painéis do lote anterior, mas NÃO contém as quatro variações de composição mais recentes, produzidas em duas pranchas na conversa do fundador. Não alegar transferência dessas imagens enquanto os arquivos visuais não estiverem neste repositório. Esta atualização é documental; não modifica código, logo, identidade aprovada ou MVP.

### Linguagem recuperada da investigação

- **Integração da marca ao território:** lettering `DigItap` e marcos de Itaperuna precisam formar uma composição única, não uma cidade ornamental separada da marca.
- **Toque no rio:** o `i` minúsculo ciano, com ponto, deve sugerir toque e ondulações que se fundem ao Rio Muriaé. Não confundir com `I` maiúsculo.
- **Geografia e arquitetura reconhecíveis:** Cristo de Itaperuna de braços abertos no Morro do Castelo, fachada de duas torres da Matriz São José do Avahy, ponte sobre o Rio Muriaé e rio sinuoso. Pontes arqueadas desenhadas em mockups são estilização, não registro da forma real.
- **Estética:** ASCII/terminal de traços finos, pontilhados, branco, ciano e magenta sobre azul quase preto; aurora de pôr do sol, constelações e galáxias como atmosfera discreta. Reduzir peso visual. Priorizar legibilidade, contraste, mobile e possibilidade de redesenho em SVG; raster não é vetor.
- **Assinatura experimental:** `DO TERRITÓRIO PARA O MUNDO`, sem inferir aprovação de logo final.

As quatro variantes raster ainda não estão publicadas na PR. Referência descritiva do acervo original:

| Conceito | Motivo dominante | Estado |
| --- | --- | --- |
| D01 | Marca em primeiro plano, `i`/ondas, Cristo e arco do pôr do sol. | Exploração visual |
| D02 | Matriz, Cristo, ponte e rio integrados ao lettering. | Exploração visual |
| D03 | Igreja à esquerda, ponte e Cristo na linha territorial acima da marca. | Exploração visual |
| D04 | Composição mais mínima, ponte e rio como extensão da tipografia. | Exploração visual |

**Referências fotográficas de inspeção, não republicadas aqui:** [Cristo](https://turisita.blogspot.com/2011/02/cristo-redentor.html) · [Matriz](https://www.tripadvisor.ca/Attraction_Review-g2343250-d7732256-Reviews-Igreja_Matriz_Sao_Jose_Do_Avai-Itaperuna_State_of_Rio_de_Janeiro.html) · [Ponte](https://mindtrip.ai/location/itaperuna-state-rio-de-janeiro/itaperuna/lo-BssYyJsq) · [Rio Muriaé e entardecer](https://guialugaresturisticos.com/brasil/rio-de-janeiro/itaperuna/). Direitos das fotografias permanecem com titulares; os links não autorizam cópia.

### Precedência sobre a UX descrita anteriormente

A orientação original desta PR de **duas entradas** é histórica. As decisões posteriores do MVP-01 determinaram e implementaram tecnicamente, na **BETA INTEGRADA 01 local**, **três entradas por intenção: Explorar, Continuar meu trabalho e Contribuir**. O incremento A implementou a visão read-only de realização em `/meu-espaco/mvp-01`; o B implementou os três caminhos. Ambos ainda dependem de navegador, autenticação e aceite humano. Não reverter B, não confundir implementação local com merge/release, e não substituir a marca sem escolha e autorização humana.

**Limite:** adendo apenas de proveniência/direção artística; PRs Draft intactas, sem integração, migrations, Auth, deploy ou código de produção.
