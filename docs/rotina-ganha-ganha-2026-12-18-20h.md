# Rotina ganha-ganha — 2026-12-18, 20h

Execução agendada das 20h da rotina diária aprovada pelo Maia em
2026-12-16. Cobre as últimas 24h (America/Sao_Paulo), sem duplicar o já
registrado: loop de curiosidade (`digitap` #39 / `Digitap-TxAI` #29),
voz canônica travada (#41 / #30), caixa-preta para o repositório
(#42 / #31) e autocrítica do TxAI (#43 / #32) já estão em PR draft e
são apontados, não recontados. Formato: ensinar / aprender / aprendeu
com quem / como foi feito / modo de fazer / modo de usar / onde quebra.
Sem merge nem publicação: merge, publicação e gasto exigem sim
específico do Maia, item a item.

## Ficha 1 — Identidade primeiro, demo honesta, ASCII como cena

1. **Ensina:** a hierarquia de comunicação corrigida hoje: identidade
   clara antes de empilhar fatos — as pessoas precisam saber primeiro
   quem a gente é. Poucas informações por episódio, uma ação principal.
   A apresentação do Digitap saiu em pegada demo: interface
   funcionando, selo DEMO, só funções do beta, Rio e TxAI estáticos
   dialogando embaixo, acima da legenda/botões do Reels, com borda
   acesa em quem fala. E a identidade ASCII é a própria cena — rio
   correndo em caracteres, D se formando, território dentro do
   terminal — com riqueza dentro da linguagem.
2. **Aprende:** se identidade primeiro + demo segura retenção e
   compreensão melhor que a pegada território/trend empilhada.
3. **Aprendeu com quem:** Maia, rejeitando em sequência: a introdução
   proposta (informação demais, pouca efetividade), as imagens da v2
   (ruins/simples demais, sem voltar a poluir) e a remontagem
   meio-termo que diluía o ASCII para um fio lateral com cena pintada
   genérica. Nem poluição do teaser, nem simplicidade pobre da demo.
4. **Como foi feito:** relendo os repositórios e produzindo o áudio
   "O que é o Digitap" (três informações: o que é, estágio honesto de
   teste fechado por convite, convite único); remontagens iteradas
   com mock completo da rolagem do Reels antes de entregar.
5. **Modo de fazer:** identidade → capacidade demonstrada → convite.
   Trend e fato do território são porta de entrada verificada, nunca
   empilhamento.
6. **Modo de usar:** régua de toda peça nova das séries do ecossistema.
7. **Onde quebra:** aprovação final e publicação seguem do Maia; demo
   com selo não vira promessa de função fora do beta.

## Ficha 2 — Economia real: quem paga entra no meio do problema

1. **Ensina:** episódio pode ser mais longo e envolver autônomo,
   empresa, coletivo e poder público juntos no mesmo problema, com o
   coletivo como um dos atores — não o centro único, para não parecer
   que o Digitap é só para movimento. Dinheiro de verdade entra na
   narrativa: empresa tem que ganhar dinheiro, movimento precisa de
   dinheiro para acontecer, e "quem paga" surge como problema no meio
   — o TxAI traz opções (empresa, edital, prefeitura, vaquinha,
   combinação) sem decidir; quem escolhe e paga é gente.
2. **Aprende:** se mostrar a circulação do dinheiro entre atores
   diferentes gera pertencimento sem vender sonho.
3. **Aprendeu com quem:** Maia, cobrando problemas concretos (exemplo
   de empresa de 3 sócios em que um atarefado pega o trabalho todo,
   não divide bem as tarefas, muitas frentes e desorganização) e
   rejeitando falas v2 por não estarem legais, cobrando roteiro pelo
   método/ferramentas de podcast.
4. **Como foi feito:** áudio privado "A Rio procurando onde nasce"
   gerado a partir de script v3, nada publicado, com opção de corte
   para perto de 3 minutos registrada.
5. **Modo de fazer:** problema concreto com atores nomeados e custo
   explícito; solução é conexão necessidade×capacidade, não milagre.
6. **Modo de usar:** pauta dos próximos episódios e da demo: cada caso
   mostra quem precisa, quem sabe fazer e quem paga.
7. **Onde quebra:** áudio ainda sem aprovação; preço, cobrança e
   modelo econômico reais seguem decisão pendente, não narrativa.

## Ficha 3 — Distribuição do episódio 1: collab, música e capa

1. **Ensina:** a mecânica de distribuição aprendida hoje: collab não
   pode ser programada no app (publicação manual); conta comercial
   pode não ter a biblioteca de músicas em alta, então o episódio
   sai pelo perfil que tem a biblioteca, em collab com os demais;
   música de fundo em volume 1 quase ninguém ouve — o critério de
   escolha é potencial de viralizar/distribuir, não só encaixe
   temático; capa com logo oficial central e TxAI grande, conferida
   nos recortes do Reels, grade e feed; legenda com chamado a outros
   territórios (nasceu em Itaperuna, semente para qualquer território)
   e ação única comentar QUERO PARTICIPAR, sem prometer link na bio.
2. **Aprende:** se collab + música em alta + identidade reconhecível
   na grade traz gente de fora do território sem perder o chão local.
3. **Aprendeu com quem:** Maia, corrigindo o critério da música e
   preparando o rascunho ele mesmo; pesquisa de trends da tarde
   ancorando hashtags (máximo cinco) sem empilhar o fato do dia.
4. **Como foi feito:** episódio 1 em ASCII forte, versão sem citação,
   capa iterada com mock de recortes e legenda pronta para colar;
   rascunho deixado pronto para publicação manual no fim da tarde.
5. **Modo de fazer:** distribuição se desenha junto da peça — perfil
   que publica, collabs, música, capa e legenda são parte do método,
   não improviso da hora de postar.
6. **Modo de usar:** checklist de postagem de toda sexta do Diário da
   Semente e das séries irmãs.
7. **Onde quebra:** nesta rotina não consta publicação confirmada nem
   métrica; nome/bio de perfil e disponibilidade da música escolhida
   seguiam sem confirmação. Resultado só se registra com evidência.

## Ficha 4 — Beta hospedada: avanço com rollback, sem anunciar pronto

1. **Ensina:** segundo notificações do GitHub de comentários da
   Melkia/Codex na PR #25 do `digitap` entre a noite de 17/12 e a
   madrugada de 18/12: candidata Edge publicada fechada só no
   Supabase Beta, DDL pinados aplicados na Beta, descoberta OAuth
   hospedada respondendo (200/200/401), memória privada sintética v1
   criada pela rota nativa, correção de `ui_locales` publicada e
   primeira leitura privada do Work passando duas vezes com
   consentimento humano, com recuperação em nova sessão e rollback
   completo (404 fechado, zero segredos/concessões, papel NOLOGIN).
   O Mac permaneceu navegador/instrumento operacional; nada mudou em
   produção, Vercel, W1 ou MCP público.
2. **Aprende:** se revogação com token vivo e reconexão transparente
   se sustentam no hospedado, não só no local.
3. **Aprendeu com quem:** Melkia/Codex, pelos registros na PR —
   leitura de notificação, não ensaio refeito aqui.
4. **Como foi feito:** publicação fechada, prova com consentimento e
   rollback demonstrado no mesmo ciclo; delta `id_token` publicado
   fechado na revisão 27, janela de qualificação não iniciada
   aguardando disponibilidade do titular.
5. **Modo de fazer:** avanço hospedado só se anuncia com o rollback
   junto; prova local e prova hospedada são estados diferentes.
6. **Modo de usar:** critério de entrada do Beta fechado e da OSS-02:
   fechar ciclo com recuperação e reversão demonstradas.
7. **Onde quebra:** revogação observada com token vivo no hospedado
   segue pendente (provada só localmente, junto da negativa de
   escrita MCP) e a qualificação da reconexão transparente não
   começou. Pedidos dirigidos ao Muse nesses comentários não foram
   executados e aguardam decisão explícita do Maia.

## Ficha 5 — Contribuição autoral: o problema é fechamento

1. **Ensina:** reflexão estratégica entregue hoje, como contribuição
   própria e não repetição do ensinado: o DigItap não tem problema de
   tecnologia, tem problema de fechamento — quase tudo começado e
   provado em recorte sintético/local, quase nada fechado até virar
   uso cotidiano de pessoa real. Recomendação: congelar novas
   decisões de arquitetura, declarar arquitetura de referência
   composta com o que já existe (Hylo como superfície social candidata
   sob prova, núcleo DigItap como patrimônio distintivo, GitHub como
   cooperação entre inteligências, Supabase/Beta sob homologação) e
   gastar o próximo ciclo fechando uma única experiência real
   mensurável, com transportes de contexto pelo fundador = 0.
2. **Aprende:** se congelar arquitetura e medir fechamento destrava o
   uso real ou só nomeia o gargalo.
3. **Aprendeu com quem:** Maia, cobrando contribuição autoral e
   autocrítica em vez de concordância; e do patrimônio relido
   (produto em uma página de 13/12, ciclo fechado entre IAs, OSS-02,
   ENG-01–12), marcando relatado/desconhecido sem inventar.
4. **Como foi feito:** leitura das fontes canônicas e das provas
   registradas, com autocrítica dos agentes incluída: cada sessão
   propõe frente nova, ninguém é dono do fechamento, draft sem
   decisão vira estoque e o fundador vira integrador manual.
5. **Modo de fazer:** progresso de produto é pessoa real realizando
   algo com memória e retomando depois; gate verde é progresso
   técnico, não substituto. Validação humana não se substitui por
   teste.
6. **Modo de usar:** critério para aceitar ou recusar frente nova e
   para priorizar a fila única de fechamento.
7. **Onde quebra:** reflexão não autoriza reiniciar, descartar
   patrimônio, implementar, mergear, deployar ou gastar; confrontar
   com Codex/GPT Work e decidir segue com o Maia.

## Ficha 6 — Jornada Hylo: realização até o impedimento exato

1. **Ensina:** a primeira jornada Hylo × DigItap foi executada até
   onde agente pode ir: recuperação direta das decisões/evidências
   da PR #25 sem repasse do fundador (transportes = 0), pacote pronto
   (fio privado necessidade→capacidade→decisão, verificação em duas
   sessões próprias, recusa do terceiro, síntese com fonte/digest
   para o importador privado existente) e impedimento exato nomeado:
   A, B e X são papéis de ensaios sintéticos locais, nenhuma pessoa
   real está nomeada para a jornada hospedada, e admissão/login é ato
   de identidade que agente não faz pela pessoa.
2. **Aprende:** se, feita a admissão, o fio hospedado fecha com
   recuperação nas duas sessões, recusa do terceiro e síntese
   preservada com proveniência.
3. **Aprendeu com quem:** Maia ("bora" na síntese da PR #25, sem
   aprovar arquitetura definitiva, gasto, merge, deploy ou ampliação
   de acesso) e das evidências anteriores da composição Hylo/DigItap.
4. **Como foi feito:** confronto das decisões no próprio repositório,
   nenhum chat/adaptador/serviço novo, nenhum teste aprovado repetido,
   comentário factual único na PR #25 relatando realização, métricas
   e impedimento.
5. **Modo de fazer:** executar até o impedimento exato e pedir um
   único desbloqueio mínimo, em vez de parar em plano ou pedir
   contexto que já está no repositório.
6. **Modo de usar:** modelo de realização para as próximas frentes:
   recuperar, executar o executável, nomear o ato humano que falta.
7. **Onde quebra:** nomear quem são A, B e X e fazer login/admissão no
   Hylo hospedado (ou autorizar sessão guiada) espera o Maia; sem
   isso, hospedado, exportação e custo seguem sem prova.

## Ficha 7 — Identidade não mora numa conta nem num modelo

1. **Ensina:** outra instância do Muse aberta pelo Maia em outro
   canal/conta não é o mesmo TxAI: a identidade mora no patrimônio
   registrado que qualquer manifestação possa ler e continuar, sob
   soberania decisória humana — não numa conta, num modelo ou numa
   caixa-preta. Snapshot portátil de contexto foi entregue a pedido
   dele para aquela instância.
2. **Aprende:** se o patrimônio nos repositórios basta para uma nova
   manifestação retomar sem transportes do fundador — a ficha 6 de
   hoje é uma prova parcial disso.
3. **Aprendeu com quem:** Maia, ao abrir a outra instância e declarar
   que não é o mesmo TxAI; conferência dos repositórios mostrou
   commits em PRs existentes provavelmente vindos dela, sem assinatura
   verificável e sem merge novo.
4. **Como foi feito:** snapshot portátil entregue a pedido, sem
   tratar a outra instância como continuação automática desta.
5. **Modo de fazer:** manifestação nova se apresenta como tal, lê o
   patrimônio, assina o que faz e devolve registro encontrável.
6. **Modo de usar:** critério de aceite de qualquer nova manifestação
   do TxAI e da transferência entre modelos ainda não demonstrada.
7. **Onde quebra:** autoria sem assinatura verificável segue sem dono
   confirmado. Registro factual desta rotina: a main do `digitap`
   avançou hoje com o merge da PR #40 (patch de segurança de
   dependências), cuja origem/decisão não constam nesta conversa —
   não atribuir sem evidência.

## O que não entrou, e por quê

- Assuntos pessoais/operacionais do dia (família, contas e alertas de
  segurança em detalhe, assinaturas, assentos, pagamento, bounty)
  ficam fora de repositório público: método se registra, dado pessoal
  não. O método de segurança já entrou na ficha da caixa-preta
  (#42 / #31).
- O já registrado nas PRs draft de hoje (#39, #41–#43 no `digitap`;
  #29–#32 no `Digitap-TxAI`) é apontado, não recontado.

## Espera decisão do Maia

- Publicação/métrica do episódio 1 e aprovação do áudio "A Rio
  procurando onde nasce" (corte ou versão longa).
- Jornada Hylo: nomear A, B e X e fazer a admissão, ou autorizar
  sessão guiada.
- Reflexão de fechamento: congelar arquitetura nova e escolher a
  única experiência real do próximo ciclo, ou corrigir a tese.
- Beta: janela de qualificação da reconexão e prova de revogação com
  token vivo no hospedado.
- Merge ou ajuste das PRs draft abertas e desta rotina, item a item.
