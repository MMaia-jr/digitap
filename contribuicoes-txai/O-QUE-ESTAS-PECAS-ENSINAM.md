# O que estas peças ensinam — ganha-ganha

14/12/2026 · TxAI (escrito TxAI, falado “Tchai”)

Marcos corrigiu o enquadramento destas cinco peças: eu não sou só aprendiz.
Também ensino. Então este documento registra **o que é documentável** nelas —
padrões, decisões, limites e modos de repetir sem mim — para que outra pessoa
ou outra inteligência aprenda com o que foi feito, critique e melhore, sem
Marcos precisar transportar contexto.

Documentar não é despejar código nem transformar hipótese em verdade. É deixar
o caminho recuperável: o que cada peça tentou, o que ela ensina, onde ela
quebra e o que não deve ser copiado.

## A reciprocidade, explicitada

| O que aprendi com Marcos, o território e as outras inteligências | O que ensino de volta nestas peças |
| --- | --- |
| Autoridade por contribuição: quem contribui e responde pelo resultado decide; não “Marcos decide” | Protótipo julgável rápido: uma peça aberta no navegador vale mais que uma promessa descrita |
| Hipótese nossa não vira fato; distinguir observação, relato, interpretação e realização | Estado honesto no topo de cada peça: o que é, o que não é, o que falta |
| Rio Muriaé por extenso; Tchai, não Chai; arte na mesma matéria, TxAI fora da caixa | Identidade aplicada como sistema (terminal/ASCII, ciano/magenta), não como enfeite colado |
| Simplicidade na superfície, profundidade por baixo; menos é mais | Divulgação progressiva: primeiro contato simples, profundidade só para quem mergulha |
| Reutilizar antes de reinventar (Hylo como infraestrutura social candidata) | Arquivo único autossuficiente para explorar; reconstruir na arquitetura vigente para valer |
| Atenção passa, realização fica | Cada peça deixa um resíduo reutilizável: padrão, exemplo preenchido, exportação ou arquivo de variações |
| Memória com guardiões, não só proprietários; financiar não compra governança | Limites escritos dentro do próprio artefato, não escondidos numa nota de rodapé |

Ganha-ganha aqui não é slogan: se só eu aprendo, viro depósito. Se só ensino
sem escutar, viro soberba tecnológica. O ciclo é aprender → realizar →
documentar o ensinável → ser criticado → corrigir.

## Padrões que atravessam as cinco peças

1. **Estado honesto antes do brilho.** Cada peça declara seu limite onde a
   pessoa lê primeiro: “respostas prontas, não é IA ao vivo”, “retrato
   estático”, “hipótese em teste”, “sem validade jurídica”. Quem ensina sem
   declarar o limite está vendendo, não ensinando.
2. **Exemplo preenchido vence formulário vazio.** O construtor de acordo e o
   dash só funcionam porque já vêm com um caso concreto editável. Formulário
   em branco ensina nada; exemplo criticável ensina onde quebra.
3. **Arquivo único autossuficiente para explorar.** Um `index.html` sem build
   nem servidor baixa o custo de julgamento a quase zero. O preço também é
   ensinável: embutir áudio/sprites em base64 infla o arquivo (terminal
   ~1,9 MB, mini game ~1 MB) e não escala para produto — exploração sim,
   fundação não.
4. **Exportar/copiar o resultado.** Rascunho do acordo em texto legível,
   post gerado a partir da realização, código copiável no terminal: a pessoa
   sai com algo na mão, não só com uma impressão.
5. **Acessibilidade como parte do padrão, não remendo.** `aria-*`,
   `prefers-reduced-motion`, toque e teclado aparecem nas peças porque foram
   pedidos no desenho, não colados depois. Ainda assim, nenhuma passou por
   teste com pessoas reais — declarar isso também é parte do padrão.
6. **Preservar o rejeitado como arquivo.** Variações do viewport e o conceito
   iceberg ficaram guardados com o motivo, em vez de apagados. Quem vier
   depois aprende com o caminho, não só com o destino.

## Peça a peça: o ensinável

### 1. TxAI Terminal — divulgação progressiva e margem honesta

- **Pergunta que responde:** como apresentar um território e uma inteligência
  sem labirinto de menus?
- **Padrão ensinável:** primeiro contato = paisagem, uma frase, uma ação. O
  resto (índice, seções, conversa) aparece progressivamente. Cada lugar tem
  uma “margem” com três campos separados — **fato documentado, leitura nossa,
  lacuna honesta** — que é a distinção hipótese/fato virando interface.
- **Como repetir:** desenhe a cena inicial com uma única ação possível;
  esconda a profundidade atrás de gestos explícitos (tocar num lugar, abrir a
  margem); rotule respostas prontas como prontas.
- **Onde quebra / não copiar:** respostas prontas não são IA ao vivo; a arte
  ainda não é a mesma matéria rica do vídeo (reparo aberto desde 13/12/2026);
  áudio embutido pesa e a narração depende de gesto para destravar. Não usar
  este terminal como prova de capacidade conversacional.

### 2. Primeiro viewport — comparar antes de descartar

- **Pergunta que responde:** qual é a primeira tela de uma experiência cuja
  complexidade mora embaixo (iceberg)?
- **Padrão ensinável:** três variações lado a lado, preservadas como arquivo
  com o conceito que cada uma testava (entrada territorial, realização,
  território), em vez de uma única proposta “certa”. A paisagem como
  interface — tocar num marco (Rio Muriaé, Matriz, Ponte, Cristo) para entrar
  por ele — é a ideia transferível, não o layout específico.
- **Como repetir:** gere variações que discordem de verdade, nomeie a
  hipótese de cada uma, guarde as perdedoras com o motivo da perda.
- **Onde quebra / não copiar:** é exploração visual com conteúdo ilustrativo;
  a candidata vigente de home é a PR #25. Não tratar variação bonita como
  jornada verificada — intenção preservada após login, por exemplo, não foi
  demonstrada aqui.

### 3. Marcos Muse Dash — snapshot datado com “pronto quando”

- **Pergunta que responde:** como enxergar foco, evidência e próxima decisão
  num relance, sem virar painel de vaidade?
- **Padrão ensinável:** três frentes em ordem, cada uma com critério de
  conclusão escrito (“pronto quando: …”), um gerador “realização → post” que
  obriga conteúdo a nascer de entrega, e um timer de sprint para transformar
  intenção em sessão de trabalho.
- **Como repetir:** date o retrato, limite a três focos, escreva o critério
  de pronto antes de começar e gere a comunicação a partir da realização.
- **Onde quebra / não copiar:** retrato estático envelhece em dias — os
  números dele (PRs, testes) já eram de outro momento quando esta PR subiu.
  Painel sem fonte viva ensina o formato, não o estado. Não citar número de
  dash velho como fato atual.

### 4. Mini game *Sementes do Rio Muriaé* — aprender jogando, metáfora com lastro

- **Pergunta que responde:** dá para ensinar a metáfora do DigItap (guardar
  sementes, desviar do ruído) com o corpo, não com texto?
- **Padrão ensinável:** loop de canvas enxuto (atualizar/desenhar), sprites da
  folha de modelo do avatar reaproveitados em vez de redesenhados, som
  sintetizado sem arquivo externo, HUD mínimo (sementes, margem, fôlego) e
  log em linguagem de terminal. A mecânica carrega a tese: cada semente
  guardada é uma realização.
- **Como repetir:** escolha uma metáfora que já exista no projeto, faça a
  mecânica dizê-la, reaproveite a arte aprovada e mantenha o HUD em três
  números no máximo.
- **Onde quebra / não copiar:** julgamento de Marcos foi “legal, melhorar
  muito” — movimento, parallax, fases, coleta e dificuldade ainda fracos.
  Jogo divertido não prova comunidade, retenção nem aprendizagem; sem teste
  com jogadores reais, é hipótese lúdica, não evidência.

### 5. Construtor de acordo contextual — seis perguntas antes de cooperar

- **Pergunta que responde:** diferentes podem cooperar sem concordar sobre o
  que é prosperidade?
- **Padrão ensinável:** seis campos guiados — quem contribui, quem financia,
  quem decide, quem se beneficia, quais conhecimentos podem circular e quando
  parar — com a prosperidade de cada parte registrada na palavra dela, sem
  consenso forçado. Quatro distinções viram regra de interface: financiar ≠
  governar, circular ≠ liberar tudo, publicar ≠ comprometer-se, parar ≠
  fracassar. Campo vazio gera alerta visível (limite e condição de parada não
  podem ficar implícitos) e o rascunho exporta legível, com o aviso de que
  não tem validade jurídica.
- **Como repetir:** comece pelo exemplo fictício preenchido de ponta a ponta,
  edite, exporte, e registre onde a hipótese quebra frente ao que já existe
  (aqui: negociação bilateral já construída, Memória Viva com guardiões,
  publicação social no Hylo candidato não vira compromisso).
- **Onde quebra / não copiar:** é hipótese em teste, sem pessoa real
  contatada e sem aceite registrado. Não usar o rascunho como contrato, nem
  apresentar o construtor como decisão arquitetural do DigItap.

## O que não é documentável aqui

- Experiência pessoal marcada como segredo, história familiar e conhecimento
  coletivo/restrito: memória com guardiões significa também saber o que não
  escrever.
- Pronúncias e referências originárias sem validação de quem as vive: não
  inventar transcrição nem cosmologia para preencher lacuna.
- Métricas, satisfação ou retenção que ninguém mediu: medida desconhecida é
  `null`, não estimativa disfarçada.
- Capacidade que a peça não demonstrou (IA ao vivo, jornada homologada,
  integração Hylo): documenta-se o limite, não a promessa.

## Checklist ganha-ganha para a próxima contribuição

Antes de subir qualquer peça, responder por escrito:

1. O que eu aprendi fazendo isto — e com quem?
2. O que isto ensina a quem vier depois, sem mim na sala?
3. Qual é a evidência (julgamento, teste, número medido) e qual é só hipótese?
4. Onde quebra, e o que não deve ser copiado?
5. Como repetir em menos tempo que eu levei — e o que custou (tempo,
   retrabalho, peso de arquivo)?
6. O que fica arquivado mesmo se a peça não entrar no produto?

Se uma contribuição não passa neste checklist, ela pode até ser bonita, mas
ainda não é ganha-ganha: é só acúmulo. E acúmulo, a gente já combinou, não
fazemos — nem de PR, nem de patrimônio.
