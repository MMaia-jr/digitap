# Proposta — coming soon + lista de espera no digitap.com.br

**Data:** 2026-12-17 · **Estado:** proposta aprovada pelo Maia como desenho, em PR draft para decisão. Nada foi publicado no site real, nenhum deploy foi feito e esta proposta não substitui a home atual sem decisão específica.

## 1. Contexto

O Digitap (di-gi-TÁP, o Itap de Itaperuna) já tem site e domínio: este repositório é o site, com beta experimental fechado, por convite, em teste. O estudo da porta de entrada (2026-12-16) concluiu que a porta não deve ser um site paralelo — é a evolução da home existente, na direção que o próprio repositório desenhou: camada de intenção ("O que você quer realizar hoje?") + identidade visual aprovada (logo D detalhada, terminal escuro, ASCII contido).

Enquanto o beta segue fechado, a página pública do digitap.com.br pode cumprir um papel simples e honesto: apresentar a semente, declarar o estado real e receber quem chega — em especial quem vem do Instagram e do Diário da Semente — numa **lista de espera (whitelist) do beta**, sem prometer cadastro aberto nem produto pronto.

Protótipo de linguagem aprovado pelo Maia em 2026-12-17: Space `digitap-vem-ai` (coming soon + lista de espera, uma tela). Este documento registra a proposta para o repositório; o protótipo é referência visual, não destino de publicação.

## 2. A página proposta — estrutura (menos é mais)

Uma tela, celular primeiro, linguagem terminal como linguagem visual — nunca como barreira:

1. **Topo enxuto:** logo D detalhada aprovada, nome Digitap, selo `[beta fechado · por convite]`.
2. **Frase de produto:** "Transforme uma intenção em realização, com memória" — a definição aprovada em 2026-12-13 (`docs/produto-em-uma-pagina-2026-12-13.md`), com subtítulo de uma linha: conectar necessidade com capacidade, nasceu em Itaperuna, serve ao mundo.
3. **Ciclo em 6 elos, numa linha:** intenção → contexto → conexão → compromisso pequeno → evidência → memória reutilizável.
4. **Diário da Semente:** chamada para a série de pré-lançamento (episódio 1, sexta à noite), ligando episódio ↔ repositório, sem reapresentar personagens nem tese — o episódio já fez isso.
5. **Lista de espera do beta** (seção 3).
6. **Perfis:** @maia.culture · @digitap.br · @mae.itaperuna · @txai.br.
7. **Rodapé honesto:** estado do beta, operador provisório, nenhuma parceria confirmada, links de governança/privacidade/termos/contestação já existentes e repositórios públicos como prova.

Identidade: terminal escuro `#050814`, ciano `#00E5FF`, logo D detalhada em tamanhos grandes e micro-marca C v2 como favicon (sistema por tamanho já registrado em PR draft de identidade visual), ASCII contido do rio Muriaé como faixa decorativa — sem empurrar o convite para fora da primeira tela, oculto de tecnologias assistivas, com toda a informação também em texto real.

O que **não** entra: manifesto, depoimentos, números, parceiros, preços/planos, chatbot, terminal falso, urgência ou escassez inventadas, qualquer dark pattern, promessa de cadastro aberto, de IA que conecta com critério demonstrado ou de impacto medido.

## 3. Lista de espera — necessidade e capacidade, sem fingir envio

Quem entra na lista declara, em formulário curto de uma coluna:

- **nome**;
- **contato** (WhatsApp ou e-mail);
- **necessidade** — o que quer materializar;
- **capacidade** — o que sabe fazer e pode oferecer.

Declarar necessidade **e** capacidade é o coração da proposta: materializar não é juntar só quem tem o mesmo problema, é conectar necessidade com capacidade e construir em coletivo a partir das diferenças (ganha-ganha: quem chega junto contribui para todos ganharem).

Expectativa declarada na página: **resposta em cerca de uma semana**, com verificação humana — a decisão de convite é humana, não automática.

**Sem fingir envio:** enquanto o formulário não estiver ligado a um banco de dados, a página declara isso explicitamente e monta o texto pronto para a pessoa copiar e mandar na conversa com @maia.culture. Nada é salvo em silêncio, nenhum "recebido!" é exibido sem recebimento real. Quando o banco for ligado (decisão pendente, seção 5), o envio passa a registrar de verdade, com finalidade, consentimento e LGPD declarados, dados mínimos e possibilidade de apagar.

## 4. Relação com o beta fechado e com o estudo da porta de entrada

- O beta continua **fechado e por convite**: a lista de espera organiza a fila e a validação humana, não abre cadastro.
- A página é a **praça de entrada**; o webapp é onde se coopera. Um endereço, duas portas — sem app nativo e sem depender de loja de aplicativo.
- Segue o estudo da porta de entrada (2026-12-16): status honesto → o que é/para quem → como funciona → prova verificável → um único convite → contato e governança; selo por capacidade (existe / experimento / ainda não existe); demonstrações rotuladas; acessibilidade WCAG 2.2 AA como piso (contraste medido sobre `#050814`, foco visível, alvos de toque ≥ 44 px, fonte ≥ 16 px, `prefers-reduced-motion`, estado nunca só por cor); performance com orçamento de peso e primeira tela sem esperar fonte, imagem ou script.
- Estado honesto a declarar: ainda estamos preparando o solo (preparar → plantar → manejar), já tem planta nascendo; o MÃE já entrou no processo e vai participar dele; TxAI é semente, sem motor próprio nem autonomia, identidade em repositório público; verificação humana de maia.culture@digitap.

## 5. Decisões pendentes (antes de qualquer publicação)

1. **Ligar o banco:** formulário HTML hospedado ligado ao banco que o Maia criar, com consentimento/LGPD — ou manter o canal provisório declarado (texto copiado para a conversa) até lá. Sem essa ligação, nada de fingir envio.
2. **Indexação:** abrir a página para buscadores (hoje a home é `noindex`) junto do lançamento do episódio 1, ou manter fechada até o beta abrir?
3. **Quando substituir a home:** a coming soon entra como página pública do digitap.com.br em que momento — antes, junto ou depois do episódio 1? E como convive com a home atual e com a camada de intenção em draft: substitui, antecede ou vira rota própria?
4. **Gramática visual:** confirmar a logo D 4.1 como marca da página pública, com troca de logo/favicon/OG num incremento só.
5. **Critério de convite:** ordem e critério de chamada da lista de espera (necessidade real, capacidade que falta, território), e quem responde em cerca de uma semana.

## 6. Limites desta proposta

- PR draft de registro: sem merge, sem deploy, sem alteração do site real, sem gasto.
- Nenhum dado pessoal neste documento; a lista de espera só coleta dados quando o canal real estiver ligado e declarado.
- Aprovação do desenho pelo Maia não é autorização de publicação: cada passo (merge, deploy, indexação, coleta) pede sim específico, item a item.
