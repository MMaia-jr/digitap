# FASE 3 — Tick do caminho completo (documentação)

> **Nota de escopo:** este DAG é DOCUMENTAÇÃO. A execução do caminho completo permanece BLOCKED até autorização explícita de inferência. Este pacote não executa nenhum nó, determinístico ou de inferência.

- Fase 3: extensão do DAG de preflight-only para o caminho completo.
- DAG completo: `preservation/fase3-tick-dag.json`.
- Preflight-only: `fase2-tick-dag.json` / `fase2-tick-dag.md`.
- Resumo: 26 nós, 33 arestas, 24 determinísticos, 2 inferência (N22/N23).
- Nenhum nó foi executado; Nenhuma inferência ocorreu.

## Caminho completo

O caminho completo inclui o preflight (N01–N16) e, na bifurcação N10→N17, o dispatch/advance completo:
prepare (N19), claim (N20), command execution (N21), prepareLocalCodexDaily (N22), isolatedInference (N23), observation/record (N24), advance completion/result (N25) e result/status (N26).

## Onde está a inferência

- **N22 `prepareLocalCodexDaily`** — `run-local-codex.mjs:184-232`; delega em `execute` em 221 (`isolatedInference` por padrão); escreve `claimed.json`/`prepared.json` em 212/230.
- **N23 `isolatedInference`** — `run-local-codex.mjs:233-360`; executor isolado em 292-310; Ollama `/api/generate` em 296-298 e `codex exec` em 299-305; `execution-observation.json` em 311-358.
- A inferência ocorre na execução do modelo local/remoto; a orquestração, checagens, claim, spawn, gravação e advance são determinísticas.

## Nós

| ID | Nome | Classificação | Precondição | Efeito | Evidência | Depende |
|---|---|---|---|---|---|---|
| N01 | tick trigger | DETERMINÍSTICO | config path absoluto | iniciar tick | `coop-dd01-tick.mjs:173-189` | — |
| N02 | read config/daily + budget/revoked/novelty/base | DETERMINÍSTICO | JSON legível | flags/base | `coop-dd01-tick.mjs:182-222` | N01 |
| N03 | workdir/journal/permissions/client + load state | DETERMINÍSTICO | dirs privados | state/client | `coop-dd01-tick.mjs:231-276` | N02 |
| N04 | window check | DETERMINÍSTICO | timestamps válidos | allow/hold | `coop46-dispatch-beta.mjs:122-124` | N03 |
| N05 | terminal/authority check | DETERMINÍSTICO | state | terminal/continuar | `coop46-dispatch-beta.mjs:126-131` | N04 |
| N06 | client.list wrapper revoked | DETERMINÍSTICO | mandate/client | grant/tasks | `coop-dd01-tick.mjs:270-276`; `coop46-dispatch-beta.mjs:133-147` | N05 |
| N07 | normalize/sort/dedupe tasks | DETERMINÍSTICO | tasks válidas | ordered unique | `coop46-dispatch-beta.mjs:156-171` | N06 |
| N08 | select active/next eligible | DETERMINÍSTICO | lease | selected task | `coop46-dispatch-beta.mjs:173-217` | N07 |
| N09 | slot/claim/observation/attempt | DETERMINÍSTICO | slot | proceed/uncertain | `coop46-dispatch-beta.mjs:219-243` | N08 |
| N10 | discoverOnly decision | DETERMINÍSTICO | selected task | DISCOVERED/full/preflight | `coop46-dispatch-beta.mjs:242-244` | N09 |
| N11 | technical preflight | DETERMINÍSTICO | read/ollama-direct | profileSha/requestSha | `coop-dd01-tick.mjs:316-326`; `run-local-codex.mjs:158-185` | N10 |
| N12 | budget/economic check | DETERMINÍSTICO | budget file | READY/HOLD | `coop-dd01-tick.mjs:325-327`; `run-local-codex.mjs:67-87` | N11 |
| N13 | work key/claim | DETERMINÍSTICO | 64-hex key | preflight record | `coop-dd01-tick.mjs:328-331`; `run-local-codex.mjs:114-121` | N12 |
| N14 | write preflight receipt | DETERMINÍSTICO | valid receipt | preflight.json | `coop-dd01-tick.mjs:332-344` | N13 |
| N15 | result/status/error mapping | DETERMINÍSTICO | receipt/branch | tick-result | `coop-dd01-tick.mjs:345-369` | N14 |
| N16 | terminal result | DETERMINÍSTICO | result | exit/log | `coop-dd01-tick.mjs:224-230,372-382` | N15 |
| N17 | full dispatch orchestration | DETERMINÍSTICO | N10 full path | scope/port/advance/result | `coop46-dispatch-beta.mjs:245-279` | N10 |
| N18 | advanceNativeCooperation | DETERMINÍSTICO | store/lease/window | claims/start/lookup/commit | `cooperation-native.mjs:34-146,159-220`; `coop46-dispatch-beta.mjs:258-279` | N17 |
| N19 | prepare orchestration | DETERMINÍSTICO | receipt/intent/config | prepared/claim/command/text | `coop-dd01-tick.mjs:278-311` | N18 |
| N20 | claimPreparationBudget | DETERMINÍSTICO | budget/config | REUSE/CLAIMED/state | `coop-dd01-tick.mjs:123-157,282` | N19 |
| N21 | command execution | DETERMINÍSTICO | CLAIMED/prepareCommand | spawn/validate output | `coop-dd01-tick.mjs:289-306` | N20 |
| N22 | prepareLocalCodexDaily | INFERENCE | scope/receipt/intent | claimed/prepared/text | `run-local-codex.mjs:184-232` | N19 |
| N23 | isolatedInference | INFERENCE | request/model/deadline | observation/response | `run-local-codex.mjs:233-360` | N22 |
| N24 | observation/record | DETERMINÍSTICO | prepared/deliveryHash | recordObserved/lookup/commit | `cooperation-native.mjs:110-123,196-216`; `coop-dd01-tick.mjs:284-286` | N20/N21/N23 |
| N25 | advance completion/result | DETERMINÍSTICO | N24 | RESULT_RECORDED/commit | `cooperation-native.mjs:132-146`; `coop46-dispatch-beta.mjs:258-279` | N24 |
| N26 | full result/status | DETERMINÍSTICO | N25 | tick-result/log | `coop-dd01-tick.mjs:348-349,372-382` | N25 |

## Execução e bloqueios

Para executar o caminho completo seria necessário: E8/autorização econômica individual, `budget.json`, claim/prepared válidos, mandato válido e autorização explícita de inferência. O mandato expirou; budget/claims ausentes; nenhuma inferência autorizada. A Fase 4 exigiria autorização e homologação; este documento não executa nada.

## Referências

- Preflight-only: `fase2-tick-dag.json`/`md`.
- DAG completo: `fase3-tick-dag.json`.
- HANDOFF: `preservation/HANDOFF.md`.
