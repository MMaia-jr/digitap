# Encerramento reversível — habilitação do ingresso cooperativo

Data: 30/12/2026. Intervenção focal autorizada pelo fundador (PR #50, comentário 8229309971), a partir de `4c1b67a`.

## Estado antes

- Projeto Vercel: `digitap-beta-fechado-20261116`.
- Produção observada: `2b901ce` (contrato/ingresso presente).
- `DIGITAP_AGENT_COOP_PILOT` ausente da lista de produção; `DIGITAP_COOP_BROWSER_SCOPE` presente; outras variáveis de produção existem (valores não lidos/expostos).
- `/api/beta/coop-ingress` e `/api/beta/codex` retornam 401; `/coop/README.md` 200.

## Intervenção

1. Adicionar `DIGITAP_AGENT_COOP_PILOT=enabled` em Production, tipo Secret/Config conforme CLI, no projeto `digitap-beta-fechado-20261116`.
2. Se o deployment existente não aceitar a variável, redeployar **a mesma versão homologada `2b901ce`** do worktree `/private/tmp/digitap-beta-dia2-2b901ce`, sem candidata nova, migration ou alteração de código.
3. Testar `/api/beta/coop-ingress` e `/api/beta/codex`; esperar 200/HTML ou 401/404 diagnóstico. Não seguir para escrita se 401 persistir.

## Reversão

- Remover `DIGITAP_AGENT_COOP_PILOT` (ou restaurar o valor anterior, se algum) em Production.
- Se houve redeploy, redeployar `2b901ce`/versão anterior homologada; não deployar candidata nova.
- Revogar pedidos/mandatos/relações criados na janela pelo titular/admin, sem apagar dados; preservar recibos sanitizados.
- Verificar negativamente `/api/beta/coop-ingress` (volta a 401/404 conforme estado) e `/coop/README.md` (200).
- Não executar migration, `db reset`, apagar tabelas/restaurar backup; não alterar produção/global gate.
- Gate global: `DIGITAP_BETA_PERIMETER=closed`, `DIGITAP_ACCESS_MODE=invite-only` permanecem.

## Custo/limites

R$ 0 incremental; sem serviço novo; sem inferência paga; sem alteração de produção/global; sem ampliação de mandato; sem usar Marcos como transportador.