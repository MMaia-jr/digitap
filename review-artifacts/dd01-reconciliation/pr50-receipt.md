Recebimento de reconciliação da PR #50 — 29/12/2026

Sem merge, sem deploy, sem operação hospedada, sem alteração de Beta/produção. A candidata original e as branches existentes foram preservadas. A alternativa reconciliada está em `candidate/reconciled-20261229`; não abri outra PR.

## Remontagem dos SHAs remotos

- main: `95be1f733daf6660ba2252ef209ba7d0f9d06f69`
- candidata original (`candidate/dd01-consolidated-20261229-v2` / PR #50 head): `5c6f3c8bc799428c33d39285920f806df541e1a7`
- base final DD-01 na candidata: `7b030d2d294bfffc2d0441c95a33260bb446057f` (ancestral da candidata original, não de main)
- merge-base main × candidata original: `bfafa4cdce4bed76989c3683dfeb9af2ad72b438`
- PR #46 head: `e13dd8376df403985fff63c875b81207e5e22366`; merge remoto: `4fcf6c1517ad6eb9079950793feed4fe23eced76`
- branch reconciliada: `candidate/reconciled-20261229`
- commit de composição/correção: `b8ef048d3f5558eae39b59ce1a7f79d69fbfcaf7` (tree `1ee5789c565e9f96e73c05a9d495437b2a84e03a`)
- commit de receipts preparados: `d05e9fed9a7cdbad800996c046fd53b02425b1cb` (tree `b3309aef58b37719dfcc9960d3ce007010082721`)
- commit de evidência full-cycle: `6d57443d2a4cc9fc6ca9f948dbc8bb9e877789b7` (tree `98b7e386f156e32dde4e18f44269a3958c079650`)
- commit de relatório/manifesto de reconciliação: `6d684b0e4d7a0a11f7af37074a87051575f1f0c3` (tree `d43f81a18540fd7b39561b4b343810862e86bc15`)

A candidata original tinha 306 commits após o merge-base; main tinha 35. A composição resultou em 614 arquivos, 70.515 inserções e 679 remoções. O merge-base real é `bfafa4cd`; `7b030d2` é o fechamento/verificação final dentro da linha da candidata, não um ancestral de main.

## Preservação

Aplicação seletiva sobre a main, com proveniência e autoria preservadas, sem mesclar a candidata nem reescrever o histórico publicado. As ENG-01–12, AGENTS.md, norte do produto, contexto mestre, SitRep/HANDOFF/STATUS, Dragon Dreaming/Fogueira/Memória Viva, REL-01/PoWth/REC-01/MCTC-01, ALE/Despachante/Journal, cliente HTTP universal, vigia/agendamento, aprendizagem entre executores e protocolos de continuidade foram preservados/normalizados. Nenhuma ENG foi reescrita automaticamente.

Conflitos resolvidos por união e curadoria (não por data): `AGENTS.md`, `docs/COOPERACAO-HTTP.md`, `sitrep/HANDOFF.md`, `sitrep/STATUS_REPORT.md` e `sitrep/proposals/validacao-30-dias.md`. Foram removidas duplicatas de cabeçalho/parágrafos/D45; as seções recentes da candidata em `validacao-30-dias.md` foram renumeradas para `5A`/`6A` para não colidir com a numeração da main. O adendo de acesso HTTP foi incorporado como seção 7.

## Ressalva GPT/Sol

A candidata reconciliada contém, em `docs/COMO-SELECIONAR-EXECUTORES.md`, as seções:

- `Complementaridade entre automação, cognição e autoridade humana` (linha 28), derivada do commit `0368f753c56a4bb6d84f357e5edb22b4c32807`;
- `Economia por resultado aceito` (linha 105), derivada do commit `95be1f733daf6660ba2252ef209ba7d0f9d06f69`.

Ambos são ancestrais da branch reconciliada. A ressalva de preservação está atendida sem substituição indiscriminada de arquivos.

## Residuo técnico: REQUEST_UNCERTAIN / CLAIM_UNCONFIRMED

A leitura separou incerteza legítima, negativa determinística, defeito de classificação e evidência insuficiente. O estado atual é **incerteza legítima do executor concorrente** (`REQUEST_UNCERTAIN`), com evidência histórica `CLAIM_UNCONFIRMED`; não há duplicata nem entry leak. Não há negativa determinística demonstrada, e não se convertia incerteza em negativa.

Houve defeito de verificação/receita: o runner aceitava a evidência histórica e não validava a saída atual. O menor delta corrigido ficou em `tools/dd01-full-cycle-runner.mjs` e `tests/auth/coop-dd01-budget-lock.test.mjs`: o runner valida o resumo atual e aceita qualquer um dos dois marcadores; o teste exige explicitamente um vencedor `RESULT_RECORDED`/exit 0 e um perdedor `ERROR`/exit 1 com `REQUEST_UNCERTAIN` ou `CLAIM_UNCONFIRMED`, um registro, uma contribuição, uma entry, uma preparação e um journal completo. A semântica de incerteza permanece; clean-denial/uncertain handling continua não provado.

## Verificação

- Foco: agent absence 7/7 `AUTHORITY_DENIED`/exit 0, zero prepare/contribution/journal; budget/lock exit 0; integração 13 linhas, 2 entries, 0 model/human/rework, status 7/2/1/1/1/1.
- Full-cycle: `ok: true`; parent `d05e9fed9a7cdbad800996c046fd53b02425b1cb`; `lock_gap` atual `["REQUEST_UNCERTAIN"]`; histórico `["CLAIM_UNCONFIRMED"]`; `clean: true`; jobs originais apenas (`c35bff0c44a4`); temporários/processos removidos.
- Artefatos: `review-artifacts/dd01-improvement-v1/full-cycle-improvement.json`, `.md`, `.log` e `manifest.json`; relatório e manifesto de reconciliação em `review-artifacts/dd01-reconciliation/`.
- Limites: não é DD-01 integral; real AI, hosted/Beta/prod, produção econômica e clean-denial não demonstrados; tokens/CPU/memory/billing nulos. R$ 0 adicional; sem Astra/Codex/subagentes.

## Próximo

A decisão final é humana. A próxima etapa é a avaliação comunitária e, se autorizada, a contrarrevisão GPT/Sol independente. Não há merge/deploy nesta leitura. Não abri outra PR; a PR #50 permanece aberta e intocada.