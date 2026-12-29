# Reconciliação PR #50 — candidata única para decisão humana

**Data:** 29/12/2026  
**Escopo:** reconciliar a PR #50 com a main vigente, preservar ENGs e patrimônio normativo, resolver a ressalva técnica local da contrarrevisão GPT/Sol e entregar uma candidata única pronta para decisão humana.  
**Limites:** sem merge, rebase destrutivo, force-push, reescrita de histórico publicado, deploy, operação hospedada, alteração de Beta/produção, acionamento do Astra, do Codex ou de subagentes. R$ 0 adicional.

## 1. Remontagem dos SHAs remotos (lidos antes de alterar)

| Referência | SHA | Observação |
|---|---:|---|
| main remota | `95be1f733daf6660ba2252ef209ba7d0f9d06f69` | base final da reconciliação |
| candidata original (`candidate/dd01-consolidated-20261229-v2`) | `5c6f3c8bc799428c33d39285920f806df541e1a7` | intacta; PR #50 head |
| PR #50 head remoto | `5c6f3c8bc799428c33d39285920f806df541e1a7` | não avançou durante a reconciliação |
| PR #46 head remoto | `e13dd8376df403985fff63c875b81207e5e22366` | documental do aprovação |
| PR #46 merge remoto | `4fcf6c1517ad6eb9079950793feed4fe23eced76` | referência remota |
| base final DD-01 | `7b030d2d294bfffc2d0441c95a33260bb446057f` | commit de verificação final na candidata; é ancestral da candidata original, **não** de main |
| merge-base main × candidata original | `bfafa4cdce4bed76989c3683dfeb9af2ad72b438` | base comum real |
| branch reconciliada | `candidate/reconciled-20261229` | nova branch de revisão |
| commit funcional | `b8ef048d3f5558eae39b59ce1a7f79d69fbfcaf7` | composição + correção do teste/runner de incerteza; tree `1ee5789c565e9f96e73c05a9d495437b2a84e03a` |
| commit de receipts preparados | `d05e9fed9a7cdbad800996c046fd53b02425b1cb` | tree `b3309aef58b37719dfcc9960d3ce007010082721` |
| commit de evidência full-cycle | `6d57443d2a4cc9fc6ca9f948dbc8bb9e877789b7` | tree `98b7e386f156e32dde4e18f44269a3958c079650` |

**Leitura da arquitetura:** a candidata original tinha 306 commits após o merge-base; main tinha 35. O merge-base real é `bfafa4cd`; `7b030d2` é o commit de fechamento/verificação final dentro da linha da candidata, não um ancestral de main. A branch reconciliada nasce de `95be1f7` e reaplica a candidata de forma seletiva, sem mesclar a candidata nem reescrever o histórico publicado.

**Resultado da composição:** 614 arquivos alterados, 70.515 inserções e 679 remoções. A aplicação não é uma cópia cega da candidata: ela preserva a main e reaplica os deltas candidatos, incluindo as seções de complementaridade e economia que estavam ausentes.

## 2. Método de reconciliação

1. Trabalho em cópia isolada; a candidata original e todas as branches existentes foram preservadas.
2. Remontrei remotes antes de qualquer alteração.
3. Identifiquei merge-base, ancestralidade, commits exclusivos e conflitos.
4. Apliquei a candidata sobre a main vigente por reaplicação seletiva, com proveniência e autoria preservadas.
5. Resolvi os cinco arquivos em conflito por união de conteúdo, seguida de curadoria para remover duplicatas e ajustar numeração — não por escolha automática pela data.
6. Não executei `git merge`, rebase destrutivo, force-push nem alteração de main.
7. Não abri outra PR. A alternativa reconciliada fica em branch própria; a comparação com a PR #50 é o entregável.
8. Não reescrevi o histórico publicado.

## 3. Matriz de preservação

| Área / documento | Status na candidata reconciliada | Evidência / observação |
|---|---|---|
| ENG-01 a ENG-12 | preservadas/normalizadas | nenhuma ENG foi reescrita automaticamente; a revisão trata apenas divergências de contexto |
| `AGENTS.md` | unificado | mantém o texto de continuidade da candidata e as novas regras da main |
| Norte do produto / contexto mestre | preservados | aplicados sem substituição indiscriminada |
| SitRep, HANDOFF e STATUS | unificados | inclui o fechamento de 29/12 da candidata e a documentação de main; duplicatas removidas |
| Dragon Dreaming / Fogueira / Memória Viva | preservados | conteúdo comemorativo/metodológico mantido |
| REL-01 / PoWth / REC-01 / MCTC-01 | preservados | mantidos como instrumentos e especificações, não como código executado |
| Complementaridade automação/cognição/autoridade humana | incluída | `docs/COMO-SELECIONAR-EXECUTORES.md` linha 28; commit `0368f75` ancestral |
| Economia por resultado aceito | incluída | `docs/COMO-SELECIONAR-EXECUTORES.md` linha 105; commit `95be1f7` ancestral |
| Aprendizagem e transmissão entre executores | preservados | mantidos; sem duplicidade funcional |
| Protocolos de continuidade, parada e retomada | preservados | inclui incerteza/repouso/retomada |
| ALE, Despachante e Journal | preservados | contrato e instrumentos existentes |
| Cliente HTTP universal | preservado | contrato e evidências mantidos |
| Vigia e agendamento determinístico | preservados | passagem local do Cycle 2 e ciclo original preservados |
| Segurança, dependências e configurações | preservadas | sem alteração de produção/Beta/produção hospedada |

**Critério de divergência material:** só se trata como divergência quando há conteúdo, contrato, segurança, preservação de autoria ou ressalva técnica em jogo. Diferenças cosméticas de caminho ou formatação não justificam reescrita. A unificação foi feita por arquivo e seção, com remoção explícita de duplicatas.

## 4. Conflitos e curadoria

Cinco arquivos tinham conflitos entre main e candidata:

1. `AGENTS.md` — união das regras de continuidade da candidata com as regras novas da main; sem duplicidade de títulos.
2. `docs/COOPERACAO-HTTP.md` — união do guia técnico com o adendo de acesso direto/versão servida; removido o título duplicado `# Cooperação HTTP` e incorporado como `## 7. Acesso direto e versão servida`.
3. `sitrep/HANDOFF.md` — união do fechamento da candidata com o histórico de sitrep da main; sem duplicar o fechamento 29/12.
4. `sitrep/STATUS_REPORT.md` — mesmo tratamento: fechamento candidata + status de main, sem duplicidade.
5. `sitrep/proposals/validacao-30-dias.md` — união do protocolo da main com o adendo da candidata; removidos cabeçalho/linha D7/D45 duplicados; as seções recentes da candidata foram renumeradas de `5` para `5A` e de `6` para `6A` para não colidir com a numeração da main. O conteúdo substantivo foi mantido.

Não houve perda de conteúdo material nas resoluções. A curadoria visava legibilidade e ausência de duplicação, não escolha por data nem reescrita de decisão.

## 5. Ressalva técnica do executor concorrente (REQUEST_UNCERTAIN / CLAIM_UNCONFIRMED)

A leitura local da contrarrevisão apontava uma lacuna de lock/incerteza no teste de orçamento e lock concorrente. A investigação separou três possibilidades:

- **Incerteza legítima do executor concorrente:** o processo perdedor termina com `ERROR` e motivo de incerteza; não há duplicata nem entry leak. Isso é um estado não provado como "denial limpo", não uma falha determinística do contrato.
- **Negativa determinística:** não foi demonstrada; não se convertia incerteza em negativa sem evidência suficiente.
- **Defeito de classificação/verificação:** existe. O runner anterior aceitava a evidência histórica `CLAIM_UNCONFIRMED` e não validava a saída atual, que é `REQUEST_UNCERTAIN`. Isso podia reportar `cycle3_ok` a partir de evidência desatualizada. O menor delta corrigido foi no runner e no teste de orçamento/lock: o runner agora valida o resumo atual e aceita qualquer um dos dois marcadores de incerteza; o teste agora exige explicitamente que o perdedor seja `ERROR`, exit 1, com `REQUEST_UNCERTAIN` ou `CLAIM_UNCONFIRMED`, e que haja exatamente um registro, uma contribuição, uma entry, uma preparação e um journal completos.

**Classificação final:** incerteza legítima + defeito de verificação corrigido; não é falha determinística do contrato; clean-denial/uncertain handling continua não provado. Não houve dupla escrita nem duplicação. O contraprova em novo teste passou (`tests/auth/coop-dd01-budget-lock.test.mjs`, exit 0), e o runner final regenerou o full-cycle com `ok: true`, `lock_gap: ["REQUEST_UNCERTAIN"]`, `clean: true` e `receipts: PREPARED_FOR_VERIFICATION`.

## 6. Verificação final

- Testes focais: agent absence 7/7 `AUTHORITY_DENIED`/exit 0, zero prepare/contribution/journal; budget/lock exit 0; integração 13 linhas/ticks, 2 entries, 0 model/human/rework, status 7/2/1/1/1/1.
- Full-cycle: `ok: true`; parent `d05e9fed9a7cdbad800996c046fd53b02425b1cb`; `lock_gap` atual `["REQUEST_UNCERTAIN"]`; evidência histórica `["CLAIM_UNCONFIRMED"]`; `clean: true`; jobs originais apenas (`c35bff0c44a4`); temporários/processos removidos.
- Artefatos: `review-artifacts/dd01-improvement-v1/full-cycle-improvement.json`, `.md`, `.log` e `manifest.json` regerados; hashes no manifesto. O manifesto do full-cycle tem os hashes dos três artefatos; este relatório e o manifesto de reconciliação serão commitados após a leitura dos hashes finais.
- Limites: não é DD-01 integral; real AI, hosted/Beta/prod, produção econômica e clean-denial não demonstrados; tokens/CPU/memory/billing nulos. Nenhum cronjob temporário foi criado; o original `c35bff0c44a4` não foi renovado, duplicado ou substituído.

## 7. Próximo e publicação

1. Publicar o recebimento de reconciliação na PR #50 (sem merge/deploy).
2. Registrar método, opinião e, se desejado, assinatura das quatro executores na Issue #16 — sem embutir em ENGs e sem duplicação.
3. Avaliação humana final; Hermes não cria gate obrigatório de espera.
4. Contrarrevisão GPT/Sol independente, quando autorizada.

**Assinaturas:** Hermes elabora e verifica este registro. Codex, Muse/TxAI e GPT não foram acionados neste ambiente; não há assinatura a atribuir a mim e não fabrico assinaturas de terceiros. O registro fica com quem as tiver em canal próprio. A comunidade avalia; a decisão final é humana.