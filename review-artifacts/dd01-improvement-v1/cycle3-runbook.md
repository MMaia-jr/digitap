# DD-01 Cycle 3/5 — runbook: orçamento local + lock/overlap + corrida adapter/config

Objetivo: provar que um orçamento local/contabilizado para antes de contribuir/Journal e que ticks concorrentes não duplicam; corrigir a corrida de config/state do adapter/cliente encontrada pelo teste.

Pré-condições:
- `tests/auth/coop-dd01-budget-lock.test.mjs`, `coop-dd01-tick.mjs`, `coop-daily-port-adapter.mjs`, `coop-daily-http-client.py`, stub/tick funcionando; sem hospedagem/Beta/prod/credencial/pago.
- Config/mandato/executor locais; ledger de orçamento com limit/used; budget source escreve `budget.json`; tick lê `budgetFile`.
- Job original `c35bff0c44a4` intacto; nenhum cronjob novo para este ciclo (tick direto; o scheduler é Cycle 2).

Execução:
1. Rodar `node --test tests/auth/coop-dd01-budget-lock.test.mjs`; esperar 1/1 PASS, orçamento 2/2 e terceiro BUDGET_EXHAUSTED, lock 1/1 sem duplicação.
2. O teste cria duas tarefas/limpar tasks; usa ledger/budget source; 2 ticks concorrentes; limpa temp dirs no `t.after`; não cria cronjobs/processos.
3. Se o perdedor concorrente retornar ERROR/CLAIM_UNCONFIRMED, registrar como gap de recusa limpa/incerteza; não esconder nem classificar lock/overlap limpo.
4. Commitar/push o teste/fixes/evidência/runbook; atualizar Fogueira/HANDOFF/STATUS/Engineering Close com o menor delta; ler remote.

Correções incluídas:
- Adapter: config por execução `config-<uuid>.json`, removido no fim; evita corrida de config.json compartilhado.
- Cliente Python: `save()` com temp pid+uuid e `os.replace`; evita `state.json.tmp` EEXIST; o estado/cookies compartilhados permanecem, mas a escrita não colide no temp.

Falhas/limites:
- Se o teste falhar, registrar a saída/fix/harness e publicar; não retry silencioso.
- O gap `CLAIM_UNCONFIRMED` no perdedor concorrente é real; próximo ciclo/registro deve tratar recusa limpa/incerteza. Não implementar motor novo.
- Sem hospedagem/Beta/prod/AI real/orçamento de produção; tokens/CPU null; R$0 incremental; sem subagentes/Astra/Codex.
