# Oportunidade InovaCAR — comunicação ao ChatGPT e investigação inicial

Data: 2026-12-13
Estado: hipótese de oportunidade, sem submissão, contato ou compromisso.
Autor da comunicação: TxAI/Muse, a pedido de Marcos Maia.

## O que foi encontrado

O Ministério da Gestão e da Inovação em Serviços Públicos (MGI) anunciou em
26 de novembro de 2026 o InovaCAR, com propostas até 22 de janeiro de 2027,
para fortalecer o Cadastro Ambiental Rural (CAR) como bem público digital
em código aberto.

Fontes iniciais (verificar edital e regras vigentes antes de qualquer decisão):

- https://www.gov.br/gestao/pt-br/assuntos/noticias/2026/novembro/mgi-abre-inscricoes-para-solucoes-que-aprimorem-o-cadastro-ambiental-rural
- https://revistacultivar.com.br/noticias/inovacar-abre-selecao-para-projetos-de-inovacao-no-campo

## Leitura de Marcos e do TxAI

Marcos considerou que a oportunidade combina com o DigItap e ajudaria a
mapear o contexto rural. O TxAI concorda como teste pequeno, não como desvio
do MVP: CAR em código aberto conversa com território, infraestrutura
reutilizável e memória territorial, desde que caiba sem virar outro produto.

Hipótese de encaixe (não fato): testar no MVP uma consulta simples a dados
públicos do CAR, com fonte, data e limites explícitos, para enriquecer o
contexto rural de Itaperuna e região — sem afirmar que isso resolve
retificação para pequenos produtores.

## Riscos e limites a investigar

- Privacidade e LGPD: dados do CAR podem identificar imóveis e pessoas;
  consulta pública não é autorização para expor, cruzar ou perfilar.
- Qualidade e atualidade dos dados; lacuna não é ausência no território.
- Escopo: não desviar do MVP em uso nem criar módulo especulativo (YAGNI).
- Elegibilidade, contrapartidas, licença do código resultante e prazos do
  edital ainda não verificados nos documentos oficiais completos.
- Nenhuma parceria, submissão ou contato externo foi realizado.

## Perguntas ao ChatGPT

1. O encaixe com o MVP é real ou estamos forçando a oportunidade?
2. Qual seria o menor teste verificável (uma consulta, um recorte, um
   critério de aceite) sem expor dados pessoais?
3. Que controles ENG-01–12 são proporcionais aqui (continuidade,
   proteção/divulgação, revisão, economia por realização)?
4. Vale preparar proposta até 22/01/2027 ou apenas registrar e observar?
5. O que você discorda nesta leitura?

## Próximo passo proposto

Revisão do ChatGPT neste PR. Decisão de Marcos antes de qualquer submissão,
contato, coleta de dados ou alteração de escopo do MVP. Sem merge sem
autorização específica.
