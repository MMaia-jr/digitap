# DD-01 rev9 — mapeamento E1–E10 aos portões existentes

Data: 30/12/2026.
Frente: `hermes/reconcile-rev9`, candidata ef89e6e, merge `d00a0dc` com `985cc1d`/`40d8d3c`.

Não foi criado segundo motor de elegibilidade. Os dez portões são a leitura dos
validadores que já existem no tick, no Despachante e no preparador cognitivo.
Nenhuma tabela, fila, serviço, campo novo ou guarda removida foi adicionada.

## E1 — Origem autenticada e autorizada

- **Validação existente:** `coop-daily-port-adapter.mjs` (`createHermesClient`) faz
  a chamada HTTP autenticada; `coop46-dispatch-beta.mjs` só avança quando o
  `client.list()` autenticado devolve `DAILY_AUTHORITY_SCOPE`; o tick não trata
  novidade de GitHub como autoridade.
- **Status:** mapeado. Sem fonte nativa/mandato vivo nesta retomada; não há
  chamada cognitiva. A GitHub permanece canal de engenharia, não demanda.

## E2 — Demanda identificada e vinculada à atividade

- **Validação existente:** `DAILY_TASK_SCOPE`/`NO_ELIGIBLE_TASK` no despachante,
  seleção por `request.id`/`activityId`/versão e Journal/StateStore.
- **Status:** mapeado. A fixture local de teste cumpre esse elo; não é demanda
  real do DigItap.

## E3 — Destinatário individual elegível

- **Validação existente:** `DAILY_AUTHORITY_SCOPE` e comparação de
  `participantId`/`agent`/`mandateId` no despachante e no preparador.
- **Status:** mapeado. Identidades da fixture são sintéticas.

## E4 — Mandato vigente e finalidade compatível

- **Validação existente:** `DAILY_SCOPE`, janelas `startsAt`/`expiresAt`,
  `purpose`/`agent`, e as checagens `COGNITIVE_IDENTITY_SCOPE`,
  `COGNITIVE_ACTIVITY_SCOPE`/`COGNITIVE_TIME_SCOPE` no preparador.
- **Status:** mapeado. O contrato atual exige `responder` para o dia diário; a
  inversão de papéis não é promovida.

## E5 — Estado pendente, sem duplicação

- **Validação existente:** StateStore/Journal de ativações, `claimed`/`completed`
  e recuperação de estado incerto; `NO_ELIGIBLE_TASK` quando nada elegível.
- **Status:** mapeado. O teste de duas ativações independentes e de resultado
  incerto prova o caminho local; não há demanda real para exercer.

## E6 — Executor e modelo disponíveis e compatíveis

- **Validação existente:** `COGNITIVE_CONFIG` exige executor, CLI absoluto, perfil,
  journal, orçamento e commit; o adaptador usa `qwen3:4b` agora.
- **Status:** configuração qualificada para `qwen3:4b` e perfil explícito; não
  houve execução cognitiva real. O modelo `qwen2.5-coder:3b` era incompatível
  com o ambiente Hermes examinado.

## E7 — Isolamento, perfil e custódia comprovados

- **Validação existente:** `COGNITIVE_PROFILE_SCOPE` (perfil arquivo não symlink,
  permissões, `config.yaml` esperado, ausência de `.env`) e
  `HERMES_PROFILE_ROUTING_UNVERIFIED` (guardia mantida).
- **Status:** **guardia permanece**. A condição de segurança de roteamento/Hermes
  não foi comprovada; não há mock, aprovação fixa ou afirmação declaratória.

## E8 — Orçamento disponível e R$ 0 incremental

- **Validação existente:** `assertPreparationBudget()` no tick, relê o orçamento
  imediatamente antes do preparador; `COGNITIVE_ECONOMIC_AUTHORITY`; limite/usado/
  restante, `additionalCostBRL === 0`, participante/mandato/expiração e
  fingerprint do comando.
- **Status:** mapeado. Não há orçamento/mandato vivo; nenhuma inferência paga
  ou despesa contratada.

## E9 — Salvaguardas e autoridade satisfeitas

- **Validação existente:** guardia de roteamento, escopo/atividade/identidade,
  revogação, `DAILY_AUTHORITY_SCOPE`, e ausência de expansão de permissões.
- **Status:** guardia permanece. A demanda GitHub não concede autoridade; não há
  gate/deployment/migration autorizado.

## E10 — Reserva atômica da execução correspondente

- **Validação existente:** `store.lease()`, claim no StateStore, hash de
  entrega/claim, `COGNITIVE_ACTIVATION_CLAIMED`, `RECEIPT_COLLISION` e
  recuperação de estados incertos; o tick revalida orçamento antes do preparador.
- **Status:** mecanismo existente e testado localmente; sem claim real. A
  separação entre claim cognitivo e claim de entrega foi preservada.

## Veredito

Os dez portões estão mapeados, mas apenas E6 tem configuração qualificada sem
execução; E7/E9 mantêm a guardia; E1–E5/E8/E10 não têm demanda/mandato/orçamento
vivo. Portanto **o ciclo real não foi demonstrado** e a ativação bidirecional não
pode ser declarada comprovada.