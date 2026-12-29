# DD-01 Cycle 2/5 — runbook: new scheduler passage with temporary isolated job

Objetivo: provar a passagem agendador real → vigia → tick → full cycle em uma execução nova, com job temporário isolado, sem usar chamada manual/sleep como prova e sem tocar no job original `c35bff0c44a4`.

Pré-condições:
- Reconciliar `cronjob_manage list`: só `c35bff0c44a4` deve existir; originais/repeats/status sem alteração.
- Ter `tests/auth/coop-dd01-scheduler-passage-harness.mjs`, `dd01_watcher.py`, `coop-dd01-tick.mjs`, `coop-daily-port-stub.mjs` e o teste integrado funcionando.
- Configuração local/sintética: janela 10 min, orçamento `remaining 100 / exhausted false`, uma tarefa elegível, cliente/stub local; sem hospedagem/Beta/prod/credencial/pago.
- Um job temporário isolado, no_agent/deliver local, `every 1m`, `repeat 3`, script wrapper, workdir proof; sem tocar em job original/nenhum outro.

Execução:
1. Iniciar o harness com proof dir dedicado (`cycle2-proof`) em background; esperar `ready.json` com hashes/origin/tickConfig/wrapper.
2. Copiar o wrapper para `~/.hermes/scripts/dd01-cycle2-wrapper.sh` (o cronjob só aceita caminho relativo a esse diretório) e executar `chmod 755`.
3. Criar o job temporário com `cronjob_manage create`: name `DD-01 cycle 2/5 scheduler passage (temporary isolated)`, schedule `every 1m`, repeat 3, script `dd01-cycle2-wrapper.sh`, no_agent true, deliver local, workdir proof. Registrar `job_id`, config/limites e `cronjob-meta.json`.
4. Deixar o harness coletar até 3 tick lines: primeira `RESULT_RECORDED` com contribution; seguintes `NO_ELIGIBLE_TASK` sem contribution. Se não houver job/disparo, não é prova nova; não usar manual/sleep.
5. Ler `evidence.json`/job list: 3 execuções, 1 contribution, 2 silêncios, stub/journal counts, last/repeat/status. Salvar evidência e job readback separados.
6. Limpar: remover job temporário, proof/wrapper/cópia em `.hermes/scripts`, stub/processos; listar novamente e confirmar só `c35bff0c44a4`, intacto, sem renovação/duplicação/remoção.
7. Commitar/push a evidência/readback/runbook na branch; não merge/deploy/migration; atualizar Fogueira/HANDOFF/STATUS/Engineering Close com o menor delta.

Executado (29/12):
- Job `a0465286d4ae`: every 1m, repeat 3/3, no_agent, deliver local, script `dd01-cycle2-wrapper.sh`, workdir `cycle2-proof`.
- Ticks: 03:45:35.891Z `54b5e0ab...` RESULT_RECORDED + contribution `22222222-...-303617b97302`; 03:47:35.787Z `aab616bf...` NO_ELIGIBLE_TASK; 03:49:35.864Z `f0e09377...` NO_ELIGIBLE_TASK. 1 contribution/2 silences.
- Job readback: 3/3, last 2026-12-29T00:49:36.173987-03:00, status ok, enabled false, completed, next null.
- Cleanup: job removido; proof dir e cópia do wrapper removidos; processos remaining []; lista final só com `c35bff0c44a4`, 12/144, last 00:42:55-03, next 00:52:55-03, scheduled/ok. Commit/push do Cycle 2 pendente; branch/remote continuam em f1444b6.
- Classificação: PASS LOCAL NEW SCHEDULER PASSAGE; not DD-01 integral; real AI/hosted OUT OF SCOPE/NOT DEMONSTRATED. Synthetic/fixture client; production config/mandate/executor/budget are Cycle 3.

Falhas/limites:
- Se a criação do job for recusada, é bloqueador: não retentar a mesma job; usar passagem anterior legítima e rotular prior; não reivindicar execução nova.
- Não deixar READY sem job/disparo; não usar chamada manual/sleep; não duplicar/renovar original; não deixar processo/automação temporária.
- Não implementar hospedagem, Beta/prod, agente real, orçamento/mandato/executor reais ou IA real sem autorização/inputs.
- Se a prova falhar, registrar o falha/fix/harness e publicar; não esconder para seguir.
