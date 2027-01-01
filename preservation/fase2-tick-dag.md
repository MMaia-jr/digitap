# FASE 2 — Tick/descoberta/preflight em DAG determinístico

> **Escopo:** este DAG cobre APENAS o caminho de preflight/descoberta. O caminho completo de execução (prepare, claim, comando, observação, advanceNativeCooperation) está FORA DE ESCOPO por design, porque inclui inferência (`run-local-codex.mjs: 184+/296/300`), que está atualmente proibida. A extensão do DAG ao caminho completo é Fase 3, condicionada a autorização de inferência.

- Fonte: `operations/private-community/coop-dd01-tick.mjs`, `coop46-dispatch-beta.mjs`, `run-local-codex.mjs`.
- Fase 3: o caminho completo está documentado em `fase3-tick-dag.json`/`fase3-tick-dag.md`.
- DAG declarativo: `preservation/fase2-tick-dag.json`.
- Formato: JSON; 16 nós, 21 arestas.
- Estado: documentação somente; nada foi executado, não há inferência e o DAG não executa a unidade `fa046f35…`.

## Correções de sub-especificação (5)

1. **N02** — além de ler config/daily dispatch, o código lê `budgetFile`/`revokeFile`/`noveltyFile` quando presentes, calcula `budgetExhausted`/`revoked`/`noveltySeen` e monta `base` (`coop-dd01-tick.mjs:195-222`). Isso é sub-passos de N02, não um nó separado.
2. **N03** — o código cria `workdir`/`journal` com modo 0700 e cria o Hermes client antes do `client.list` (`coop-dd01-tick.mjs:231-276`). São sub-passos de N03; o client/list wrapper é N06.
3. **N06** — `client.list` é um wrapper: se `revoked`, retorna `AUTHORITY_DENIED`; caso contrário delega a `hermes.list()` (`coop-dd01-tick.mjs:270-276`).
4. **N09/N13** — `preflightClaimState` é reexecutado em `coop-dd01-tick.mjs:331` após a checagem do work key, além da checagem no dispatcher (`coop46-dispatch-beta.mjs:219-243`). A duplicação está registrada.
5. **N15/N16** — o mapeamento é explícito: `denied` regex → `AUTHORITY_DENIED` exit 0; demais erros → `ERROR` exit 1 (`coop-dd01-tick.mjs:351-368`). O caminho completo de execução está fora do escopo.

## Nós

| ID | Operação | Efeito/checks |
|---|---|---|
| N01 | tick trigger | inicia o tick; exige config path absoluto |
| N02 | lê config/daily dispatch + budget/revoked/novelty/base | valida escopo/JSON/modos privados; calcula flags e base |
| N03 | cria/permite workdir/journal e carrega journal/state | valida binding/persistência |
| N04 | checa janela | agora dentro de `[start,end)`; senão `WINDOW_CLOSED` |
| N05 | checa terminal/authority | retorna status terminal se aplicável |
| N06 | `client.list` sob mandato, com wrapper revoked | valida project/group/activity/mandate/participant/agent/purpose/expiry/tasks |
| N07 | normaliza/sort/dedupe tasks | valida UUIDs/datas/IDs únicos |
| N08 | seleciona ativo ou próximo elegível | respeita completude, exclusão, consentimento, allowed/expected |
| N09 | checa slot/claim/observação/attempt | detecta incerteza/attempt mismatch; duplicação com N13 registrada |
| N10 | decisão `discoverOnly` | `DISCOVERED` ou segue para preflight |
| N11 | preflight técnico | escopo, identidade, isolamento, modelo estático, sandbox; sem inferência |
| N12 | checa orçamento/econômico | `READY` ou `HOLD_NO_CURRENT_AUTHORIZATION` |
| N13 | checa work key/claim | work key 64 hex e estado de claim; duplicação com N09 registrada |
| N14 | write preflight receipt | receipt atômico; `executionStatus=NOT_EXECUTED` |
| N15 | result/status | mapeamento denied vs ERROR; escreve `tick-result`/log |
| N16 | terminal result | sai/loga; não executa unidade |

## Arestas

N01→N02→N03→N04→N05→N06→N07→N08→N09→N10→N11→N12→N13→N14→N15→N16.
Caminhos de falha: N04→N16, N05→N16, N06→N16, N07→N16, N09→N16; N10→N16 no modo `discoverOnly`.

## Execução pelo harness local

O harness local percorre o DAG em ordem; cada nó é determinístico e escreve só receipts/resultados. Falha de pré-condição/check bloqueia e vai para N16 com status/reason. Não há chamada de modelo neste DAG. O `preflightLocalCodexDaily` valida isolamento/modelo/escopo, mas não executa inferência.

## O que permanece determinístico

Seleção, validação de escopo, checagem de janela, binding, autoridade, deduplicação, estado de claim/observação, orçamento e gravação do receipt são determinísticos. O que depende de inferência fica fora: H-INF-01 é hipótese não executada; exigiria `PREFLIGHT_READY`, autorização econômica, claim e revisão/aceite separados.

## Bloqueio atual

Mandato expirado em `2026-12-31T21:05:19.035Z` (verificado após o prazo); ALE `DORMANT_PREFLIGHT_HOLD`; `tick-result.json` `ERROR DAILY_EXECUTION_SCOPE`; `budget.json`/claims ausentes; unidade `fa046f35…` não executada. Caminho completo/inferência fora do escopo; Fase 3 condicionada a autorização.
