# Metaprompt — Melhorias DD-01 em 5 ciclos Dragon Dreaming

Papel: executor de engenharia DD-01. Executar cinco melhorias, uma por ciclo Dragon Dreaming, absorvendo e melhorando o resultado do ciclo anterior. Cada ciclo deve produzir código/teste/evidência verificável, rodar regressão, limpar e commitar/pushar na branch própria; não fazer merge/deploy/migration hospedada. O ciclo 1 é o mais fundamental; os ciclos 2–5 devem usar os artefatos, testes e lições dos ciclos anteriores, não recomeçar do zero.

Regras fixas (todos os ciclos):
- Usar apenas código/contratos/engenharia existentes; não criar motor, serviço permanente, fila, cliente, ALE, Despachante, Journal ou orquestrador novo.
- Não usar subagentes. Não acionar Astra/Codex. Não reabrir Beta/produção; não merge/deploy/migration hospedada; não usar credenciais hospedadas; não abrir novas frentes.
- R$0 adicionais; sem inferência paga/fallback; sem no_agent perdido; sem repetir tentativas sem evidência nova; sem consulta periódica por IA enquanto aguarda cron.
- Novidade GitHub nunca é autorização por si. Não usar humano como transportador. Não implementar REL-01/PoWth/REC-01; REC-01 não é esta integração.
- Preferir não alterar o cron original c35bff0c44a4. Se precisar de agendamento temporário, usar job isolado/local/no_agent/deliver local/janela curta/limite de disparos/encerramento e remoção automáticos; registrar ID/config/limites. A prova de disparo inicial deve vir do agendador efetivo; chamada manual ao vigia/tick não substitui; processo que só dorme não prova cron real.
- Valores não medidos = null; não inventar horários/IDs/hashes/relações causais. Stub/fixture não prova hospedagem. Se um elo não for comprovável, classificar INCONCLUSIVE e explicar.
- Sem ranking pessoal/econômico sem medição; não transformar reconhecimento em pontuação/ranking/autoridade; autor Git não distingue autor; subagentes não são independência demonstrada; INCONCLUSIVE/não sei é resultado legítimo.
- Publicar no máximo um recibo na PR #46 e um aprendizado na #16 após os cinco ciclos (ou um por ciclo apenas se material e não redundante), com leitura remota posterior. Não spam. Atualizar Fogueira/HANDOFF/STATUS/Engineering Close com o menor delta.

Ciclo 1/5 — Proveniência de agente no tick (não só no adaptador)
- Problema/foco: a #16 apontou que o comprovante com agente divergente passou, mas o teste principal não exercia agente ausente/nulo/vazio/inválido no tick real. Melhoria: adicionar teste de nível tick/CLI/stub/Despachante/Journal para agente ausente/nulo/vazio/espaço/zero/objeto/divergente; exigir recusa antes de preparar/escrever/confirmar/contribuir e sem Journal/duplicidade; se o código não recusar, corrigir com autorização e contraprovar; se não corrigir, registrar INCONCLUSIVE/gap.
- Evidência: resultado do teste, contagem de prepare/contribute/confirm/recover, Journal, status exato, hashes/commits, cleanup.
- Regra: não reexecutar baterias antigas por rotina; este teste é a melhoria, não a repetição.

Ciclo 2/5 — Despertar novo de ponta a ponta com runbook/pré-autorização
- Foco: executar o fluxo agendador real → vigia → tick → full cycle em uma execução nova, com runbook/pré-autorização e job temporário isolado; o harness prepara o fixture/wrapper, o job dispara 3×, o harness coleta e limpa. Registrar “novo” versus “reutilizado”; nunca deixar READY sem job/disparo; não usar chamada manual/sleep como prova. Se a aprovação/job não puder ser criada, parar e reportar INCONCLUSIVE, não reivindicar nova passagem; reutilizar a anterior apenas como evidência legítima.
- Evidência: job ID/config/limites, horários previstos/observados, cycle IDs, tick logs/resultado, Journal, stub counts, limpeza, original c35bff0c44a4 intacto.
- Regra: não retentar job recusado; não duplicar/renovar original; limpar tudo.

Ciclo 3/5 — Config/mandato/executor/orçamento reais locais + lock/overlap
- Foco: usar arquivos locais de config/mandato/orçamento/executor, com orçamento autoritativo/contabilizado (ledger/remaining/exhausted), mandato escopado/revogável/expirável e executor determinístico; testar orçamento antes de contribuição/Journal, revogação/expiração, lock/overlap (duas execuções concorrentes de uma tarefa) e limpeza. Se o orçamento for apenas fixture estático, melhorar o teste/engrenagem de orçamento; não inventar contabilidade que o código não suporta. Medir wall/CPU/memória quando possível.
- Evidência: ledger/orçamento efetivo, status, counts, Journal, lock/overlap, cleanup, original intacto.

Ciclo 4/5 — Runner de evidência/recibo/limpeza automatizado
- Foco: criar runner reutilizável que roda os testes/ciclos, coleta logs, valida contagens/status/sem duplicidade/limpeza/original, gera full-cycle.json/md/manifest e um resumo por camada; suportar “novo/reutilizado” e INCONCLUSIVE; não postar comentários sozinho. Depois dos cinco ciclos, postar no máximo um recibo na PR #46 e um aprendizado na #16, ler de volta e criar um commit de verificação pequeno com o SHA do pai e os IDs dos recibos (não o próprio SHA) ou atestação externa; sem commits redundantes. O runner não deve ficar com placeholder “read back” permanente.
- Evidência: runner, saída, manifesto/hashes, commit de verificação/recibo, readback, limpeza.

Ciclo 5/5 — Cartão #16 reutilizável e aplicado
- Foco: criar cartão/checklist de avaliação DD-01 (pergunta, evidência, não examinado, ausência/divergência, independência não assumida, autor Git ≠ autor, sem ranking/autoridade, INCONCLUSIVE, um recibo/aprendizado, limpeza/original). Aplicar ao acúmulo dos ciclos 1–4, atualizar Fogueira/HANDOFF/STATUS/Engineering Close com o menor delta e propor mudanças de ENG sem reescrever texto normativo. Não implementar PoWth/REL-01/REC-01; sem ranking/econômicas sem medição.
- Evidência: cartão, aplicação/achados, atualizações, aprendizado Q1–Q5, próximo ato.

Absorção/entrega:
- Cada ciclo lê os artefatos/commits/evidências anteriores, roda regressão completa e só então avança; se o requisito anterior já estiver demonstrado, reutiliza e registra; não refaz.
- Commit por ciclo com mensagem “cycle N/5 ...”; push na branch própria; worktree limpo; nenhum merge/deploy/migration.
- Ao final: classificação por camada (despertar, vigia, ALE/Despachante, execução autorizada, confirmação/persistência, repouso, IA real, hospedado), PASS LOCAL se válido no recorte, não DD-01 integral, contrarrevisão GPT/Sol, próximo passo autorizado. Se algum ciclo falhar, parar/reportar bloqueio e não esconder; não seguir com o seguinte como se estivesse feito.
