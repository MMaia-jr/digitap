# FASE 2 — Tick/descoberta/preflight em DAG determinístico

- Fonte: `operations/private-community/coop-dd01-tick.mjs`, `coop46-dispatch-beta.mjs`, `run-local-codex.mjs`.
- DAG declarativo: `preservation/fase2-tick-dag.json`.
- Formato: JSON; 16 nós, 21 arestas.
- Estado: documentação somente; nada foi executado, não há inferência e o DAG não executa a unidade `fa046f35…`.

## Nós

| ID | Operação | Efeito/checks |
|---|---|---|
| N01 | tick trigger | inicia o tick; exige config path absoluto |
| N02 | lê config/daily dispatch | valida escopo/JSON/modos privados |
| N03 | carrega journal/StateStore | valida binding/persistência |
| N04 | checa janela | agora dentro de `[start,end)`; senão `WINDOW_CLOSED` |
| N05 | checa terminal/authority | retorna status terminal se aplicável |
| N06 | `client.list` sob mandato | valida project/group/activity/mandate/participant/agent/purpose/expiry/tasks |
| N07 | normaliza/sort/dedupe tasks | valida UUIDs/datas/IDs únicos |
| N08 | seleciona ativo ou próximo elegível | respeita completude, exclusão, consentimento, allowed/expected |
| N09 | checa slot/claim/observação/attempt | detecta incerteza/attempt mismatch |
| N10 | decisão `discoverOnly` | `DISCOVERED` ou segue para preflight |
| N11 | preflight técnico | escopo, identidade, isolamento, modelo estático, sandbox; sem inferência |
| N12 | checa orçamento/econômico | `READY` ou `HOLD_NO_CURRENT_AUTHORIZATION` |
| N13 | checa work key/claim | work key 64 hex e estado de claim |
| N14 | escreve `preflight.json` | receipt atômico; `executionStatus=NOT_EXECUTED` |
| N15 | resultado/status | escreve `tick-result`/log |
| N16 | resultado terminal | sai/loga; não executa unidade |

## Arestas

N01→N02→N03→N04→N05→N06→N07→N08→N09→N10→N11→N12→N13→N14→N15→N16.
Caminhos de falha: N04→N16, N05→N16, N06→N16, N07→N16, N09→N16; N10→N16 no modo `discoverOnly`.

## Execução pelo harness local

O harness local percorre o DAG em ordem; cada nó é determinístico e escreve só receipts/resultados. Falha de pré-condição/check bloqueia e vai para N16 com status/reason. Não há chamada de modelo neste DAG. O `preflightLocalCodexDaily` valida isolamento/modelo/escopo, mas não executa inferência.

## O que permanece determinístico

Seleção, validação de escopo, checagem de janela, binding, autoridade, deduplicação, estado de claim/observação, orçamento e gravação do receipt são determinísticos. O que depende de inferência fica fora: H-INF-01 é hipótese não executada; exigiria `PREFLIGHT_READY`, autorização econômica, claim e revisão/aceite separados.

## Bloqueio atual

`budget.json`, `claimed.json`, `prepared.json` e `economic-claimed.json` ausentes; tick retorna `ERROR DAILY_EXECUTION_SCOPE`; mandato `e9eabc50…` expira em `2026-12-31T21:05:19.035Z` sem renovação; unidade `fa046f35…` não executada. Isso é o estado correto sob D5.