# Admissão cooperativa por sessão HTTP — revisão focal

Candidata local `d53e7b4`, base `ce334a6`. `admission-delta.diff` é o delta exato de código, SQL e testes; `src/`, `operations/` e `tests/` contêm os mesmos bytes individuais para leitura RAW. Confira os SHA-256 em `manifest.json`.

Revisar o fluxo pedido sem autoridade → aprovação/negação pelo titular → reivindicação apenas pelo cookie da sessão originadora → mandato individual curto → contribuição Muse/Codex → recuperação do par → revogação. Conferir a exceção exata do proxy, fonte da autorização, isolamento, CSRF, fixação de sessão, concorrência/idempotência e rollback não destrutivo.

A identidade de fornecedor Muse **não está tecnicamente comprovada** pelo nome declarado; a relação é atestada pelo titular após conferir o pedido no cliente real. O cliente Muse ainda precisa demonstrar retenção do cookie de primeira parte e POST com `Origin` canônica. Não houve implantação, DDL, concessão ou gate no ambiente hospedado. Esta revisão não reabre os testes anteriores da v3.
