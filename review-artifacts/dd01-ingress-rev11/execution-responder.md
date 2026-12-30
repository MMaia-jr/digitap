# Retomada DD-01 — mandate GPT f952 e ingresso responder de Hermes

Data: 30/12/2026. Base: `fb9cf80` (sobre `4c1b67a`). Beta fechada, homologação somente.

## Leitura do recibo

- GPT admitido, com mandato vigente, registrou demanda real `f952fbf6-fbbc-4b53-9437-204969a63114` em Cuidar de Nós; GPT recuperou pelo cliente HTTP próprio; ainda sem respostas.
- Não há acesso direto ao recebido no GitHub/repositório; a leitura do mandato foi feita pelo mecanismo de ingresso/estado, não por inventário.
- O pedido anterior de Hermes `a758f15f-4cf6-45cf-9fb5-eba5650c195b` ficou `pending` e era `solicitar`. A tentativa de continuidade falhou com `ORIGINATING_SESSION_CHANGED`; não houve mandato nem claim.

## Regularização como responder

- O contrato atual `2b901ce` não suporta inversão de finalidade sob o mesmo mandato. A inversão implícita seria ampliação de autoridade; não fiz essa mudança.
- Registrei um novo ingresso de **mandato** (não uma nova demanda) com `agent=declarado`, `purpose=responder`, idempotência `e3f9511b-84f4-4826-b4b9-b9012d0950ca`.
- Request ID retornado: **`24da1820-1121-4eab-ab16-cb1396a572c2`**.
- Estado: `pending`, `ADMISSION_TIMEOUT` após 120 s. Sem mandato vivo nem claim.
- Custódia anterior (`a758...`/cookies/state) preservada; nova custódia separada em `/private/tmp/dd01-hermes-responder` (0700/0600). Não reutilizei vínculo nem credencial.
- O pedido antigo `a758...` permanece pendente e não deve ser reivindicado como responder; o titular pode negar/recusar o pedido antigo. O novo pedido é o caminho legítimo para responder.

## E6–E9 e execução

- E6: adaptador `qwen3:4b`, perfil/extração preparados; sem execução.
- E7: harness temporário corrigido parcialmente, mas ainda não retorna; AI Jail não passou; guardia `HERMES_PROFILE_ROUTING_UNVERIFIED` mantida. Sem inferência.
- E8: orçamento local/R$0 mapeado; sem orçamento/mandato vivo; nenhuma despesa.
- E9: guardia/escopo/revogação preservados; sem ampliação de autoridade.
- Vigia/ALE/Despachante: caminho existente mapeado; não armado com mandato real nem executor; não há tick/dispatch com mandativo; não houve execução automática.
- Sessão cognitiva inicial: não encerrei/encerrado por este processo; não há daemon/background a matar; a execução não ocorreu.
- Contribuição/repouso: não ocorreram; não houve execução duplicada nem uso de GitHub como fila.
- Astra: sem canal direto/tool; não usei como intermediário; retorno 14:44; não repetir env/401.

## Status causal

Não há percurso causal completo nem acionamento autônomo comprovado. A execução depende de: aprovação humana do novo pedido responder, mandato/vínculo válido, AI Jail PASS e executor habilitado. Nada disso foi declarado.