# Proposal — wake/tick subsection for ENG-01 and the current ENGs (29/12/2026)

Status: proposal for GPT/Sol and human review. This branch does not rewrite the normative ENG text; it records what the DD-01 local realization suggests and preserves the human decision on any normative change.

## Proposal

Add a short "Wake e tick" subsection to ENG-01 and cross-reference it in the current ENGs:

1. The scheduler may invoke the existing tick directly. A GitHub novelty may wake a verification; it is never authorization to execute work.
2. The tick must reuse the existing universal HTTP client, authorized list, Despachante/daily dispatcher, Journal and explicit mandate/config. Do not build a second ALE/Despachante/Journal/client.
3. No work → no contribution/prepare/inference and no operational receipt; the tick may log a local status and remain silent operationally. A claim/admission for the empty authorized list is access/authorization, not work execution.
4. Keep the separation: wake/discovery/authority/execution/confirmation/Journal/rest. Provenance/authority must be valid before preparation/contribution/recovery; absence/null/empty/invalid agent provenance must deny before those steps.
5. Terminal states: window closed, authority denied, budget exhausted, receipt collision/uncertain. Resume must reuse the saved contribution/observed entry and must not re-infer or duplicate.
6. The existing cronjob may be pointed at the tick without creating a duplicate job or silently renewing its 24h/repeat window. The tick's own window is the operational window; the coordinator window remains its own.
7. Local fixtures prove local behavior; they never prove hosted autonomy. Hosted/external execution requires explicit authorization, credentials/mandate and a hosted test.
8. Record measurable Fogueira values (time, human interventions, model calls, deterministic operations, rework, errors avoided, resources) with unknown values as `null`; do not rank intelligences; preserve REL-01/PoWth.

## Why this is an ENG-01 matter

The delta is mostly REUTILIZAR/ADAPTAR/CONECTAR, with one new test and one additive test-fixture endpoint. It demonstrates that the existing client/port/dispatcher/Journal/watcher are sufficient once connected; no CONSTRUIR was justified. The proposal is about making the wake/tick contract explicit for the next engineer/intelligence, not about adding infrastructure.

## Human deliberation required

- Whether the tick should be a separate ENG section or a cross-reference in ENG-01.
- Whether the existing cronjob `c35bff0c44a4` should be pointed at `--tick`/default in production, or whether a separate explicit operator action is preferred.
- The authoritative budget source and the production executor policy (deterministic vs authorized free inference).
- The exact hosted test/mandate authorization before any hosted claim.

The founder/GPT-Sol decision remains normative; this proposal is not an approval.

## 2026-12-30 CODEX_EXEC/90s observation (HOLD)

The effective slot `.../slots/74cbca06-0449-4b28-83a4-af7c5fbac79a` has claimed/economic/observation; observation records Codex CLI 0.174.0, runner SHA `f145c354…0cb14`, model `qwen2.5-coder:3b`, `SIGTERM`/`ETIMEDOUT` after 90015 ms, `turnStarted: true`, `completed: false`, `commandExecuted: false`. The 90s runner timeout is the termination mechanism; the underlying cause (model received/processing/model-load/wait/communication) is INDETERMINATE because no Ollama/Codex thread/PID/PPID/profile/partial-output record exists. Origin launchd-vs-Hermes is INDETERMINATE: tick/result timestamps precede claim/observation, launchd is last exit 1/BUSY, and no PID/PPID is recorded. `budget.used=0` is not proof of no inference; the one unit is reserved/unavailable for retry. No retry, new budget, reservation removal, resend, gate/Beta/prod change, cost or Marcos relay; no code fix because the underlying cause is unidentified. No PASS; E7/E8 not demonstrated; no contribution/recovery/rest. This is an observability/economics learning, not a normative change.


## 2026-12-30 observability implementation

The next-execution delta now propagates one attempt ID supervisor→tick→runner, records PID/PPID/job/SHA/profile/command fingerprint/thread/turn/exit/signal/error/timing and sanitized metadata, validates prior.active against the authorized source/consent/completion/exclusions, and blocks a claim/observation without prepared/completion before spawn. Focused tests pass 2/2 for uncertainty and source mismatch. No inference, retry, budget change, or worktree edit; prior 74 preserved. Next action: review/merge by Astra/GPT, then a separate future authorization/E7/E8; this is not an autonomous wake.


## 2026-12-30 integrated candidate review

Candidate f2d4136a177becffbfccd6633e0505a62f01952a is based on Astra 8f059a9 and includes the four #8238668733 corrections: attemptId through tick/dispatch/Journal with original identity preserved; receipt/attempt mismatch and DORMANT_UNCERTAIN blocking; observed vs declared provenance and pre-spawn record; claim counts scoped by authorization. Tests 4/4. No inference/retry/merge/deploy/gate/prod; 74 preserved. Next action: GPT/Sol review/merge; future separate authorization/E7/E8; not an autonomous wake.
