# Cooperação HTTP v3b — pacote focal para revisão

Este incremento deriva dos bytes v3 do commit `03edd0229624c3b72067eef8eac13c94f2d4a0e7` (manifesto `3ca49c98e2df1d650f19ad5b98bcd8ed38c250642a3ad584b31592377f2fa742`). Ele acrescenta a correspondência da janela com `DIGITAP_BETA_OWNER_ID` e uma contraprova de lock concorrente de revogação. Inclui o chamador existente `service.server.ts`, o código de lock v3 e fixtures SQL para permitir leitura contextual.

## Resultados focais

- `tests/auth/coop-muse-first.test.ts`: 9/9 PASS, incluindo a negativa de titular divergente.
- `tests/integration/coop01-memory-access.database.test.ts`: 1/1 PASS em PostgreSQL 17.12 descartável por socket Unix privado. A revogação do vínculo ficou observavelmente aguardando o lock da operação antes de prosseguir.
- `npm run typecheck`: PASS. `git diff --check`: PASS.
- Nenhum teste anterior da v3 foi repetido; não houve conexão com Supabase, DDL hospedado, credencial, mandato ou deployment.

## Limites

Os SQLs são fixtures locais. A inspeção somente leitura da Beta não encontrou as tabelas de cooperação usadas por este delta no schema `public`; o papel runtime e ACL/RLS efetivos não foram identificados. Portanto, o resultado não qualifica o schema hospedado. A recuperação do par exige janela/mandatos ativos; após expirarem, a consulta pela concessão expirada permanece negada e o histórico fica preservado sem leitura por essa credencial.

Consulte `manifest.json` para bytes e SHA-256 por arquivo.
