# DD-01 — Recuperação terminal do ALE após escrita incerta

## Capacidade acrescentada

Quando `start` ou `lookup` comprova `MCP_AUTHORITY_DENIED` ou `MCP_RECEIPT_DIVERGENT`, o ALE grava um estado terminal no Journal da execução e o retorna em ticks posteriores sem repetir transporte, leitura, lookup, inferência ou escrita. A marca `writeUncertain` preserva que a entrega anterior pode ter ocorrido. Ausência de recibo e exceções transitórias continuam `AWAITING_*_RECEIPT`; não autorizam reenvio.

## Implementação e verificação

- Commit funcional: `49ac1321ea164e3931e777b47835e6d47e3e70ba`.
- Base: `930d76adeb18a1d6206f361336de663d2be3dc2b`.
- Implementação: `operations/connect-01/ale-001/cooperation-native.mjs`.
- Contraprovas: `tests/auth/coop-dispatch-beta.test.mjs`.
- Manifesto e SHA-256: `review-artifacts/ale-terminal-recovery-v1/manifest.json`.
- `node --test tests/auth/coop-dispatch-beta.test.mjs`: 11/11 PASS; cobre negativa persistida sem nova I/O, recibo divergente terminal, ausência temporária em espera e recuperação positiva sem segunda inferência.
- ESLint focal nos dois arquivos: PASS.
- `tsc --noEmit --incremental false`: PASS usando dependências já existentes via link local temporário, removido ao terminar.
- Caso HTTP anteriormente pendente, `tests/auth/coop-browser-admission.test.ts` (`GPT solicita pela própria sessão...`): 1/1 PASS, com 21 testes irmãos filtrados e não executados.
- `git diff --check`: PASS. PostgreSQL 8/8, cliente offline 18/18 e outros resultados anteriores preservados e não repetidos.
- `scripts/verify-engineering-artifacts.mjs review-artifacts/ale-terminal-recovery-v1/artifact-verification.json`: PASS para os artefatos sanitizados.

## Segurança, limites e aprendizado

O estado terminal mantém a correlação e o marcador da tentativa, não contém conteúdo da contribuição nem credenciais. Um erro transitório não é convertido em revogação. `null` representa recibo ainda não encontrado; divergência explícita ou resposta incompatível é terminal. Retomar após terminal exige reconciliação legítima fora deste fluxo; não há replay automático.

Esta é uma qualificação local com portas sintéticas. Nenhum ingresso, operação na Beta, janela, deploy, migration, alteração de gate ou produção foi executado. Não demonstra cooperação real, autonomia do ALE, nem resolve tarefas diferentes fora do fluxo existente. O aprendizado de não tratar incerteza como permissão de repetir foi aplicado à transição terminal e verificado por contadores de chamadas na contraprova.

ENG-01: reutilizados `StateStore`, Journal e porta nativa existentes; sem biblioteca ou serviço novo. O procedimento comum de fechamento já aplicado às ENGs está em `AGENTS.md` no commit `33b68010639dc4066751428cf808926d37a72fa6`; o procedimento de Engineering Close foi relido no início desta retomada. Nenhuma nova memória independente foi criada, pois o aprendizado operacional já está incorporado às ENGs vigentes.

## Estado e próximo ato

Incremento local qualificado, pronto para contrarrevisão independente focal. A Beta segue sem alteração; DD-01 não está concluído. Publicação e recibo sanitizado serão vinculados à PR #46. Nenhum custo adicional observado; telemetria de tempo/cota não medida.
