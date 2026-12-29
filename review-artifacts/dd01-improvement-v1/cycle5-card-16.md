# Cartão #16 — avaliação reutilizável (DD-01)

## Regras de uso
- O cartão é uma ferramenta de avaliação, não autoridade, tarefa, mandato ou decisão. A decisão humana final é do fundador.
- Status por linha: PASS / PASS LOCAL + GAP / PARTIAL / INCONCLUSIVE / OUT OF SCOPE / BLOCKED / NOT DEMONSTRADO.
- Cada linha exige evidência observada (comando/saída, SHA/artefato, ID/recibos, leitura remota), risco, limite e próxima ação. "PASS" só no escopo demonstrado; nunca avance de PASS LOCAL para hospedado/IA real sem prova.
- Hermes não cria gate obrigatório de espera nem substitui a decisão humana. Se o usuário/num parceiro não responder, registrar pendência e não inventar aprovação.
- Para cada linha: status, evidência, risco, próxima ação; observações de Hermes, agentes, ChatGPT/GPT, Codex/Muse; feedback/estudo; revisão de revisão; ciclo de desenvolvimento 1–4 e desbloqueio.
- Sem ranking, econômicas ou metas sem medição; INCONCLUSIVE/não sei é resultado legítimo; não transformar reconhecimento em pontuação/autoridade.
- Reaplicar após mudança material; preservar negativas/limites; não reescrever normativo; proposta ENG-12, não nova regra.

## Perfil de execução
- Escopo/recorte autorizado; base/commit/tree; componentes existentes vs novos; motor único; sem segundo ALE/Despachante/Journal/client.
- Entrada/saída: tick direto/CLI/hospedado; cliente/fixture/transport; modo no_work/novelty/revoked/expiry/budget.
- Confirmação/recibo/idempotência; Journal/estado; limpeza/processos/jobs; original intacto.

## Autonomia de escopo/autorização
- Autorização humana específica, escopo, prazo, revogação; não confundir mensagem com mandato; decisão humana final.
- Hermes não aciona parceiro/Codex/astral pago para rotina; no caso real, com autorização e cliente legítimo.
- Sem novos custos/fronts/Beta/prod/deploy/merge/migrations sem autorização.

## Comunicação/coerência
- Canal único (PR #46 / Issue #16); comentário não é tarefa/autoridade; recebimento ≠ agência; uma recibo por lote material; sem comentários periódicos.
- Coerência entre STATUS/HANDOFF/artefatos/remote; IDs/SHA/tempos; sem auto-hash circular; verificação não contém seu próprio SHA.

## Limites/segurança
- Seu escopo: local/fixture; AI real/hospedada/Beta/prod fora de escopo/NOT DEMONSTRADO; R$0 incremental; credenciais não publicadas.
- RLS/autoridade/revogação/limpeza; falha segura; sem prazo/estado perdido; não reutilizar concessões revogadas.

## Encerramento/pós-execução
- STOP objetivo/impedimento/budget/ordem; encerramento sem retomada; jobs/provas/temp/processos removidos; original intacto; leitura remota.
- Recibo/learning separado; leitura de volta; commit de verificação pequeno com SHA do pai/IDs dos recibos, não o próprio SHA; sem commits redundantes.

## App/roteamento/telemetria
- App/rota/roteamento; telemetria sem segredo; tokens/CPU/memória/faturamento null se não medidos; sem observar hospedado sem autorização.

## Infra/custo
- R$0 incremental; sem serviço/pago/subagentes/Codex/Astra para rotina; custo/faturamento null ou NÃO MEDIDO; sem ranking econômico sem medição.

## Guardrails/estresse
- Concorrência/lock/overlap; timeout/retry/backoff; incerteza/resume; negativas/revogação/expiração; simulação de falha; sem retry silencioso.
- Teste ausência/divergência/nulo/vazio/zero/objeto; sem preparação/escrita/confirmação indevida; sem duplicidade; sem new motor.

## Aplicado aos ciclos 1–4
| Ciclo | Status | Evidência principal | Limite/gap | Próxima ação |
| --- | --- | --- | --- | --- |
| 1 | PASS LOCAL | agent absence 7/7 clean AUTHORITY_DENIED/exit 0, zero prepare/contribution/journal; integration 1/1 | config/mandato/executor/orçamento reais, hospedado/Beta/prod, IA real não demonstrados | config/mandato autoritativo; contrarrevisão final GPT/Sol |
| 2 | PASS LOCAL NEW | job a0465286d4ae 3/3, 3 ticks, 1 contribution/2 silence, cleanup/original only; prior 9329fbb4917f reutilizado | harness job creation declined; no new scheduler passage; real/hosted novelty not demonstrated | config real; contrarrevisão; no new job without authorization |
| 3 | PASS LOCAL + GAP | budget 2/2 then BUDGET_EXHAUSTED; lock 1/1 no duplicate; adapter/config/state temp race fixed; loser ERROR REQUEST_UNCERTAIN/CLAIM_UNCONFIRMED | clean-denial/uncertain handling not proven; synthetic/fixture; tokens/CPU null | fix/await clean denial; final full-cycle/runner |
| 4 | PASS LOCAL RUNNER | runner runs tests/evidence/jobs/cleanup; full-cycle JSON/MD/manifest/log; jobs original only | interim dirty/receipts pending; final clean/readback/receipts/verification pending | final runner with final jobs/receipts/--expect-clean; post receipt/learning; verification commit |

## Observações e aprendizado #16
- PASS só para a pergunta feita; registrar não examinado; teste ausência/divergência; subagentes não são independência; autor Git ≠ autor; INCONCLUSIVE/não sei legítimo; sem ranking/econômicas sem medição.
- Não implementar REL-01/PoWth/REC-01; não acionar IA para trabalho determinístico; não duplicar cron; não converter comentário em tarefa/autoridade.

## Revisão humana/feedback
- O fundador revisa/status; feedback/estudo/revisão de revisão entram no próximo ciclo; decisão humana final; Hermes não cria gate de espera.
- Próximo ato: config/mandato/executor/orçamento reais; contrarrevisão final GPT/Sol (pendente neste ambiente); só então teste real/hosted autorizado.

## Classificação
- PASS LOCAL no recorte autorizado (Cycles 1–4); not DD-01 integral; real AI/hosted OUT OF SCOPE/NOT DEMONSTRATED; concurrent-loser clean-denial gap recorded; contrarrevisão GPT/Sol not obtained in this environment.
- Artefatos: `cycle5-evaluation-card.json` (structured), este MD; runner `tools/dd01-full-cycle-runner.mjs`; full-cycle `full-cycle-improvement.json`/md/manifest.
