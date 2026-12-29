# DD-01 — passagem agendador -> vigia -> tick (local)

Base/reconciliação: aa5c6f7 (candidata Astra), 4d7db96 (funcional), 7d3d8f4 (close), 09b9772 (verificação anterior), b226f4b (patch de isolamento/cycle/window), main 95be1f7 (ENGs atualizadas/economia por resultado aceito). Recibo anterior PR #46: 8172145915 (histórico). Este artefato é a contraprova da passagem efetiva agendador -> vigia -> tick, sem refazer as baterias anteriores.

## Escopo e método

- Agendamento real: cronjob temporário isolado `9329fbb4917f` ("DD-01 scheduler passage (temporary isolated)"), every 1m, repeat 3, no_agent, deliver local, script `dd01-scheduler-passage-wrapper.sh`, workdir isolado. O cronjob original `c35bff0c44a4` permaneceu intacto, não modificado/renovado/duplicado; sua agenda normal continuou.
- Vigia real: `dd01_watcher.py` com `DD01_BASE` isolado, `--tick <config> --tick-only`, cycle ID por execução e janela/orçamento no resultado. O tick foi chamado pelo vigia (não pela sessão interativa).
- Fixture: stub HTTP local (127.0.0.1:55165), um mandato sintético válido, uma tarefa elegível preparada antes do disparo, janela 2026-12-29T03:01:22.064Z a 03:11:23.065Z, orçamento remaining 100/exhausted false. O cliente HTTP, o ALE, o Despachante, o executor determinístico, a confirmação e o Journal são os componentes existentes.
- Evidência: `evidence.json` (harness), `inputs/tick.json`, `inputs/wrapper.sh`, `cronjob-meta.json`; hashes do ready/evidence. O harness não chamou o tick; ele preparou o fixture e observou os disparos do cronjob. A sessão interativa preparou o experimento; a janela automática não teve intervenção humana.

## Evidência causal

- Agendamento: job 9329fbb4917f; every 1m; repeat 3; no_agent; deliver local; next_run_at 2026-12-29T00:02:54.466258-03:00; execuções observadas em 00:03:35/36.590Z, 00:05:35/36.442Z e 00:07:35/36.801Z (wrapper/tick); cronjob list after runs: last_run_at 00:07:37.088472-03:00, repeat 3/3, last_status ok, enabled false, state completed, next_run_at null; remoção do job registrada. O cronjob original c35bff0c44a4 permaneceu com last 23:58:55-03, next 00:08:55-03, repeat 8/144, state scheduled, enabled, ok; a lista final após remoção tem apenas esse job.
- Vigia/tick: 3 execuções, 3 cycle IDs correlacionados no watcher log e no wrapper log (9454b9ec-fa97-40e9-9ce7-672db917d37d, 52bbb603-43c6-4a63-9f48-f56b00526a30, b174d301-4d9d-48bd-aa8b-bf5268c13b3b); watcher "tick completed ... exit=0" 3x; wrapper start/end/rc=0 3x (PIDs 38893, 38979, 39056).
- Resultados: primeira execução RESULT_RECORDED com contribution/entryId 22222222-2222-4222-8222-303617b97302, janela 03:01:22.064Z–03:11:23.065Z, mandateId 44444444-4444-4444-8444-444444444444, budget remaining 100/exhausted false. Seguintes: NO_ELIGIBLE_TASK, contribution/entryId null, mesma janela/orçamento.
- Stub/Journal: counts admissions 1, claims 1, contribute=1 para a tarefa, confirm 2, recover 1; entries 1. Journal completed/nativeCooperation com a chave da tarefa e o entryId; writeUncertain false; observedEntryId presente. Não houve duplicação na segunda/terceira execução.
- Modelos/intervenções: 0 chamadas de modelo e 0 intervenções humanas durante os ticks; rework 0; tokens/faturamento/CPU/memória null; R$0 incremental observado. A preparação do fixture/config/mandato e a criação/remoção do agendamento temporário são controle externo, não execução automática.
- Limpeza: job temporário removido; wrapper temporário e proof dir removidos; ps sem processos de teste; lista final de cronjobs só com c35bff0c44a4, intacto/legítimo; sem automações ou processos indevidos.

## Classificação por camada

- Despertar pelo agendador: PASS LOCAL (job real, 3 disparos, IDs/tempos/trigger).
- Passagem pelo vigia: PASS LOCAL (watcher real, base isolada, --tick-only, cycle IDs, janela/orçamento, tick chamado pelo vigia).
- Integração ALE/Despachante: PASS LOCAL (componentes existentes; 1 contribuição, 1 entry, 1 Journal; reuso/bateria anterior preservada).
- Execução determinística autorizada: PASS LOCAL (prepare determinístico, 1 contribuição, 0 modelo, mandato sintético válido, janela/orçamento).
- Confirmação e persistência: PASS LOCAL (stub confirm/recover, Journal completed/nativeCooperation, entryId).
- Retorno ao repouso: PASS LOCAL (segunda/terceira execução NO_ELIGIBLE_TASK sem duplicação/inferência; job temporário 3/3 completed e removido; original intacto).
- Autonomia de uma IA real: OUT OF SCOPE / NÃO DEMONSTRADO.
- Operação hospedada: OUT OF SCOPE / NÃO DEMONSTRADO.

Declaração: PASS LOCAL DO DESPERTAR DETERMINÍSTICO INTEGRADO no recorte autorizado. Não é DD-01 integralmente concluído; autonomia de IA real e operação hospedada ficam fora. Solicita contrarrevisão final do GPT/Sol.

## Aprendizado / Fogueira / Mutirão

- Q1 patrimônio Astra: reuso do tick/cliente/ALE/Despachante/Journal/fixtures/stub/dispatcher, do vigia com run_tick/--tick e da integração local; sem novo motor.
- Q2 sem cognição artificial: o ciclo agendado -> vigia -> tick -> cliente -> ALE -> Despachante -> executor -> contribuição -> confirmação -> Journal -> repouso foi determinístico; 0 modelo/0 humano durante os ticks.
- Q3 intervenção humana dispensada: o disparo/execução local não exigiu intervenção humana na janela; a autoridade/mandato sintético e a preparação do fixture/config permaneceram humanas/externas antes.
- Q4 reutilizável: harness/repro, patch do watcher/tick, evidência/manifesto, classificação por camada e ENG-12/economia por resultado aceito (95be1f7); próxima execução com mandato/config reais quando autorizados.
- Q5 limitação: prova local com mandato sintético/fixture/cliente real; config/mandato/executor/orçamento reais, hospedada/Beta/prod e autonomia de IA real não demonstradas; temporário removido/original intacto; DD-01 não integral.

## Limites e próximo ato

Prova local; não houve credenciais hospedadas, Beta/prod/deploy/merge, Astra/Codex, serviços pagos, REL-01/PoWth/REC-01, novas frentes ou custo adicional. O próximo ato legítimo é config/mandato/executor/orçamento reais e contrarrevisão final GPT/Sol; só então um teste hospedado/externo autorizado. O commit/recibo final será lido remotamente após push/post; este artefato registra o parent/code commit b226f4b e os hashes dos artefatos.
## Remote readback and receipt (final)

- Evidence commit `61a2f956d7461b160b06764abdb97d83754a82cb` on `hermes/dd01-integrated-wake`, read back via `git ls-remote`.
- PR #46 receipt `8172654987` (2026-12-29T03:11:47Z, author `MMaia-jr`); Issue #16 learning `8172655262` (2026-12-29T03:11:48Z, author `MMaia-jr`); both read back by remote API.
- Verification commit `3a13089621d628e1af251df89584aa5b321b2e6d` (records the parent/receipt IDs above) is pushed and read back remotely after this commit; it cannot contain its own SHA. Final SHA/receipt IDs are reported in the final answer/remote.
