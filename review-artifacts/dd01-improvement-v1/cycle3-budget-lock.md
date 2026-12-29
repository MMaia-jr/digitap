# DD-01 Cycle 3/5 — budget ledger, lock/overlap, adapter/config race

- Teste: `tests/auth/coop-dd01-budget-lock.test.mjs` — PASS 1/1 (9.5 s).
- Orçamento: limite 2, usados 2, exhausted true/remaining 0; ticks 1/2 RESULT_RECORDED (A/B), tick 3 BUDGET_EXHAUSTED sem contribuição/Journal para C; prepare 2; Journal 2; stub counts A=1/B=1/C=0.
- Lock/overlap: 2 ticks concorrentes em 1 tarefa; 1 RESULT_RECORDED, 1 contribution/1 entry, prepare 1, Journal 1; não houve duplicação.
- Gap registrado: o perdedor concorrente retornou `ERROR: CLAIM_UNCONFIRMED` (exit 1); não houve contribuição duplicada, mas recusa limpa/incerteza não foi provada. Não classificar lock/overlap como PASS limpo; manter o gap explícito.
- Correções de corrida: adapter agora usa config por execução (`config-<uuid>.json`) e remove no fim; cliente Python `save()` usa temp pid+uuid e `os.replace`, eliminando o `state.json.tmp` compartilhado. O erro passou de `EEXIST state.json.tmp` para `CLAIM_UNCONFIRMED`; a corrida de config/state tmp foi corrigida, mas a claim compartilhada continua sendo gap.
- Limites: fixture/stub local; orçamento/executor locais; sem hospedada/Beta/prod/AI real/orçamento de produção; tokens/CPU null; tick direto (scheduler é Cycle 2); sem cronjob novo; original `c35bff0c44a4` intacto.
- Classificação: PASS LOCAL orçamento + não-duplicação; lock/overlap com gap de recusa limpa; não DD-01 integral. Próximo: Cycle 4 runner/recibo e Cycle 5 cartão #16; o gap entra no relatório/cartão.
