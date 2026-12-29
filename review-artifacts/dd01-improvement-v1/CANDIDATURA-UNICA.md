# Candidata única DD-01 × MCTC-01 — 29/12/2026

## Base/ancestralidade
- Branch de candidata: `candidate/dd01-consolidated-20261229-v2`.
- Base final verificada: `github/hermes/dd01-integrated-wake` @ `7b030d2` (DD-01 5/5).
- Outra entrada: `github/docs/mctc-01-reconciliacao` (PR #46 head, docs MCTC-01).
- Branches originais e PR #46 preservadas; não houve merge para `main`, deploy, Beta/prod, migration hospedada nem alteração de cron.
- A base é a versão final verificada das 5 melhorias, para preservar a ancestralidade/autoria e evitar reintroduzir deltas antigos do `main`; a PR #46 é a outra candidata.

## Preservação/conflitos
- DD-01 final: C1–C5, runner/full-cycle/manifest, card #16/ENG-12, receipts/readback, `final-receipts.json`, jobs finais, limpeza.
- MCTC-01: `docs/mctc/00-VISAO-MCTC.md`, `01-MISSAO-MCTC.md`, `02-PROMPT-CODEX.md`, docs/propostas históricas e recibos da PR #46.
- Conflitos de `package.json`/`package-lock.json`: aprovada a versão final DD-01 (Next/eslint 16.5.3) porque é a verificada; a PR #46 vinha de 16.5.2 e não adiciona dependências necessárias; sem instalações externas.
- Conflitos de `AGENTS.md`/`sitrep/HANDOFF.md`/`sitrep/STATUS_REPORT.md`: não se resolveu por cronologia simples. O conteúdo normativo/decisivo do MCTC-01 permanece nos docs e no recibo/aprendizado da PR #46; a versão final DD-01 fica no sitrep operacional. A matriz abaixo registra o que foi preservado e onde.
- `sitrep/HANDOFF.md`/STATUS: versão final DD-01 mantida como status operacional; o histórico/reconciliação MCTC-01 fica nos docs da PR #46 e no recibo/aprendizado #16. Nenhum conteúdo normativo MCTC-01 foi apagado dos docs.
- Este arquivo e o `final-consolidation-metaprompt.md` são o plano/entrega desta consolidação; o metaprompt de 5 ciclos é só histórico.

## Revisão arquitetural — emancipação do DigItap
Diretriz: o objetivo não é uma equipe que coopera pelo GitHub, mas pelo próprio DigItap, usando GitHub quando a realização exigir engenharia de software. O GitHub é integração externa substituível, não autoridade sobre a cooperação.

- Dependências atuais do GitHub: versionamento/remote/histórico, PR/Issue/recebimentos/coordinação de revisão; integrações transitórias desta consolidação; não são autoridade de mandato/execução.
- Capacidades nativas a preservar: despertar/cron, descoberta de trabalho autorizado, mandatos, comunicação, execução determinística e memória (sitrep/Journal/estado no DD-01). O patrimônio já tem watcher/dispatch/Journal/estado; não construir novo motor.
- Lacunas reais: evidência de UI/API nativa completa para a colaboração/cartão/memória; o fluxo atual depende de scripts/arquivos e coordenação GitHub; a emancipação operacional não está provada. Registrar sem antecipar implementação/repetir trabalho.
- Critério de sucesso futuro: mesmo com GitHub indisponível, sonhar, conversar, planejar, aprender e realizar dentro do DigItap. Verificação futura exigirá teste/evidência, não afirmação.
- R$0; sem novas dependências/instalações; sem acionar Astra/Codex; sem merge em main/deploy/migration.

## Verificação/limpeza
- Runner full-cycle com jobs/receipts finais e testes focais necessários à composição/efeitos; evidências anteriores reutilizadas quando premissas válidas; sem baterias antigas desnecessárias.
- Limpeza: jobs/proofs/wrappers/processos temporários removidos; cron original intacto; worktree limpo após commit/push; sem segredos/credenciais.
- Classificação: PASS LOCAL no recorte autorizado; não DD-01 integral; emancipação nativa/GitHub indisponível ainda é lacuna/INCONCLUSIVE; contrarrevisão GPT/Sol preparada/pendente; sem aprovação declarada.
- Recibo/aprendizado: PR #46 e Issue #16, após PR draft/readback; sem duplicar documentação desnecessária.
- Próximo: GPT/Sol assume a contrarrevisão independente; depois, emancipação nativa com evidência/limites; usar o próprio DigItap para melhorar o DigItap.
