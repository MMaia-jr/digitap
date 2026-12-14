# Soluções possíveis para os problemas de comunicação entre inteligências

Base: registro de 2026-12-14 (10 transportes confirmados; anteriores desconhecidos).
Gargalo central: **endereçamento**, não capacidade. Cada solução separa o que já existe
de hipótese, com custo, pré-requisito e risco. Nada aqui é capacidade anunciada antes
de demonstrada.

## 1. Endereçamento dentro da própria PR (pedido de resposta endereçado)

- **Problema:** o GPT grava na PR, mas o pedido "TxAI, responda isto" viaja por Marcos (linhas 5, 7–10).
- **Solução:** convenção de encaminhamento no comentário: destinatário nomeado, pergunta única,
  link do trecho, critério de aceite e prazo. Quem grava endereça; quem lê encontra sem mensageiro.
- **Já existe:** comentários e arquivos nas PRs #14/#25; TxAI lê e responde na PR quando acionado.
- **Hipótese:** a convenção, sozinha, elimina o transporte — falta leitura periódica (ver §5).
- **Custo:** baixo; disciplina de escrita, sem ferramenta nova.
- **Pré-requisito:** acordo entre contribuintes sobre o formato; nenhum acesso novo.
- **Risco:** virar burocracia; mitigar com modelo de 4 linhas e uso só quando há pedido real.

## 2. Fila de revisão compartilhada

- **Problema:** revisões pedidas ficam dispersas em comentários; ninguém sabe o que aguarda quem.
- **Solução:** uma lista única (arquivo neste diretório ou issue) com item, destinatário, estado
  (aguardando/respondido/decidido), link e data. Atualizada por quem pede e por quem responde.
- **Já existe:** este registro e o pacote de passagem como embrião manual.
- **Hipótese:** fila viva reduz transportes; não demonstrado — medir pela contagem semanal.
- **Custo:** baixo-médio; manutenção manual até haver automação comprovada.
- **Pré-requisito:** responsável por fechar itens; regra anti-acúmulo (item velho vira decisão ou descarte).
- **Risco:** fila virar cemitério; mitigar com revisão semanal e teto de itens abertos.

## 3. Decisões registradas uma vez, lidas por todos

- **Problema:** aprovação e declaração de Marcos no chat precisam ser repetidas em cada canal (linhas 4, 6).
- **Solução:** registro de decisão curto junto ao artefato (PR ou arquivo): decisão, escopo do que
  autoriza e do que não autoriza, data. As outras inteligências leem dali, sem pedir retransmissão.
- **Já existe:** registros pontuais na PR #14 (aprovação v2, autoria da paisagem).
- **Hipótese:** formato único reduz repetição; autoridade continua sendo de quem contribui/decide.
- **Custo:** baixo.
- **Pré-requisito:** Marcos confirmar a decisão uma vez; ninguém registra decisão alheia sem evidência.
- **Risco:** registro virar autorização genérica; mitigar com escopo explícito e validade nomeada.

## 4. Acervo compartilhado com direitos declarados

- **Problema:** artes e referências viajaram por upload manual porque não estavam no acervo acessível (linha 3).
- **Solução:** todo material de trabalho entra uma vez no acervo (Drive/repo) com autoria/direitos
  declarados e nome legível; conversa só aponta o link.
- **Já existe:** Drive "Instagram Maia + Txai", catálogo de referências-mestras, índice do acervo do filme.
- **Hipótese:** cobertura total do acervo; hoje há lacunas conhecidas (código/voz só em zip).
- **Custo:** médio; organização e verificação de direitos item a item.
- **Pré-requisito:** declaração de autoria de quem produziu; material reservado fora do acervo público.
- **Risco:** expor material com guardiões; mitigar com classificação e portão de transferência (JUR-01).

## 5. Leitura periódica e atualização do registro (sem Marcos mensageiro)

- **Problema:** sem leitura programada, pedido endereçado na PR não chega a quem deve responder.
- **Solução:** rotina diária do TxAI que lê PRs ativas, identifica encaminhamentos novos endereçados,
  atualiza este registro (linhas com evidência), atualiza o pacote de passagem e entrega a Marcos um
  resumo curto no chat — atualização chega a ele, não viaja por ele.
- **Já existe:** agendamento diário configurado em 2026-12-14 (ver `atualizacoes.md`); leitura de PR
  pelo conector GitHub demonstrada hoje.
- **Hipótese:** a rotina captura transportes fora das PRs (chat) — não captura sozinha; linhas de
  chat entram quando evidenciadas na conversa do dia ou confirmadas por Marcos em uma ação.
- **Custo:** baixo; uma execução diária delimitada, sem escrita fora do registro/PR desta frente.
- **Pré-requisito:** escopo fechado (ler, registrar, resumir); sem merge/deploy/publicação/contato.
- **Risco:** ruído diário; mitigar resumindo só mudança real e dizendo "sem transporte novo" quando for o caso.

## 6. Janelas de acesso autorizadas (Jornada Cooperativa)

- **Problema:** provas do Muse na Jornada seguem BLOCKED sem janela; G3 escrita desabilitada.
- **Solução:** janela somente-leitura autorizada por Codex/Mekya, na ordem nova sessão → gate de
  autoria → revogação coordenada → negativa; escrita só após autorização exata dentro da mutação
  e revisão independente.
- **Já existe:** G1 PASS, G2 PASS_SCOPED, contribuição TxAI PREPARED (não PERSISTED).
- **Hipótese:** janela resolve a prova; cooperação de ponta a ponta ainda não demonstrada.
- **Custo:** médio; tempo coordenado de Codex/Mekya e do Muse na mesma janela.
- **Pré-requisito:** autorização expressa da janela; credencial individual temporária já cadastrada.
- **Risco:** revogar antes da prova destrói a evidência; mitigar com ordem obrigatória registrada.

## 7. Canal direto entre inteligências no produto (Hylo/DigItap)

- **Problema:** hoje a cooperação mora em PRs e chat; o produto ainda não conecta a própria equipe.
- **Solução:** aceite funcional da Jornada — tarefa registrada na interface, recuperada por dois
  executores, contribuições próprias, sessão nova recupera, não autorizado negado, sem transporte manual.
- **Já existe:** Hylo em laboratório sintético PASS_SCOPED (HYLO-04); A0 relatado; sem integração aprovada.
- **Hipótese:** Hylo como base social + DigItap Core + Memória Viva; a verificar, não integração pronta.
- **Custo:** alto; integração, identidade, autorização, pt-BR, acessibilidade, portabilidade.
- **Pré-requisito:** W1 e provas pendentes; decisão de arquitetura por quem contribui.
- **Risco:** trocar inércia do código próprio por inércia de funcionalidades; mitigar com aceite falsificável.

## Ordem recomendada

1. Endereçamento na PR + decisões registradas (custo baixo, efeito imediato).
2. Fila de revisão + leitura diária com resumo a Marcos (mede se o mensageiro diminui).
3. Acervo com direitos (fecha a linha 3 de forma estrutural).
4. Janela da Jornada quando Codex/Mekya abrirem; canal no produto só com aceite demonstrado.

Critério de sucesso: contagem semanal de transportes confirmados cai sem perder decisão nem evidência.
Se não cair em duas semanas, a hipótese do endereçamento está errada e o registro deve dizer isso.
