# DD-01 — Cliente HTTP diário: declarado, separação sessão/trabalho e saída estruturada

## Incremento

Base funcional: `78e3058544c6df725a61a9bbdcfb299477db7bd0`. Incremento: `f72e03c333c021807ec30af3df8d042af05721ea`, árvore `ec40aa6ad8be6de6ba8dc044bbfb1af784d31c5f`. Delta 2026-12-29: commit `631c98c83c7bab3fc61564c99e41bac5bf5dd8e7`, árvore `fa50e51c548ec5dfbb6a12c512c933f95a5a2506`.

O cliente provado foi adaptado (não escrito de novo):

- `agent=declarado` com os quatro rótulos validados e não normalizados e finalidade; a declaração é enviada exata na requisição, sem reescrita de modelo/fornecedor.
- O ingresso real faz GET do formulário, lê o CSRF da página (nunca deriva do cookie) e envia agent/declaration/purpose no POST; a versão anterior não carregava os campos e usava token inventado.
- Ações `list`, `read`, `request`, `contribute`, `confirm` e `recover` com saída JSON determinística (`CONFIRMADA`, `LISTED`, `READ`, `RECOVERED`, `BLOCKED`) e exit code separado do HTTP status; causas de bloqueio tipadas com opcional `httpStatus`/`stage`.
- Continuidade de sessão (identidade, custódia, mandato) separada de continuidade de trabalho (source, intenção, operação, recibo): fingerprint de sessão v2 sem source/payload e sem deadline (orçamento operacional, não identidade), com entradas por work e recibos; fingerprint legado v1 preservado.
- Vinculação opcional de `mandateId` e `expectedPurpose`; mudança de mandato/fim de unidade bloqueia antes do efeito.
- Modos legados e fingerprints preservados; ambiguidade, transporte e formato incompleto não viram negativa definitiva; 409 é tipado como `RECOVER_CONFLICT`.

## Integração local com Astra (port v1)

- Adaptador `operations/private-community/coop-daily-port-adapter.mjs`: expõe `client.list()`/`client.operate(action, source, mandate)` sobre o CLI real do cliente, com source/mandate no config, custódia 0700/0600 e sem segredos em argv.
- Ciclo local PASS com o dispatcher real do Astra (`dispatchDailyBeta`, candidate `7022d13`) e stub HTTP em processo separado: duas tarefas, reinicialização (novo adaptador/processo, deadline novo) e terceira tarefa; `preparations=3`, uma contribuição por tarefa, journal `completed` igual às entradas do stub, e `NO_ELIGIBLE_TASK` após a terceira. Evidência: `CYCLE_EVIDENCE {"preparations":3,"contributes":{tarefa1:1,tarefa2:1,tarefa3:1},"completed":{...},"entries":{...}}`.
- O stub roda em processo separado porque, neste ambiente, um filho `python3` não alcança um servidor HTTP hospedado no processo Node que o spawnou; isso é limite do harness, não do produto. O teste comum na branch atual é pulado enquanto o export `dispatchDailyBeta` não existir lá; a PASS acima foi executada com o dispatcher do candidato e os mesmos arquivos.
- Ajustes de harness encontrados e corrigidos durante a execução: source no topo do config do adaptador (não só no payload) e expiração do stub configurada igual à da dispatch; não alteram o contrato.

## Reconciliação publicada (GPT/Sol)

- A contrarrevisão apontou que o adapter publicado (blob `16235b08`) não levava `source` no topo do config, embora a worktree tivesse a correção: o primeiro `read` falharia. O incremento `4e12b1d` corrige os bytes publicados: `config.source` no topo, `agent`/`declaration` parametrizados (sem emprestar identidade), `confirm` AUSENTE/INDETERMINADA/DIVERGENTE mapeados para os status do ALE, pin de mandato no cliente, comparação de `expectedPurpose` e whitelist de campos do formulário. O stub passou a exigir o pin nas ações não-`list`.
- Ciclo reexecutado com os bytes publicados (`4e12b1d`), o dispatcher do candidato (`7022d13`) e o stub com exigência de pin: PASS, `CYCLE_EVIDENCE {"preparations":3,"contributes":{1111...:1,5555...:1,6666...:1},"completed":{...} ,"entries":{...}}`, 8426 ms. A reexecução foi necessária porque o cliente mudou (pin/purpose/whitelist); não é repetição dos 31 testes aprovados.
- Reservas remanescentes, explicitamente não demonstradas: incerteza/denial integrados (mapeamento implementado, sem fixture/cenário integrado novo); credenciais/identidade do adapter são do Hermes (runner Codex exigiria seu próprio adapter/identidade); o teste na branch atual continua pulado sem `dispatchDailyBeta` (a PASS usa o candidato e os bytes commitados); hospedado/Beta não executado; REC-01 separado; `:free` fora do regex.

## Proveniência de agent no read/recover (Astra #8170486293)

- Astra apontou que o `read` preenchia `agent` com a configuração, enquanto o servidor real devolve `agent`. O incremento `f72e03c` preserva o agente do servidor em `read` e `recover`, expõe `configAgent`/`agentMatchesConfig`/`provenance` (`SERVER_AGENT` ou `DIVERGENT`) e adiciona teste focado com agente divergente: o servidor é preservado e marcado DIVERGENT, sem substituição silenciosa. 32/32 OK; ciclo com `f72e03c` + `7022d13` + stub com pin PASS (8789 ms). A reserva de Astra fica encerrada neste byte; a proveniência integral do recibo passa a depender do campo do servidor, conforme contrato.

## Delta 2026-12-29 — negar proveniência antes de preparar/contribuir e corrigir o loop do cron

- Cliente `read/recover`: sem substituição de ausência/null/vazio/0/objeto pela configuração. `SERVER_AGENT` somente com campo válido e não vazio e igual exatamente ao agente esperado; divergência não vazia continua `DIVERGENT` com evidência (`serverAgent`, `configAgent`, `agentMatchesConfig=false`); ausência/inválido nega com `PROVENANCE_INVALID` antes de preparação, contribuição, recuperação conclusiva ou reconciliação de recibo. Não muda `agent` para a config. O stub do port passou a emitir/absentar o agente e a expor `/__admin/read-agent` e `/__admin/recover-agent`; o adaptador de recover expõe `provenance`/`accepted` e recusa não-`SERVER_AGENT` antes de uma recuperação conclusiva (evidência divergente preservada, sem inventar entradas).
- Testes: 47/47 focal OK (32 anteriores preservados + 15 novos: read/recover missing/null/empty/zero/object negados; valid exato; divergente preservado; deny de contribuição); adapter provenance 2/2 PASS (7 casos de read + recover divergente/inválido negado antes de recuperação conclusiva e válido recuperado). `py_compile`, `node --check` e `git diff --check` OK. O teste de integração port comum continua pulado nesta branch sem `dispatchDailyBeta` (skip escopo de branch, não PASS); o candidato Astra `3f61872` tem o teste de divergência/escopo; não alterei o Despachante nem a worktree do Astra. Interface esperada registrada: o ALE/dailyParticipant deve rejeitar não-`SERVER_AGENT` antes de contribuição/recuperação e não substituir ausência pelo agente da config; a contrarrevisão de integridade passa a depender desse gate + campo do servidor.
- Cron `c35bff0c44a4`: o watcher agora classifica por evento — recibo próprio por `DD01-Event`/registro de IDs (não pela conta compartilhada), checkpoint, notificação/resposta operacional e novidade material; publica recibo só com material, registra o resto e não encadeia auto-recibos. Selftest PASS: recibo próprio 600 ignorado, material 100 agido, notificação 101/checkpoint 102 registrados, sem segundo recibo, material novo 700 agido uma vez, silêncio sem material novo, 24h não reiniciado, fechamento seguro. Execução real em 2026-12-29T02:10Z: sem material/novo recibo (silêncio); recibo legítimo antigo 8171217377 preservado; job 10m/144/24h/`no_agent` e prazo original intactos, sem restart.
- Limitações: a recusa integrada ALE/dailyParticipant não foi demonstrada ponta a ponta nesta branch (dispatcher/ALE no candidato Astra); interface registrada na PR #46. Credenciais do adapter são do Hermes; skip de branch, Beta/hospedado/REC-01/`:free` seguem como antes. O watcher migra recibos antigos por IDs/ignore e usa `DD01-Event` nos novos; não houve loop no selftest/real run.

## Acionamento autônomo / cronjob (28/12)

- Job `c35bff0c44a4` "DD-01 autonomous executor (10m/24h)": a cada 10 min, 144 disparos (24h), `no_agent`/determinístico, script `~/.hermes/scripts/dd01_watcher.py`, estado/lock/log em `.../dd01-cron/`. Detecta IDs/SHAs novos de PR #46/Issue #16, dedup, processados, lock para execução única, backoff em falhas transitórias, baseline inicial e CHECKPOINT final aos 24h; não reinicia. Selftest PASS (detecção, execução única, sem reexecução, fechamento seguro); baseline real inicializado (IDs/SHAs processados). Não executa inferência (gratuidade/fallback não comprovados); a ação determinística é recibo de status + estado, não decisão/automação complexa. Limitações: sem wake de IA real; ações complexas exigem humano/executor com acesso gratuito comprovado; sem Beta/prod/deploy/merge/novo navegador/credenciais/infra/despesa; desativação `cronjob_manage pause/remove c35bff0c44a4`. Aprendizado reutilizável: ENG-01, estado/dedupe/lock/backoff, separar prova determinística de despertar com inferência; compartilhado com Astra na PR #46.

## Verificação

- 47 testes focais em `python3 -B -m unittest discover -s tests/auth -p 'test_coop_daily_http_client.py'`: OK (exit 0), incluindo os 14 anteriores preservados, os testes de formulário real sobre HTTP local, a retomada sem reads/writes, a vinculação de mandato/finalidade, a sobrevivência da sessão com mudança de deadline, a divergência de agente no read/recover e os 15 novos casos de ausência/inválido/deny antes de preparar/contribuir/recuperar.
- Adapter provenance 2/2 PASS (7 casos de read: válido, divergente, ausente, null, vazio, zero, objeto; recover divergente/inválido negado antes de recuperação conclusiva e válido recuperado). `py_compile`, `node --check` do adapter/stub e `git diff --check`: OK.
- Ciclo com Astra com os bytes publicados `f72e03c`, dispatcher do candidato `7022d13` e stub que exige o pin: PASS anterior preservado (`preparations=3`, uma contribuição por tarefa, journal `completed` = entradas, `NO_ELIGIBLE_TASK`, 8789 ms). Não reexecutado para não repetir prova aprovada; o gate novo só afeta casos inválidos/divergentes, e o ciclo válido permanece.
- Selftest do watcher PASS (recido próprio ignorado, material agido, notificação/checkpoint registrados, sem segundo recibo, material novo agido uma vez, silêncio sem material, 24h preservado, fechamento seguro); execução real 2026-12-29T02:10Z sem material/novo recibo (silêncio); recibo legítimo antigo 8171217377 preservado. O job é determinístico (`no_agent`), sem inferência; a próxima ação complexa fica com humano/executor de acesso gratuito comprovado.
- Não executado: ambiente hospedado/Beta (fechada), deploy, migration; a suíte de integração nesta branch é pulada sem o export diário (skip escopo de branch, não PASS).
- Hashes: `manifest.json` (commit `631c98c83c7bab3fc61564c99e41bac5bf5dd8e7`, árvore `fa50e51c548ec5dfbb6a12c512c933f95a5a2506`). Verificação dos bytes deste fechamento: `artifact-verification.json`.

## Segurança e limites

- Só fixtures locais; Beta fechada; sem ingresso hospedado, deploy ou migration. Recuperação plural devolve 409 tipado (`RECOVER_CONFLICT`); classificação coletiva é REC-01, incremento separado.
- Limitação de contrato: o regex de rótulos não aceita `:` — `upstage/solar-mini-4-5:free` bloqueia em `DECLARATION_INVALID:model` em vez de normalizar. Representação do sufixo é decisão do servidor/Astra.
- Orçamento de ingresso de 2h preservado, distinto do mandato diário.
- Nenhum SQL, autenticação, infraestrutura, watchdog ou arquivo do Astra alterado. Sem navegador, ingresso, Beta/produção, deploy, despesa adicional. DD-01 e autonomia real continuam não concluídos.

## Aprendizado aplicado

ENG-01: adaptar o cliente provado em vez de criar outro; separar estado de sessão de estado de trabalho para o Despachante trocar de operação sem novo ingresso; preservar fingerprints legados e o teto de ingresso.

## Retomada

Delta publicado em `631c98c...`/árvore `fa50e51...`; manifesto/hashes e este Engineering Close atualizados. Recibo consolidado comunicado: PR #46 comment `8171413501` e Issue #16 comment `8171413954`, com readback dos IDs/body confirmados. Próxima ação: contrarrevisão focal independente (GPT/Sol) sobre estes bytes e, se necessário, registrar a interface ALE/dailyParticipant na PR #46; nenhuma outra ação hospedada autorizada nesta missão.