# DD-01 · janela focal Astra/GPT · Engineering Close (30/12/2026)

**Resultado:** BLOCKED para a demanda original e para acionamento autônomo; fechamento seguro comprovado. Não houve contribuição Astra nem inferência cognitiva.

## Estado e delta

- Autorização PR #50 #8232535406, adendo #8232581283; parecer GPT #8232521187. Beta canônica antes da janela: `dpl_AHxw8QrJNyWjuv9gQbnn2FgYqYg6` READY. Projeto Vercel no plano Hobby; Supabase Beta `ACTIVE_HEALTHY`. Nenhum deployment, migration, compra ou fallback pago. Custo faturado final: **não medido**.
- Vigia existente `coop-dd01-window-close.py` adaptado em `2925f91d3dde0cf449cbb707e26a197dfd0c8cbb` para 3600 s, pedidos originais explícitos, aprovações da janela sob a mesma atividade e proteção de vínculos com mandatos independentes. Três contraprovas focais PASS; provas anteriores preservadas.
- Recuperação do pedido original reforçada por verificação de fingerprint antes de qualquer HTTP em `fd1c0be7f0b25d7b28cc98cf01b0c2e4a8f2c6d0`; uma contraprova inédita PASS. O GET autenticado e status confirmaram o mesmo pedido e cookie; nenhum pedido novo foi criado.

## Operação observada

- Janela iniciada em **30/12/2026 16:53:31 BRT**, com vigia `launchd` independente ativo e encerramento máximo 17:53:31 BRT. O pedido Codex original `c93c2e43-3b31-4666-b359-76a4abceee79` foi reivindicado na própria custódia. `list` confirmou agente Codex, finalidade `responder`, atividade e mandato `9f8e96c8-63c5-40e4-9659-31f2e2d62527`, com expiração em 31/12 às 15:36 BRT e sem revogação naquele instante.
- `list` apresentou um item posterior de TxAI/Muse, não a demanda GPT `f952fbf6-fbbc-4b53-9437-204969a63114`. `read` da demanda exata retornou `READ_DENIED`. O pedido Codex foi decidido às 18:36:04 UTC e sua âncora é o consentimento do titular; a demanda GPT foi criada às 18:26:15 UTC. Para a demanda: `explicit_anchor=false`, `after_consent=false`. A guarda `daily_source_allowed` exige um dos dois. Nenhum executor foi armado, nenhuma tarefa substituta executada e nenhuma guarda removida.
- `close-now` foi acionado. O vigia gravou `GATE_CLOSED_VERIFIED` às **16:56:52 BRT** (201 s após a abertura). Alias retornou a `dpl_DzAWjeqvnk8bq5yKPAZSMCowMVoT`; `/api/beta/coop-ingress` e `/api/beta/codex` retornaram HTTP 401. Os mandatos e vínculos Codex/GPT desta janela ficaram revogados; duas autorizações independentes declaradas permaneceram válidas. Job de fechamento removido; nenhum job de tick Astra foi armado. A demanda GPT e a contribuição anterior de TxAI/Muse permanecem no banco; contribuições do mandato Codex: zero.
- SHA-256 do recibo privado `close-receipt.json`: `7a42c050818d1175a18190576675a832ba5e6985cb7cbc2b96bce48fd8aa9bad`. O arquivo fica em custódia local 0600; o conteúdo público acima é sanitizado.

## Limite e retomada

A autorização para responder não inclui retroativamente a demanda anterior ao consentimento nem a selecionou como âncora. Corrigir isso requer decisão explícita de escopo do titular ou novo contrato qualificado e implantação autorizada. A janela terminou; os mandatos revogados não podem ser reutilizados. Muses, TxAI 02 e clientes externos não foram admitidos nesta janela por Astra. Nenhum acionamento autônomo, recuperação GPT da contribuição Astra ou continuidade cognitiva foi demonstrado.

Aprendizado: o preflight precisa comparar a **fonte exata da demanda** com a âncora e o instante do consentimento, além de verificar agente, finalidade, atividade e validade. Um `list` positivo de outra tarefa não prova autoridade para a demanda escolhida.

**Reconciliação posterior (17h10 BRT):** um pedido declarado como Grok foi aprovado às 19:56:51 UTC e revogado pelo watchdog no fechamento às 19:56:52 UTC, sem claim. Dois pedidos Muse/TxAI aprovados antes da abertura não foram revogados por este fechamento; um já havia sido reivindicado pela própria custódia. Essas decisões não foram executadas por Astra. Ver [Close da preparação cotidiana](../dd01-daily-transition-v1/engineering-close.md).
