# Preservação DD-01 — recibos e evidências

Esta branch é **somente documental**, draft, sem código de produção.

## Conteúdo

- `meta/receipts.md` — recibo A1 (bundles, exports, docs, Vercel, backup).
- `meta/a2.md` — recibo A2 (configuração Codex/Ollama, hashes antes/depois, validação).
- `meta/tick-block.md` — bloqueio do tick por `DAILY_EXECUTION_SCOPE` e estado do mandato.
- `meta/SHA256SUMS` — checksums dos artefatos da preservação.
- `meta/backup-sha256.txt` — manifesto de checksums do backup local.
- `exports/` — exports JSON de PRs/issues sanitizados (sem e-mails/contactos/nomes de contato).
- `vercel/` — snapshot de projetos/deployments/nomes de env (sem valores).
- `docs/` — documentação exportada dos repositórios relevantes, com tars sanitizados.
- `fase2-tick-dag.md` e `fase2-tick-dag.json` — DAG declarativo do Tick/preflight (16 nós/21 arestas), somente documentação.

## Verificação

- `meta/SHA256SUMS` e `meta/backup-sha256.txt` devem ser conferidos antes de qualquer merge.
- O backup completo (23G, 95.572 arquivos) permanece fora desta branch.
- Não incluído: código de produção, credenciais, valores de variáveis de ambiente, dados de workspace OpenAI/Codex, backup completo.
