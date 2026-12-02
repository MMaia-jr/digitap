# DIGITAP — ADITIVO DE PRODUTO: MULTIMÍDIA, CONECTIVIDADE E CIRCULAÇÃO DIGITAL

**Complemento ao CHECKPOINT-BETA-01 — 25/11/2026**

## 1. Direção estratégica

O DigItap deve ser uma plataforma territorial aberta, conectada ao ecossistema digital já utilizado pela população brasileira.

Não pretendemos substituir WhatsApp, Instagram, TikTok, X, Facebook ou outras plataformas. Pretendemos aproveitar sua ampla utilização para fortalecer a circulação de informações, a descoberta de capacidades, a articulação territorial e a geração de oportunidades.

O DigItap deve funcionar como uma referência organizada e permanente da identidade, das capacidades, das iniciativas e das realizações de seus participantes.

As redes sociais funcionam também como canais de comunicação, descoberta e distribuição.

## 2. Perfis e portfólios multimídia

Pessoas físicas, empresas, organizações e coletivos devem poder enriquecer suas apresentações com:

- Foto de perfil.
- Imagem de capa.
- Galeria de fotografias.
- Vídeos curtos de apresentação.
- Registros de trabalhos, produtos e serviços.
- Registros de atividades e realizações.
- Portfólio multimídia.

Essas mídias não devem constituir um feed de entretenimento. Devem contribuir para a apresentação, a expressão, a confiança e a demonstração de capacidades.

Utilizar armazenamento de objetos, preferencialmente o Supabase Storage já existente, mantendo apenas referências e metadados no PostgreSQL.

Priorizar compressão, carregamento sob demanda, limites por perfil, acessibilidade, controle de visibilidade e remoção de metadados sensíveis.

Avaliar o reaproveitamento de soluções OSS como Uppy, browser-image-compression e ferramentas de processamento de vídeo, sem reinventar mecanismos maduros.

Não contratar infraestrutura adicional sem necessidade demonstrada.

## 3. Conectividade com plataformas externas

Possibilitar que cada participante associe à sua presença no DigItap seus canais digitais:

- WhatsApp e WhatsApp Business.
- Instagram.
- TikTok.
- X.
- Facebook.
- YouTube.
- LinkedIn.
- GitHub.
- Sites próprios.
- Outros links relevantes.

Apresentar os canais por meio de ícones reconhecíveis, acessíveis e visualmente integrados à identidade do DigItap.

A inclusão de um canal deve ser voluntária, com controle de visibilidade e possibilidade de remoção.

Validar URLs, protocolos e destinos, prevenir links maliciosos e distinguir links declarados pelo participante de vínculos cuja titularidade tenha sido efetivamente verificada.

Não exigir integração por API, OAuth ou acesso a contas externas quando um link seguro resolver a necessidade.

## 4. Compartilhamento do DigItap

Facilitar o compartilhamento externo de:

- Perfis pessoais e institucionais.
- Portfólios.
- Projetos.
- Atividades e eventos.
- Oportunidades e necessidades públicas.
- Realizações e resultados autorizados.

Disponibilizar ações claras de compartilhamento, utilizando os recursos nativos do navegador e do dispositivo quando disponíveis, links diretos compatíveis com cada plataforma e opção de copiar endereço.

Preparar páginas públicas com metadados Open Graph, títulos, descrições e imagens de compartilhamento adequadas.

O conteúdo compartilhado deve conduzir o visitante de volta à página correspondente do DigItap, e não simplesmente à página inicial.

Respeitar as limitações de cada plataforma. Quando não existir compartilhamento direto suportado, oferecer alternativas como copiar o link ou gerar um cartão visual compartilhável.

## 5. Ciclo de retroalimentação digital

Estabelecer um fluxo contínuo:

Presença no DigItap → Compartilhamento nas redes sociais → Descoberta por novas pessoas → Retorno ao DigItap → Novas conexões, capacidades e realizações → Novo compartilhamento.

A circulação deve beneficiar tanto os participantes quanto o desenvolvimento do ecossistema territorial.

O DigItap deve transformar a atenção distribuída nas redes sociais em possibilidades concretas de colaboração, participação e desenvolvimento local.

## 6. Soberania e privacidade

A integração com plataformas externas não deve comprometer a autonomia do DigItap.

- Não exigir conta em rede social para participar.
- Não transferir informações privadas automaticamente.
- Não incorporar rastreadores publicitários desnecessários.
- Não publicar em nome dos participantes sem consentimento.
- Não depender de uma única plataforma externa.
- Preservar a portabilidade dos dados e dos conteúdos.
- Respeitar a LGPD, os direitos de imagem e a proteção de crianças e adolescentes.

Perfis demonstrativos devem utilizar mídias autorizadas ou fictícias e não direcionar visitantes a contatos reais sem autorização.

## 7. Integração com o território demonstrativo

Os exemplos do ambiente beta devem explorar progressivamente essas possibilidades.

Uma empresa demonstrativa pode apresentar produtos e canais de atendimento.

Uma artista pode apresentar fotografias de seus trabalhos, vídeos curtos e portfólio.

Uma organização pode divulgar iniciativas, registrar realizações e compartilhar atividades.

Um coletivo pode apresentar suas ações, necessidades e formas de participação.

Esses exemplos devem demonstrar concretamente o valor do DigItap e contribuir para um onboarding baseado na exploração e na utilização.

## 8. Encaminhamento operacional

Estas são diretrizes de produto aprovadas pelo fundador para a evolução do DigItap.

Não constituem autorização para iniciar imediatamente um novo módulo, reconstruir interfaces ou alterar a infraestrutura.

Manter a sequência estabelecida:

BETA-01 — Recuperar.
BETA-02 — Povoar.
BETA-03 — Utilizar.
BETA-04 — Refinar.
BETA-05 — Publicar.

Incorporar estas capacidades ao contexto canônico, avaliar o que já existe no código e implementar incrementalmente, considerando reutilização, custo operacional, segurança e experiência do usuário.

Preservar a versão publicada como base evolutiva.

O objetivo é construir um DigItap vivo, visualmente atrativo, conectado e capaz de aproveitar os hábitos digitais existentes da população para fortalecer o território.
