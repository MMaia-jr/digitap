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