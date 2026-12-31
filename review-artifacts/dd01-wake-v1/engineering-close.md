# DD-01 wake integration — Engineering Close (29/12/2026)

## 1. Base, commits and final tree

- Base qualified: `aa5c6f7e66c60fbc174f1f676f1a8dcd356bd1af` (candidate `candidate/astra-dd01-integration-20261228`), preserved without modification.
- Branch: `hermes/dd01-integrated-wake`, isolated worktree `/Users/alexandrechagasleaocryptoboy/.hermes/cache/scratch/dd01-integrated`, derived from the base.
- New commits: (1) functional tick/connector; (2) engineering close/manifest/Fogueira/ENG-01 proposal/HANDOFF-STATUS delta; (3) publication/remote verification record. Final SHA, remote SHA and receipt IDs are recorded in `artifact-verification.json` after the remote readback; they are not guessed here.
- The Astra candidate branch/worktree and the legitimate changes of Astra/GPT/Sol/Muse were not overwritten. The new code/docs are Hermes authorship on the new branch.

## 2. Object and separation

The objective was to connect the existing deterministic watcher wake to the already-qualified daily execution mechanism — ALE authorization, Despachante authorized list, universal HTTP client, Journal terminal/provenance — while preserving the separation:

wake → discovery → authority → execution → confirmation → Journal → rest.

A GitHub novelty may wake a verification; it must never be, by itself, authorization to execute work. The tick never reads GitHub novelty as an authorization input. It uses only the existing daily client/list/dispatch/Journal and an explicit mandate/config.

No second ALE, Despachante, Journal, HTTP client or parallel infrastructure was created. No REL-01/PoWth engine, no REC-01 confusion, no Beta/prod/deploy/merge/migration, no Astra/Codex activation, no paid inference/fallback, no hosted autonomy claim.

## 3. Implemented (this delta)

- `operations/private-community/coop-dd01-tick.mjs` — one deterministic tick. It creates the existing Hermes client, wraps `client.list()` with an optional revoke guard, calls the existing `dispatchDailyBeta(dir, { client, prepare, now })`, writes an atomic local result and an append-only local tick log, and enforces a local budget pre-check before the client/dispatch. It never posts GitHub, never calls a model by default, and never treats novelty as authorization.
- `tests/auth/coop-dd01-wake-integration.test.mjs` — one integrated test using the real Hermes CLI client, the existing HTTP stub, the existing adapter/dispatcher/Journal, and a short local tick loop with automatic stop. It covers no-work silence, legitimate execution and no duplicate, interruption/uncertain confirmation and resume without duplicate, GitHub novelty without operational authority, mandate revocation, window expiry and exhausted budget.
- `tests/auth/coop-daily-port-stub.mjs` — additive test-fixture endpoint `/__admin/tasks` with `{"clear": true}`. The default tasks and all existing behavior are preserved.
- `operations/private-community/dd01_watcher.py` — copy of the existing watcher with a `--tick` mode and a default tick config; when no tick config exists, the original GitHub coordination behavior is unchanged. The existing cronjob `c35bff0c44a4` was not duplicated, not renewed, and its 24h/10m/repeat configuration was not changed. The local operational watcher was patched the same way; the production tick config/mandate remains the authorized next input.
- `review-artifacts/dd01-wake-v1/` — this close, manifest, Fogueira record, ENG-01 proposal and publication verification.

## 4. ENG-01 reuse verification (applied before building)

| Resource | Source | Last valid proof | Limit | Action | Preservation |
|---|---|---|---|---|---|
| Hermes HTTP client/port adapter | `aa5c6f7`, commits `9811375`/`02d7940` | real CLI invalid-provenance fail-closed 1/1 PASS; port integration 2/2 PASS | local fixtures, not hosted; production executor/mandate not provided | ADAPTAR/CONECTAR | client/cookie/workdir private; no credentials published |
| `coop46-dispatch-beta.mjs` daily dispatcher | `aa5c6f7` | 9/9 dispatch scenarios PASS in the candidate composition | historical/local; not re-run | REUTILIZAR | untouched by this delta |
| Journal/StateStore | `aa5c6f7` | 9/9, 2/2, 1/1 and watcher ledger proofs | local fixtures; not hosted | REUTILIZAR | Journal created 0700; no new Journal |
| `dd01_watcher.py` | local watcher | own-receipt/selftest and loop guard PASS | no tick before this delta | ADAPTAR (`--tick`/default only) | GitHub classification, 24h window, lock/backoff preserved |
| HTTP stub/test fixture | `aa5c6f7` | adapter contract/2/2 integration PASS | fixture, not hosted Beta | ADAPTAR (additive clear endpoint) | default tasks/behavior preserved |
| tick + integration test | this branch | new 1/1 PASS (see §6) | local fixture; no real mandate/hosted executor | CONECTAR | no new engine; additive |

No CONSTRUIR was justified: the existing client/port/dispatcher/Journal/watcher were sufficient once connected. No second engine was built.

## 5. Diff minimum

- Code: tick script, integration test, additive stub clear endpoint, watcher copy/local `--tick`/default patch.
- Docs/artifact: this close, manifest, Fogueira, ENG-01 proposal, HANDOFF/STATUS delta.
- Not changed: `coop46-dispatch-beta.mjs`, the ALE client/Journal production code, the Astra candidate branch/worktree, Beta/prod/deploy/merge/migration, cronjob `c35bff0c44a4` schedule/repeat/expires_at.

## 6. Commands actually executed and real outputs

- `node --test tests/auth/coop-dd01-wake-integration.test.mjs` → exit 0, 1/1 PASS, runner duration 27,131 ms; test wall 26,745 ms.
- Observed test summary:
  - 13 tick lines: `NO_ELIGIBLE_TASK` 7, `RESULT_RECORDED` 2, `AWAITING_CONTRIBUTION_RECEIPT` 1, `AUTHORITY_DENIED` 1, `WINDOW_CLOSED` 1, `BUDGET_EXHAUSTED` 1.
  - Stub counts: admissions 1, claims 1, contribute first 1 / second 1, confirm 5, recover 3; entries 2.
  - `model_calls: 0`, `human_interventions_during_ticks: 0`, `rework: 0`, `tokens_billing: null`, `cpu_memory: null`.
- The one claim/admission is the mandate/list access used to discover the empty eligible set; it is not a contribution, prepare or inference. The no-work tick stdout is empty; the operational result is the local tick log/status.
- The two legitimate tasks produced two Journal entries and two contributions; the completed first was not re-executed; the uncertain second was `AWAITING_CONTRIBUTION_RECEIPT` (with `writeUncertain`/`observedEntryId`) and resumed to `RESULT_RECORDED` with contribution count still 1.
- Revoked mandate with a task: `AUTHORITY_DENIED`, no third contribution, Journal `authorityDenied: true`.
- Expired window: `WINDOW_CLOSED`, no contribution. Exhausted budget: `BUDGET_EXHAUSTED` before the client/dispatch/Journal was created.
- `python3 -m py_compile operations/private-community/dd01_watcher.py` → OK.
- `python3 operations/private-community/dd01_watcher.py --selftest` → `SELFTEST PASS` (regression of the patched watcher; fake source/action, temp dirs, no real GitHub writes).
- The test cleans its temp root and stops/kills its stub/loop in `t.after`; no test process is left running.
- Commit/push/remote readback and the PR #46/Issue #16 receipt IDs are recorded in `artifact-verification.json` after publication; they are not claimed here by intent.

## 7. Previous evidence reused, not re-run

Astra receipt `#8171476212` and contraprova `02d79400e10da9cee90c279341bf9c5e7a195e03`; Astra learning `#8171479505`; Hermes receipts `#8171413501`/`#8171413954`; the candidate 9/9 dispatch, 2/2 port integration, 1/1 real CLI provenance, watcher selftest/loop guard and the composition review artifacts. The new tick test is the only new execution for this delta; approved proofs were not repeated by routine.

## 8. Implemented / demonstrated / not demonstrated / blocked

- Implemented: tick connector, integrated test, additive stub fixture, watcher `--tick`/default, close/manifest/Fogueira/ENG-01 proposal/HANDOFF-STATUS delta.
- Demonstrated locally: 1/1 PASS; 13 tick lines with the status counts above; 2 contributions/2 entries; no duplicate; uncertain awaiting/resume; no-work/novelty/revoked/expiry/budget stops; real Hermes CLI + stub + existing dispatcher/Journal; 0 model calls; 0 human interventions during ticks; 26,745 ms wall; R$0 incremental observed; tokens/billing/CPU/memory not measured (null).
- Not demonstrated: production cronjob with a real tick config/mandate/executor/budget source; hosted/Beta/prod; a live external task/contribution; a live GitHub novelty (the test uses a local novelty file; the tick has no GitHub dependency); hosted autonomy; Astra/GPT/Sol real contributions; the final PR #46 publication trigger (verified/recorded after publication).
- Blocked/not authorized: production config/mandate/credentials; hosted operation; Astra/Codex inference; Beta/prod/deploy/merge/migration; paid/fallback inference; a real budget source if it is not the authoritative existing one; any PR #46 comment that would contact Astra/paid automation (trigger check before posting).

## 9. Limitations, residual risks and reversal

- The demo is local: stub/fixture tasks, local client, deterministic prepare text/commit; it is not a hosted mandate, external task or proof of hosted autonomy.
- The production tick config, mandate, executor and authoritative budget source are not provided. The tick supports a command/text prepare and a budget file; the real budget/executor integration remains a residual.
- The budget guard in the test is a static exhausted fixture; it proves the stop, not the production budget accounting.
- The novelty is a local file; the watcher's GitHub classifier/coordination remains separate. The tick has no GitHub dependency by construction.
- Reversal: the new branch/worktree can be removed/reset; the stub clear endpoint and watcher patch are additive and can be reverted from the base; the pushed branch can be force-updated/removed; the PR #46 comment can be edited/deleted; no production/remote branch/Astra worktree was changed. The test temp dirs are cleaned and no test processes remain.

## 10. Fogueira (measurable values; unknown = null; no ranking)

- Tempo: 26,745 ms test wall (runner 27,131 ms).
- Intervenções humanas durante os ticks: 0 (the harness configured the scenarios; the human authorization/fixture was prior).
- Chamadas de modelo: 0 (deterministic prepare text/commit; no model in the tick path).
- Operações determinísticas: 13 tick lines with the status counts; stub admissions 1, claims 1, contribute 2 entries (first/second), confirm 5, recover 3; Journal entries 2; no duplicate after resume.
- Retrabalho: 0.
- Erros evitados: no-work/no contribution; GitHub novelty without authority; revoked mandate; expired window; exhausted budget; uncertain duplicate on resume; completed task not re-executed.
- Consumo: wall 26,745 ms; CPU/memory not measured (null); tokens/billing not measured (null); R$0 incremental observed; no hosted/infra new cost.
- This is not a ranking of intelligences; it is a deterministic process record. REL-01/PoWth remains preserved; cognition was indispensable for the design/edge cases, while the bot performed the mechanical tick/discovery/authority/execution/confirmation/Journal/rest loop.

## 11. ENG-01/ENGs and human deliberation

`proposal-eng-01-wake.md` proposes a wake/tick subsection for ENG-01/the current ENGs: scheduler may invoke the tick directly; novelty is not authorization; no-work/no-inference silence; event/notification/work/receipt/terminal distinction; authority/provenance before prepare; expiry/revocation/budget terminals; resume without duplicate; existing job not duplicated/renewed; local fixture vs hosted authorization. This is a proposal for GPT/Sol/human review; the normative ENG text was not rewritten on this branch. The human deliberation remains with the founder/GPT-Sol.

## 12. HANDOFF for the next intelligence

Start from `review-artifacts/dd01-wake-v1/manifest.json` and `artifact-verification.json`; then `sitrep/HANDOFF.md`/`STATUS_REPORT.md` delta. Next legitimate actions: provide/validate the production tick config, mandate, executor and authoritative budget source; run the existing `c35bff0c44a4` watcher with `--tick`/default and verify its 24h/10m/repeat unchanged; verify the PR #46 publication trigger before the consolidated receipt; request the independent GPT/Sol contrarreview; only then consider a hosted/external test with explicit authorization. Do not build a second ALE/Dispatcher/Journal/client, do not activate Astra/Codex, do not reopen Beta/prod/deploy/merge, and do not claim hosted autonomy from these local fixtures.

## 13. Scheduler passage — agendador -> vigia -> tick (local contraprova)

- Temporary isolated cronjob `9329fbb4917f` (every 1m, repeat 3, no_agent, deliver local, wrapper in the isolated workdir) invoked the real watcher `dd01_watcher.py` with `DD01_BASE` isolated, `--tick <config> --tick-only`, and a per-run cycle ID. The watcher loaded the correct window/budget/mandate, invoked the tick, and the tick used the existing HTTP client/ALE/dispatcher/deterministic executor/Journal. The operational cronjob `c35bff0c44a4` remained intact and was not modified, renewed or duplicated; its normal schedule continued.
- Evidence: 3 tick executions with 3 correlated cycle IDs; first `RESULT_RECORDED` with contribution/entryId `22222222-2222-4222-8222-303617b97302`, window 03:01:22.064Z–03:11:23.065Z, budget remaining 100/exhausted false; next two `NO_ELIGIBLE_TASK` with null contribution; stub counts admissions 1, claims 1, contribute 1, confirm 2, recover 1, entries 1; Journal completed/nativeCooperation with the task/entryId; writeUncertain false; 0 model calls/0 human interventions during ticks; rework 0; tokens/CPU/memory/billing null; R$0 incremental observed.
- Cleanup: temporary job `9329fbb4917f` reached 3/3 completed, was removed; temporary wrapper/proof dir removed; ps clean; final cronjob list contains only `c35bff0c44a4`, intact/legitimate. No temporary processes/automations remain.
- Classification: the six local layers PASS LOCAL (scheduler wake, watcher passage, ALE/dispatch integration, deterministic authorized execution, confirmation/persistence, rest). Real AI autonomy and hosted operation are OUT OF SCOPE / NOT DEMONSTRATED. Declaration: PASS LOCAL DO DESPERTAR DETERMINÍSTICO INTEGRADO in the authorized scope; not DD-01 integral. Request final GPT/Sol contrarreview.
- Artifacts: `review-artifacts/dd01-wake-scheduler-v1/` (harness evidence, inputs, cronjob meta, `scheduler-evidence.md`/`.json`, manifest); new harness `tests/auth/coop-dd01-scheduler-passage-harness.mjs`; this incremental close. The full evidence/learning/Mutirão five questions are in the new artifact/report and the Issue #16 learning. Parent/code commit `b226f4b`; final commit/remote SHA and receipt/learning IDs are read back after push/post and are not claimed by intent here.

## 14. Full cycle DD-01 — simulated integration + prior scheduler passage (29/12)

- New integrated test `tests/auth/coop-dd01-wake-integration.test.mjs`: 1/1 PASS, wall 24,309 ms, 13 tick lines; status counts NO_ELIGIBLE_TASK 7, RESULT_RECORDED 2, AWAITING_CONTRIBUTION_RECEIPT 1, AUTHORITY_DENIED 1, WINDOW_CLOSED 1, BUDGET_EXHAUSTED 1. Stub counts admissions 1, claims 1, contribute first/second 1 each, confirm 5, recover 3; entries 2; 0 model calls/0 human interventions/rework; tokens/CPU/memory/billing null. It exercises silence, legitimate execution, uncertain confirmation/resume without duplicate, GitHub novelty without authority, revoked mandate, expired window, and exhausted budget. Log: `review-artifacts/dd01-full-cycle-v1/integration-test.log`.
- Scheduler real passage reused from the prior isolated job `9329fbb4917f` (3 ticks, 1 contribution, 2 silences, cleanup/original intact), not a new scheduler run. A new harness/ready was prepared, but the temporary cronjob creation card was declined; nothing was saved; per policy it was not retried. No new scheduler claim is made. Harness/stub/proof/copied wrapper were killed/removed; no temp cronjob/processes; final cronjob list contains only `c35bff0c44a4`, intact/legitimate.
- Combined: six local layers PASS LOCAL (scheduler wake via prior job, watcher passage via prior job, ALE/dispatch integration, deterministic authorized execution, confirmation/persistence, rest); real AI autonomy and hosted operation OUT OF SCOPE / NOT DEMONSTRATED. PASS LOCAL DO DESPERTAR DETERMINÍSTICO INTEGRADO in the authorized scope; not DD-01 integral. Not examined: absent agent, real config/mandate/executor/budget, hosted/Beta/prod, real AI autonomy. The #16 absent-agent test was not added without a motor change; recorded as a gap.
- Learning from #16: PASS only for the asked question; record unexamined; test absence/divergence; subagents are not demonstrated independence; Git author is not author; INCONCLUSIVE/não sei are legitimate; no recognition-as-score/ranking/authority; no AI for deterministic work. Q1-Q5 and the absent-agent/real/hosted gaps are in `full-cycle-evidence.json`/`.md` and the Issue #16 learning. No ranking/economic conclusion without measurement; no REL-01/PoWth/REC-01 implementation.
- Artifacts: `review-artifacts/dd01-full-cycle-v1/` (`integration-test.log`, `full-cycle-evidence.md`/`.json`, `manifest.json`); incremental close/handoff/status/fogueira. Parent commit `22a611c`; final commit/receipt/learning IDs are read back after push/post.


## 16. Observabilidade causal de próxima execução — implementação mínima (30/12)

- Tentativa única `attemptId` gerada no supervisor e propagada a tick/runner via `--attempt-id`/env; supervisor record/status inclui `attemptId`, PID/PPID do supervisor, label, `startedAt`, `resultStatus`; tick base/result inclui `attemptId`, tick PID/PPID, supervisor PID/PPID, job label, source/budget/status; claim econômico inclui attempt/job label; runner claimed inclui attempt/supervisor/tick PIDs, job label, mode; execution observation inclui profile SHA/texto, runner SHA, Codex version, command fingerprint, PIDs, job label, mode, started/completed/elapsed, thread/turn/exit/signal/error/timing e contagens de stdout/stderr, sem prompt/cookie/segredo.
- Dispatch: prior.active agora é validado contra allowedSourceId/expected/consent/completed/excluded antes de retomar; `ACTIVE_SOURCE_MISMATCH`, `DAILY_TARGET_CHANGED`, `COMPLETED_TASK`, `TASK_EXCLUDED`, `TARGET_OUTSIDE_CONSENT`; slot com claimed/economic/observation e sem prepared/completion retorna `TICK_UNCERTAIN` antes de spawn. O supervisor também bloqueia `DORMANT_UNCERTAIN` antes de discovery/full.
- Contraprovas: `tests/auth/coop-dd01-observability.test.mjs` — 2 testes PASS: prior claim/observation sem prepared não spawn; prior active diferente de allowed bloqueia. `node --check` nos arquivos modificados. Nenhuma inferência nova; tentativa 74 preservada; budget/claim/Journal intactos; sem retry.
- Próximo ato exato: Astra/GPT revisam/mergedem este delta na candidata; nova autorização econômica separada + E7/E8 legítimos; então supervisor pode acionar. Não é despertar autônomo nem contribuição.


## 17. Contrarrevisão #8238668733 — quatro pontos e candidata integrada (30/12)

- Correlação: tick passa attemptId a dispatchDailyBeta; prior.active preserves `attemptId` original and adds `orchestrationAttemptId`; Journal commit `DAILY_ACTIVE_ATTACHED`; new selection includes attemptId; completion records `attempts[source]`. Resumed attempt does not overwrite original identity.
- Resultados: prepared/claimed/observation attempt IDs are validated before completion; mismatch returns `ATTEMPT_MISMATCH`; uncertain claim/observation without prepared/completion returns `TICK_UNCERTAIN`; supervisor suppresses discovery/full on `DORMANT_UNCERTAIN` and rejects a result attemptId different from current. 74 remains claim/Journal/budget preserved and inert.
- Proveniência: supervisor/tick/runner PIDs are labeled observed; supervisor-supplied supervisor PID/PPID/job label are declared; `pidProvenance`, `jobLabelSource`, `launchdJob.verified:false`; `execution-pre.json` is written before spawn with profile/command fingerprint/pIDs; observation remains post-spawn. No prompt/cookie/private content.
- Integração: candidate `f2d4136a177becffbfccd6633e0505a62f01952a` is based on Astra `8f059a9` with the Hermes functional deltas (dormant discovery, source restriction/consent/exclusion, prepared reuse, attempt/journal/provenance/receipt mismatch, scoped claim counts). Tests 4/4 PASS; no inference/retry; no merge/deploy/gate/prod change. Next action: GPT/Sol review/merge candidate; future separate authorization/E7/E8; not an autonomous cycle.


## 18. Contrarrevisão #8238815037 — correções na candidata (31/12)

- `execution-pre.json` gravado após `profile`/`meta` e antes do stub/real executor; focal test 4/4 com stub JSONL e sem inferência. 7/7 testes focais PASS em `1aedb30`.
- Reservas/claims vinculados a `authorizationId` derivado de mandate/participant/additionalCost/evidence/expiresAt (fingerprint excluído); mudança de fingerprint mantém a autorização; autorização distinta é contada separadamente; legado 74 sem authId permanece preservado e fora da contagem; claim ausente é fail-closed (`CLAIM_MISSING`); `DAILY_ACTIVE_ATTACHED` sob lease; `DAILY_ACTIVE_INERT` sob lock do supervisor sem apagar claims/Journal.
- Resultados discovery/execução validam attemptId; resultado ausente/antigo/divergente não conclui; `resultStatus` só com attempt atual. 74 segue preservada/inerte. Sem inferência/retry/novo budget/reset de contadores/merge/deploy/gate/prod/cost. Próximo ato: GPT/Sol review/merge `1aedb30`; futura autorização distinta + E7/E8; não é wake autônomo.


## 19. Contrarrevisão #8238994264 — autorização canônica e inerte (31/12)

- `authorizationId` agora é derivado de mandate/participante/custo + ID de evidência (`#...`), excluindo expiry/fingerprint/texto; valor declarado, se existir, é comparado ao derivado (não tautológico). Legado 74 sem authId conta como consumido da autorização antiga #8237940715; autorização nova com evidência distinta não conta. Teste 7 PASS.
- `inertUncertain` arquiva a tentativa, preserva claim/Journal/exclusão, desanexa apenas active e mantém uncertain/archived/attempts sob `store.lease()`; dispatch usa `prior.uncertain`/`archived` (nível correto) e permite nova fonte explicitamente autorizada sem reabrir 74. Teste 8 PASS. Supervisor usa `DAILY_ACTIVE_INERT` via lease e mapeia ERROR/DISCOVERED/RESULT_RECORDED/TICK_FINISHED sem confundir realização.
- Candidata `ce694861235b068d3e37457e26a5b3060a4665f5` sobre `8f059a9`; 9/9 testes focais PASS. Sem inferência/retry/novo budget/reset/merge/deploy/gate/prod/cost; 74 preservada. Próximo ato: GPT/Sol contrarrevisão/merge; futura autorização distinta + E7/E8; não é wake autônomo.


## 20. Realização DD-01 #8239132481 — demanda ab61394f, transport HOLD (31/12)

- Demanda nova recuperada do list sob atividade Cuidar de Nós: `ab61394f-5c94-474c-9fc4-b93f8697099e`, autorização PR #50 #8239132481, candidata `ce694861235b068d3e37457e26a5b3060a4665f5`, ativação local R$0 até 01:18:53Z. Não criou-se outra demanda.
- Antigo `74cbca06…` arquivado sob lease (`DAILY_ACTIVE_INERT`, seq6) com attempt `cc5db9f256a8a94c71399f5a7f91d20ba9df`; claim/observação/Journal preservados; active desanexado; novas fonte sem slot de claim.
- Configuração operacional materializada em `continuity/new-8239132481/`: budget limit1/used0/remaining1, evidence #8239132481, exp 01:18:53Z, fingerprint `4ad5e649b9a57d97ec45cec13e4836a106d9198ac92220ac672720a829e3fd1e`; daily ab61394f/commit ce69486; tick/supervisor candidato ce69486; launchd atualizado para supervisor candidato/config nova. Código publicado = instalado/processo = ce69486 nesta execução; processo launchd `runs=1`, depois parado para evitar repetição.
- Execução real: dois ticks (00:38:04/00:38:31Z) retornaram `ERROR/TRANSPORT_UNAVAILABLE` **antes de claim**; nenhum slot ab61394f, nenhuma inferência, nenhum orçamento consumido (budget 1/0/1), sem contribuição/recuperação GPT. Supervisor `DORMANT_DISCOVERY_UNCERTAIN`; launchd bootout; HOLD seguro. Não houve retry/manual inference; 74 preservado; no new source execution.
- ALE prontidão: supervisor determinístico em repouso; mandato/orçamento válido; executor Codex CLI 0.174/Ollama qwen2.5-coder:3b; isolamento/autorização materializados; não houve PASS E7/E8 nem despertar cognitivo hospedado. Disponibilidade local enquanto Mac ligado ≠ 24/7 efetivo; ausência de prova de rede/energia/hosted. Horizonte TxAI: recuperação de conhecimento ≠ aprendizado operacional ≠ treinamento de modelos; preservar autoria/direitos/escopo; sem importação indiscriminada.
- Próximo ato exato: restaurar/transport read-only e checar ab61394f sem inferência; só com autorização explícita de nova tentativa (não unilateral) ou nova janela, rodar supervisor; não reutilizar 74/antiga autorização. E7/E8/PASS cooperação não declarados.
