# Metaprompt — Ciclo final DD-01: consolidação única para revisão

Objetivo: transformar as duas candidatas existentes em uma única candidata de revisão, sem merge para main, deploy, migration hospedada ou efeito em Beta/produção. A entrega é uma branch/PR de candidata com os dois conteúdos juntos, evidência/regressão/limpeza/readback e classificação por camada.

Entradas (histórico, não plano operante):
- PR #46, draft, docs MCTC-01: base `main`, head `docs/mctc-01-reconciliacao`, 18.445 adições/0 deleções.
- Branch `hermes/dd01-integrated-wake` @ `7b030d2`: DD-01 5/5 (tick denial, scheduler passage, budget/lock/adapter race, runner/full-cycle, card #16/ENG-12, receipts/readback) e os artefatos/receipts finais.
- Comentários finais: PR #46 `#8174077315`; Issue #16 `#8174077785`; `final-receipts.json`; `full-cycle-improvement.*`; `manifest.json`.
- Não usar o metaprompt de 5 ciclos como plano operante; ele é apenas histórico/entrada. Este metaprompt é o novo plano específico.

Regras fixas:
- R$0 adicionais; no browser; novas frentes de produção/Beta/merge/deploy/migration hospedada/credenciais/serviço permanente/fila/cliente/ALE/Despachante/Journal/orquestrador; subagentes; Astra/Codex; modelos pagos; no_agent perdido; novas chamadas IA para trabalho determinístico.
- Não reescrever normativo; não criar segundo motor/cliente; não implementar REL-01/PoWth/REC-01; não ranking/econômicas sem medição; INCONCLUSIVE/não sei é legítimo; não esconder gaps; não inventar IDs/SHA/relações causais; não deixar placeholder de readback.
- Preferir não alterar o cron original `c35bff0c44a4`; nenhum job temporário novo para este ciclo; se houver, isolar/no_agent/deliver local/janela curta/limite/remoção automática e registrar.
- Merge local na candidata é permitido para juntar; nunca merge para main, nunca deploy/migration hospedada. A PR final é draft; não mesclar.

Passos:
1. Documentar escopo/base/entradas e criar branch de candidata a partir de `origin/main` (ex.: `candidate/dd01-consolidated-20261229`). Trazer o head `docs/mctc-01-reconciliacao` e a branch `hermes/dd01-integrated-wake` @ `7b030d2`; resolver conflitos preservando ambos. Não alterar #46 para ficar com dois candidatos; #46 permanece entrada/histórico.
2. Incluir: docs MCTC-01; DD-01 5/5 (code/tests, runner, full-cycle/manifest, card #16/ENG-12, receipts/readback, final-receipts); este metaprompt; um `CANDIDATURA-UNICA.md`/README explicando o que está incluído/excluído, bases, limites e próximo passo. Não duplicar recibos/aprendizados; #46/#16 continuam sendo o recibo/aprendizado histórico.
3. Verificar: rodar `tools/dd01-full-cycle-runner.mjs` com jobs/receipts finais e `--expect-clean` quando o worktree estiver limpo; rodar os testes focais DD-01; se houver docs/build/lint disponíveis para MCTC-01, rodar esses focais; não repetir baterias antigas sem mudança material; registrar saída/exits/contagens/limpeza. Se um elo não for comprovável, classificar INCONCLUSIVE/gap.
4. Limpar: temp jobs/provas/wrappers/processos; cron original intacto; nenhum job novo; worktree limpo após commit/push; sem segredos; sem credenciais; sem browser/prod/Beta/deploy/migration.
5. Commit/push na branch própria; abrir PR draft `candidate/dd01-consolidated-20261229` com corpo: entradas, o que a candidata única contém/exclui, testes/readback, classificação/gaps, status de contrarrevisão GPT/Sol, próximo ato autorizado. Não postar comentário/recuperação redundante em #46/#16; a PR é a apresentação. Ler de volta branch/PR/commit/SHA/remoto. Criar commit de verificação pequeno com SHA do pai/IDs dos recibos/manifest/hashes (não o próprio SHA) ou atestação externa; ler SHA/remoto final.
6. Classificação por camada (despertar, vigia, ALE/Despachante, execução autorizada, confirmação/persistência, repouso, IA real, hospedado): PASS LOCAL no recorte autorizado; não DD-01 integral; real config/mandato/executor/orçamento, hospedado/Beta/prod e IA/hosted real OUT OF SCOPE/NOT DEMONSTRADO; gap clean-denial/uncertain do perdedor concorrente registrado; contrarrevisão GPT/Sol não obtida neste ambiente (preparar pacote/texto; enviar só com canal/autorização existente); R$0 incremental; próximo ato autorizado.

Evidência: branch/PR/commit/SHA/remoto; diff/arvo; manifest/hashes; saída dos testes/runner; limpeza; leitura de PR/branch; classificação/gaps/limites; contrarrevisão (se houver canal) ou pacote preparado/pendente.

Entrega final: uma candidata única, com o novo metaprompt e o delta consolidado; não duas apresentações. Resposta final com caminho/URL, commit/SHA, readback, o que está incluído/excluído, testes, limpeza, classificação, contrarrevisão/limites e próximo ato.
