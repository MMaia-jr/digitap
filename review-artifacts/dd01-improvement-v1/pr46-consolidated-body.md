# Candidata única DD-01 × MCTC-01 — PR draft

- Candidata: `candidate/dd01-consolidated-20261229-v2`
- Base final verificada: `github/hermes/dd01-integrated-wake` @ `7b030d2` (DD-01 5/5)
- Outra entrada: `github/docs/mctc-01-reconciliacao` (PR #46 head, docs MCTC-01)
- Branches originais e PR #46 preservadas; sem merge em `main`, deploy, Beta/prod, migration hospedada ou alteração de cron.
- Commit: `a5bb5f3fe1eaeb619709e51de66e50216fb237ab` (a confirmar/readback).

## O que a candidata única contém
- DD-01 5/5: tick denial, scheduler passage, budget/lock/adapter race, runner/full-cycle/manifest, card #16/ENG-12, receipts/readback, jobs finais, limpeza.
- MCTC-01: `docs/mctc/00-VISAO-MCTC.md`, `01-MISSAO-MCTC.md`, `02-PROMPT-CODEX.md`, docs/propostas históricas e recibos da PR #46.
- `CANDIDATURA-UNICA.md` e `final-consolidation-metaprompt.md`; matriz de preservação; revisão arquitetural de emancipação do DigItap.
- `final-receipts.json`/receipts do ciclo 5; o recibo/aprendizado desta consolidação será registrado em PR #46/Issue #16 após readback.

## Preservação/conflitos
- Package: versão final DD-01 (Next/eslint 16.5.3) por ser a verificada; a PR #46 vinha de 16.5.2 e não adiciona dependências necessárias; sem instalações externas.
- Conflitos normativos não resolvidos por cronologia: conteúdo MCTC-01 permanece nos docs e no recibo/aprendizado #16; sitrep operacional final DD-01; nenhum conteúdo normativo MCTC-01 apagado dos docs.
- Branches originais/PR #46 intactas; ancestralidade/autoria preservadas pelos merges.

## Revisão arquitetural — GitHub como integração externa
- Objetivo: cooperar pelo próprio DigItap; GitHub é integração externa substituível, não autoridade.
- GitHub: versionamento/remote/PR/Issue/recebimentos/coordenação; transitório/versionamento; não autoridade de mandato/execução.
- Nativas: despertar/cron, descoberta de trabalho autorizado, mandatos, comunicação, execução determinística e memória; patrimônio DD-01 já tem watcher/dispatch/Journal/estado; sem novo motor.
- Lacunas reais: UI/API nativa completa para colaboração/cartão/memória não demonstrada; fluxo atual depende de scripts/arquivos/coordenação GitHub; emancipação operacional não provada. Registrar sem antecipar implementação/repetir trabalho.
- Critério futuro: com GitHub indisponível, continuar sonhar/conversar/planejar/aprender/realizar dentro do DigItap; exigirá teste/evidência, não afirmação.
- R$0; sem novas dependências/instalações; sem Astra/Codex; sem merge em main/deploy/migration.

## Verificação/limpeza
- Runner full-cycle com jobs/receipts finais + testes focais necessários; evidências anteriores reutilizadas quando premissas válidas; sem baterias antigas desnecessárias.
- Limpeza: temporários/jobs/provas/processos removidos; cron original intacto; worktree limpo após commit/push; sem segredos/credenciais.
- Classificação: PASS LOCAL no recorte autorizado; não DD-01 integral; emancipação nativa/GitHub indisponível lacuna/INCONCLUSIVE; contrarrevisão GPT/Sol preparada/pendente; sem aprovação declarada.
- Próximo: GPT/Sol assume contrarrevisão independente; depois, emancipação nativa com evidência/limites; usar o próprio DigItap para melhorar o DigItap.

R$0; sem browser/prod/Beta/merge/deploy/migration/credenciais/subagentes/Astra/Codex/cronjob novo.