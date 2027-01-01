# Handoff de emancipação — preservação DD-01

Documento paralelo à emancipação técnica. Não altera `sitrep/HANDOFF.md` do `main`.

> **Escopo:** esta documentação cobre o preflight-only (Fase 2) e o caminho completo (Fase 3). O caminho completo é DOCUMENTAÇÃO; a execução permanece BLOCKED até autorização explícita de inferência. A inferência está em `prepareLocalCodexDaily` (`run-local-codex.mjs:184-232`) e `isolatedInference` (`run-local-codex.mjs:233-360`), em particular 292-310 (`/api/generate` 296-298 e `codex exec` 299-305).

## a) Estado atual (F)

- **PR #53:** `ready for review`, `isDraft: false`, `state: OPEN`, `mergedAt: null`, `reviewDecision` vazio (sem aprovação automática), `mergeStateStatus: CLEAN` (não mesclado). Commits de PR: `6e45fb0658d4e30aa40e2ca97efb420b58649b25`, `ce06a0e9d91bd6a3fefd0d15ab68dc4150bbd81d`, `e6ea896dc57dcac557e5b04f14dab04e7afeaca1`, `14f64705dbe6d8d6d8a1a43322091e35a70f9f35`, `4491c214c0e001d107fd3e15f8c2890d78cab08f` e `d80948e8d5cc655cfb5ea8789f7b3351811527e2`; este HANDOFF é commit posterior. Título atualizado: `docs: preservation receipts and A2 config`. Link: https://github.com/MMaia-jr/digitap/pull/53
- **PR #50:** **OPEN** — `state: OPEN`, `mergedAt: null`, `closedAt: null`, head `candidate/dd01-consolidated-20261229-v2`. Parecer #8263236040: **PASS** do reparo focal `c839f73` e da compatibilidade do preflight instalado; execução **BLOCKED** por E8/autorização econômica individual ausente. Comentário de referência: #8262400080. **Correção de fato:** a instrução anterior dizia “PR #50 fechada”; o estado real é OPEN. Não fechei.
- **Mandato:** `e9eabc50-1092-47b9-ae6a-f78e716c6eb8` **expirado** em `2026-12-31T21:05:19.035Z`; verificação em `2026-12-31T21:05:23.603Z`. Não houve renovação. ALE: `DORMANT_PREFLIGHT_HOLD`.
- **Execução:** `fa046f35-feb7-4d6c-b5e6-e53b955b0493` não executada. `tick-result.json`: `ERROR` / `DAILY_EXECUTION_SCOPE`; `budget.json`, `claimed.json`, `prepared.json` e `economic-claimed.json` ausentes. Nova autorização/mandato seria necessária para reabrir.
- **Preservação (A1):** concluída; recibos em `preservation/meta/`.
- **Configuração (A2):** Codex CLI + Ollama; `oss_provider = "ollama"` e `[model_providers.ollama-launch]` com `http://localhost:11434/v1` em `~/.codex/config.toml`; TOML válido; `codex-cli 0.174.0`.
- **Sanitização:** concluída; exports/tars sanitizados; checksums e manifesto do backup regenerados.
- **DAG do Tick:** documentado em `preservation/fase2-tick-dag.md` / `.json` (16 nós, 21 arestas). Validação: 16/16 nós com evidência; 5 sub-especificações corrigidas; 0 nós ausentes no escopo preflight; 21/21 arestas no fluxo preflight.
- **Fase 3 — DAG completo (documentação):** `preservation/fase3-tick-dag.md` / `.json`; 26 nós, 33 arestas, 24 determinísticos e 2 de inferência (N22/N23). Inferência em `prepareLocalCodexDaily` (`run-local-codex.mjs:184-232`, chamada em 221) e `isolatedInference` (`run-local-codex.mjs:233-360`, executor 292-310; Ollama `/api/generate` 296-298 e `codex exec` 299-305; observation 311-358). Caminho completo/inferência **fora de execução**; Fase 4 condicionada a autorização.

## b) Fase 3 — DAG completo e próximo passo

- DAG completo documentado: 26 nós / 33 arestas; 24 determinísticos; 2 inferência (N22/N23).
- Onde a inferência está: `prepareLocalCodexDaily` e `isolatedInference`, com linhas acima.
- Bloqueios para execução: E8/autorização econômica individual; `budget.json`/claims ausentes; mandato expirado; autorização explícita de inferência.
- Próximo passo: decisão do fundador sobre autorização de inferência (se/quando reabrir). Não executar Fase 4 nem reabrir mandato.
- Referências: `preservation/fase3-tick-dag.json`/`md`; `fase2-tick-dag.json`/`md`.

## c) O que está em hold

- Execução da unidade `fa046f35-feb7-4d6c-b5e6-e53b955b0493`: exige nova autorização econômica individual e novo mandato.
- A1b — upload ao GitHub privado: não autorizado.
- A3 — credencial Supabase: não autorizado.
- Inferência local ou remota: não autorizada nesta etapa.
- Execução do DAG: não autorizada/não executada.

## d) O que foi provado (F)

- **A1:** 10 bundles, 4 exports JSON, snapshot Vercel, backup local de 23G/95.572 arquivos, SHA-256 verificado; sanitização com 0 e-mails, 0 telefones/contactos e 0 nomes completos nos exports; tars sem `.env`/credenciais identificadas.
- **A2:** TOML válido, `codex-cli 0.174.0`, Ollama configurado; nenhuma inferência executada.
- **DAG:** 16 nós / 21 arestas; 16/16 nós com evidência; 5 sub-especificações corrigidas; 0 ausentes no escopo preflight; 21/21 arestas no fluxo preflight.
- **DAG Fase 3:** 26 nós / 33 arestas; 24 determinísticos; 2 inferência (N22/N23); inferência em `prepareLocalCodexDaily` e `isolatedInference` (linhas acima).
- **PR #53:** ready for review, sem merge; sanitização/FASE 2/HANDOFF documentados.

## e) Próximo passo seguro

- Fase 3 concluído (26/33/24/2); 5 correções do preflight incorporadas.
- Decidir autorização de inferência/Fase 4 (se/quando reabrir) — decisão separada.
- Não executar o DAG nem inferência até nova autorização.
- Revisar a PR e decidir aprovação/merge — separado e não autorizado.

## f) Como retomar se o Codex voltar

- O `main` está intacto; `sitrep/HANDOFF.md` de produção preservado.
- Este `preservation/HANDOFF.md` documenta a emancipação paralela.
- Para o caminho Codex: ler `sitrep/HANDOFF.md` do `main` e a PR #50 (OPEN; parecer PASS c839f73; E8 pendente).
- Para a emancipação: ler este HANDOFF, `preservation/fase2-tick-dag.json` e `preservation/fase3-tick-dag.json`.

## g) Referências cruzadas

- PR #53: https://github.com/MMaia-jr/digitap/pull/53
- PR #50: https://github.com/MMaia-jr/digitap/pull/50
- Parecer c839f73: comentário `8263236040`; referência anterior: `8262400080`.
- `preservation/meta/receipts.md`, `a2.md`, `tick-block.md`, `sanitization.md`.
- `preservation/fase2-tick-dag.md` / `.json` e `preservation/fase3-tick-dag.md` / `.json`.
