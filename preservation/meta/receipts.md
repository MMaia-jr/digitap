# Recibo A1/A2 — preservação local e harness Codex

Gerado em: 2026-12-31T20:21:02Z

## A1 — preservação local
- bundles: 10; verify OK dos 10 a partir dos repos-fonte.
- exports GitHub: 4 JSON; 342 itens (285 PRs + 57 issues); JSON válido.
- docs: 5 tars (a-praca-v1-5, celula-zero, celula-zero-current, dd01-hermes, dd01-c839).
- Vercel: 16 arquivos (projects, aliases, deployments por projeto, envs por projeto); zero chaves com valor.
- backup: /private/tmp/dd01-preservation-20261231/backup; 95.572 arquivos; 23G; backup-sha256.txt com 95.572 linhas;  sem falhas.
- status before/after: diff vazio; nenhum commit/clean/push/delete/alteração Vercel/Supabase.
- checksums-chave:
cbdbf0cc40ce6f90a8a52e50fd4e276ee3264f86ccc3338dc4967a9cd4ca3160  /private/tmp/dd01-preservation-20261231/bundles/a-praca-v1-5.bundle
17afc6cae3e71bbe90d95c9802f467c18ecab9a82b37202aba5768fc1c0a2232  /private/tmp/dd01-preservation-20261231/exports/digitap.json
bb1427f47e3b5ab64e5889a7c2286fdb1331c8d1584e32c10d13ac6272663e52  /private/tmp/dd01-preservation-20261231/exports/celula-zero.json
7d89d72760083e2899f2cca85068bcef4521b73e61918f75c47ee0eb28ced06c  /private/tmp/dd01-preservation-20261231/vercel/projects.json
77b52ee6e48bbc42311ea1561ed9a181f90b8412c0bd5a9e609297a4803594de  /private/tmp/dd01-preservation-20261231/meta/SHA256SUMS
22f7ed406a5c9ee07054ca2970ad40c8b5fa30cd4825fe3d4c2582de7db21613  /private/tmp/dd01-preservation-20261231/meta/backup-sha256.txt

## A2 — harness Codex CLI (aplicado)
- Antes: c71a0dd01830dafe1098fc5bfe1d567cc7403b73a84b92863cd868381b09f3c0
- Depois: 25a4c820a7873e1a93ca8998ac95cdb2717663ea3eb3d5af4568081ca5d3fcab
- Backup adicional: ~/.codex/config.toml.pre-a2-20261231 e
  /private/tmp/dd01-preservation-20261231/backup/configs/home-codex/config.toml.pre-a2-20261231
- Adicionado no topo, sem substituir o conteúdo original:
  oss_provider = "ollama"; [model_providers.ollama-launch] base_url = http://localhost:11434/v1
- Toml parse OK; codex-cli 0.174.0; nenhum codex exec/login/inferência.
- Aplicação final feita após corrigir a posição do bloco para topo; conteúdo original preservado.
- Revertência: restaurar ~/.codex/config.toml a partir do backup adicional, se autorizado.

## Estado mandato/parecer
- Parecer c839f73: PASS do reparo/preflight; execução BLOCKED por E8/autorização econômica.
- Mandato e9eabc50 expira 2026-12-31T21:05:19.035Z; não renovado.
- Tick full retornou ERROR DAILY_EXECUTION_SCOPE; budget/claims ausentes; nenhuma inferência/geração.
- supervisor-status: DORMANT_PREFLIGHT_HOLD; tick-result: ERROR (bookkeeping da revalidação).
