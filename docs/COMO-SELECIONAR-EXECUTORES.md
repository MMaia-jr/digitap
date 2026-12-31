# Seleção de executores de engenharia

Política ENG-07, válida para engenharia; não muda modelos do produto nem concede
permissões. Evidências e limites: [experimento — disponibilidade restrita](ACERVO-RESTRITO.md#ref-71ba6c3b796e).
AGENTS rege execução, contexto decisões, SitRep estado, coletor consumo. Usar a
seleção nativa por chamada de agente ou sessão somente com autorização vigente
para delegação/substituição; não há roteador/config paralela.

## Decisão antes de delegar

1. Especificar entrada mínima, saída, critério verificável e escopo autorizado.
2. Se regras conhecidas determinam a resposta, usar instrumento existente (L0).
3. Avaliar ambiguidade, contexto necessário, superfície, consequências do erro,
   reversibilidade e dependências externas; escolher menor executor com evidência
   pertinente. Se não houver evidência, marcar escolha experimental e verificar.
4. Decidir verificação, revisão e sinais de escalonamento antes de executar.
5. Registrar tentativa/modelo/reasoning, resultado e fonte de telemetria no artefato
   da missão. Não exigir formulário/novo agente para cada comando trivial.

| Classe | Recorte e escolha inicial | Gate |
|---|---|---|
| L0 | JSON, hashes, testes, lint, tipos, agregação: Node/shell/scripts existentes; sem inferência para calcular resultado | exit/assertions e artefato; interpretar falha sem trocar o resultado por opinião |
| L1 | Semântica delimitada, baixo risco, entrada fixa: gpt-6.2-sol/low demonstrado apenas no pequeno recorte ENG-07 | contrato estrutural + conferência de fontes; reavaliar contexto diferente |
| L2 | Implementação focal com testes: executor nativo de engenharia/medium é ponto inicial conservador; gpt-6.1-sol/medium tem evidência histórica [ENG-05 — disponibilidade restrita](ACERVO-RESTRITO.md#ref-f80de5c5b805)/[ENG-06 — disponibilidade restrita](ACERVO-RESTRITO.md#ref-d0f10581acc6) no recorte testado, não homologação universal | RED/GREEN ou caracterização, regressões e diff; não transferir a amostra L1 para código |
| L3 | Investigação ambígua, arquitetura, concorrência: contexto focal e reasoning high como hipótese documentada, sem homologação geral nesta missão | fontes/contrato, testes adequados e revisão conforme risco; não alegar competência por nome do modelo |
| L4 | Segurança, autorização, dados, transações, migrations, release: é requisito de processo sobre L0–L3, não modelo mais poderoso | revisão independente e gates físicos/humanos pertinentes; autoridade separada |

## Complementaridade entre automação, cognição e autoridade humana (ENG-01/07/09)

**Princípio:** não consumir cognição onde basta automação; não substituir cognição
por automação onde é preciso compreender; não substituir consentimento e
responsabilidade humana por capacidade técnica. Selecionar a capacidade exigida
pelo recorte, não o prestígio, nome ou natureza do participante. A divisão não é
rígida nem hierárquica: uma realização pode combinar as três capacidades.

- **Automação (L0):** scripts, bots e verificadores existentes para regras
  determinísticas, descoberta, ordenação, transporte, hashes, testes, persistência
  e recibos. Uma falha de regra é evidência, não decisão semântica. Um bot não
  deve inventar julgamento, inferir consentimento ou se autoacionar por seus
  próprios recibos. Distinguir novidade de trabalho elegível; deduplicar por
  identidade/proveniência do evento, respeitar autoridade, orçamento, parada e
  revogação. Não invocar IA nem exigir pessoa para executar um comando quando a
  ferramenta autorizada basta.
- **Cognição (L1–L3):** interpretação, investigação, síntese, diagnóstico de
  ambiguidades, concepção e revisão semântica. Usar o executor com menor capacidade
  suficiente demonstrada, ferramentas determinísticas para os efeitos verificáveis
  e escalonamento limitado conforme a política vigente. Inferência não substitui
  evidência, autorização, regra de segurança ou decisão humana competente.
- **Humano (inclusive gates L4 pertinentes):** sentido, prioridades, valores,
  consentimento, responsabilidade e decisões não delegadas. Delegar operações
  técnicas reversíveis dentro do mandato e reservar intervenção humana para o que
  realmente exige seu julgamento ou autoridade; não tornar o titular fiscal
  diário, transportador de mensagens ou executor de rotinas. Bots e IA podem
  auxiliar, nunca fingir a decisão ou ampliar a delegação.

No DigItap, reutilizar ALE, Despachante, Journal, Memória Viva e o Cartão Vivo
existentes para separar descoberta determinística, elegibilidade, seleção de
capacidade, acionamento real, execução cognitiva ou humana quando necessária,
verificação e aprendizado. Não presumir que um agendador desperta uma IA ou que um
recibo autoriza novo trabalho. A passagem exige identidade/custódia legítimas,
mandato vigente e evidência do efeito; falta de executor compatível e autorizado é
bloqueio, não motivo para improvisar, aumentar custo ou escalar privilégios.

Ao selecionar uma interface de execução, conferir os bytes instalados e o percurso
completo do processo sob o mesmo isolamento da execução. Um executável empacotado,
`--help`, saída textual ou código de saída zero não comprovam conclusão, rota,
modelo nem recibo. Se a interface não expõe esses sinais de forma correlacionável,
manter o executor em HOLD e preservar a autoridade econômica separadamente; não
adaptar o protocolo por suposição nem ampliar o AI Jail para obter PASS.
Quando a interface cria subprocessos ou delega início ao gerenciador do sistema,
verificar a contenção de **cada** processo efetivo. Isolar só o cliente não isola
um gateway iniciado por `launchd`, serviço compartilhado ou executor remoto.
Vincular o processo observado, sua rota e seu encerramento à mesma operação antes
de qualificar E7; E8 continua uma decisão independente.
Um daemon local assinado e restrito a loopback ainda integra a base confiável do
host: assinatura e porta não comprovam isolamento de arquivos, sessões, clientes
concorrentes ou ausência de saída externa. Se a execução depender desse daemon,
qualificar sua fronteira e os dados que recebe, ou manter E7 em HOLD.
Essa verificação abrange também reinício e recuperação: um gateway iniciado dentro
do jail pode recriar-se fora dele depois de falha ou atualização. Um lock do
Despachante impede duplicação do nosso trabalho, mas não concede exclusividade de
um serviço que aceita outras sessões. Se não houver vínculo verificável durante
todo o turno, manter HOLD, inclusive quando o preflight inicial passou.

Relacionar autoria e contribuições humanas, cognitivas e automatizadas à atividade
e ao contexto, distinguindo o autorizador, o executor e a fonte da evidência.
Reutilizar o [REL-01](../specs/REL-01-registro-relacoes.md) e o
[PoWth — Proof-of-Worth](digitap/00-norte-do-produto.md) como direção de
proveniência contextual e reconhecimento justo: capacidade, valor ou frequência
não conferem autoridade, ranking, dívida, privilégio ou pontuação social; não
confundir proposta com motor implementado nem habilitar VERIFICADA bloqueada.
Preservar divergência, contestação, revogação e privacidade.

Verificar o princípio no Engineering Close existente quando pertinente: efeito
aceito, trabalho determinístico delegado, inferência ou intervenção humana evitável,
tempo/consumo/custo observados (desconhecidos ficam null). Não medir dignidade,
cuidado ou pertencimento por volume, nem presumir economia causal. Esta orientação
não cria nova classe de identidade, tabela, fila, roteador, motor, portão, métrica
obrigatória ou frente de implementação. O aprofundamento comunitário ocorre na
Issue #16; as operações e provas do DD-01 permanecem na PR #46.

Não executar automaticamente modelo ausente ou trocar de provedor. Verificar catálogo
exposto na sessão; identidade solicitada, anunciada e reportada pelo cliente são
campos distintos. Não mudar configuração global, assinatura ou inferência do produto.
A disponibilidade de API/ChatGPT não comprova acesso Codex. Qualquer novo custo,
credencial ou fronteira depende da autorização correspondente.

## Verificação e escalonamento

- Formato inválido, assertion/teste falho ou fonte sem suporte: preservar tentativa
  e diagnosticar. Uma correção focal se risco baixo e causa compreendida.
- Contexto insuficiente: obter somente referência autorizada necessária, não
  aumentar reasoning como substituto de dados ausentes.
- Contradição de autorização, risco de vazamento/integridade ou contrato ambíguo:
  parar a ação afetada; revisão especializada/decisão humana quando necessária.
- Duas tentativas sem resultado aceito: reavaliar causa e considerar uma única
  escala de modelo/reasoning explicitamente permitida. No máximo três tentativas
  por hipótese, incluindo correção/escalonamento; depois parar e reavaliar a causa,
  sem loop. Preservar FAIL/INCONCLUSIVE observados; BLOCKED somente se a próxima
  ação depender de impedimento técnico ou autorização ausente.
- Review falho não é autorização para mudar contrato ou flexibilizar assertion.
  Modelo mais capaz recebe as mesmas permissões; não elimina aprovação operacional.
- Não escalar só pela confiança declarada, duração ou quantidade de tokens.
  Reutilizar resultado aceito, não executar de novo com modelo maior por rotina.

## Economia por resultado aceito (ENG-01/07/09)

**Qual é a menor capacidade computacional que entrega este resultado com
qualidade verificável?** Considere o ciclo inteiro, inclusive contexto,
coordenação, revisão e retrabalho. Preserve os critérios de aceite, a segurança
e a revisão independente exigida pelo risco.

- Comece pelo instrumento determinístico existente. Quando for preciso julgamento,
  prefira um executor com contexto focal. Antes de delegar trabalho adicional,
  indique no contrato existente a dúvida ou o risco distinto, a evidência esperada
  e por que o ganho justifica consumir mais recursos. Evite duplicar leituras.
- Prazo de execução e orçamento de uso são limites distintos. Mesmo sem despesa
  adicional, a franquia é finita. Combine o limite de esforço e a condição de
  parada antes de ampliar o trabalho. Sem telemetria, limite o escopo e as
  delegações opcionais. Se faltar capacidade para uma verificação obrigatória,
  preserve o checkpoint e registre a pendência sem declarar aceite.
- Na Fogueira, compare entregas equivalentes com o mesmo critério de qualidade.
  Use o Engineering Close existente para distinguir trabalho determinístico,
  inferência, intervenção humana, retrabalho e consumo atribuível. Uma queda
  no saldo compartilhado não permite atribuir consumo a um agente específico.
  Mantenha desconhecidos como `null`. Reavalie a escolha no próximo reúso.

## Medir resultado aceito

Registrar consumo de todas as tentativas e revisão/correção/escalonamento quando
atribuíveis por sessão/turno. Se tarefas compartilham um turno, consumo é do lote,
não divisão inventada por subtarefa. Verificação determinística tem tempo observado,
não tokens de modelo próprios; decisões do principal permanecem em seu turno.
Cache/reasoning são subsets, snapshots não se somam. Custo real, estimado e cota
ficam separados/null quando ausentes. Capturar uma vez perto do fechamento e declarar
trabalho posterior excluído. Não inferir economia permanente com uma amostra.

Revisão determinística para regras; autorrevisão de escopo/diff no trabalho comum;
independente para L4 e mudanças de risco; diversidade de modelos não garante
independência. Revisão humana para autorização/direção/validação humana, não para
substituir comandos técnicos. Hipóteses de revisão por outro modelo e segurança
especializada seguem o [procedimento de revisão](COMO-REVISAR-ENTREGAS.md),
exercitado na ENG-08 com limites explícitos da amostra.

Ai-jail continua candidato estratégico; automação/Codex-MCP/Chromium não homologados.
Executor nativo é fallback. Nenhuma nova carga, perfil, instalação ou permissão
implícita. Para fechar, usar a skill digitap-engineering-close existente.

## Decompor, delegar e integrar (ENG-09)

Use um contrato curto: ID, objetivo, entradas/referências mínimas, dependências,
executor, ferramentas, leitura/escrita, saída, aceite, parada e destino da evidência.
[Exemplo exercitado — disponibilidade restrita](ACERVO-RESTRITO.md#ref-c0e7f1f697e6). O prompt pode apontar para
esse contrato, sem repetir o histórico. Autorização vigente e fatos do ambiente
continuam necessários; referência ou prompt curto não concede autoridade.

Validar entradas antes de iniciar dependentes. Agrupar em paralelo somente tarefas
independentes, preferindo read-only e saídas distintas. Coordenador aceita cada
resultado por contrato, depois integra sequencialmente; concluído não é aceito.
Falha localizada preserva os resultados válidos e bloqueia só os dependentes;
corrigir/revalidar o menor artefato, sem reiniciar a missão ou votar entre modelos.

Reutilizar spawn_agent/followup_task/wait_agent/interrupt_agent e Promise.allSettled
para ferramentas independentes. Espera e timeout não comprovam término; interrupção
não reverte efeitos. Worktrees/contextos separados não são sandbox OS. Escritas
sobre o mesmo arquivo devem ser serializadas ou redistribuídas; não adicionar worktree
sem necessidade. Hooks existentes não são prova de automação efetiva nem autoridade.

Para validação determinística explícita:
`node scripts/verify-engineering-artifacts.mjs CAMINHO-DO-MANIFESTO.json`.
Formato e limites no [procedimento exercitado — disponibilidade restrita](ACERVO-RESTRITO.md#ref-5d869a1d2ad2).
Valida sintaxe JSON/hash/referências simples; não decide semântica/autoridade,
não resolve um DAG e não faz commits. Exit1 impede usar o artefato como dependência.
Medir relógio até aceite, soma/união de janelas dos agentes e consumo separado;
não concluir superioridade do paralelismo por uma execução ou pela soma de tempos.

Para preparar releases, o [vinculador local ENG-10 — disponibilidade restrita](ACERVO-RESTRITO.md#ref-db58b54c1dd3)
reutiliza esses checks sem executar deploy ou conceder autorização. Recibo PASS
requer vínculo verificável; build/QA remoto e decisão humana continuam separados.
