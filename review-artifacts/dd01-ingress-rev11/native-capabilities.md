# Hermes — capacidades nativas e reconciliação (8235873257)

Versão instalada: `Hermes Agent vunknown (2026.9.24)`, Python 3.14.9, install `/private/tmp/dd01-hermes-jail-install`.
Não atualizei nem alterei configuração compartilhada. Gateway host PID 19052 ativo; webhook platform desabilitado; cron sem jobs.

## Matriz oficial

| Capacidade | Disponível | Arquivo/CLI | Evidência |
|---|---|---|---|
| Gateway | sim, rodando | `hermes gateway run/status/list` | PID 19052; profiles multiplexados |
| Webhooks dinâmicos | CLI/sim, plataforma desabilitada | `hermes webhook subscribe/list/test/pending/flush` | `hermes_cli/subcommands/webhook.py`; `gateway/platforms/webhook.py` |
| Autorização de sessão | sim | `gateway/session_authority.py`, `webhook_ingress.py` | rota `/p/<profile>/webhooks/<name>`, HMAC/Svix/Standard, admission/finalização |
| Cron | CLI/sim, zero jobs | `hermes cron list/create/run/tick/...` | `cron/scheduler.py`; `hermes cron list` vazio |
| Disparo por evento | sim via webhook/cron | webhook → agente ou `--cron-job`; batch/coalesce | `gateway/platforms/webhook.py`; `--route-profile`, `--cron-job`, `--deliver-only`, `--batch-*` |

Webhook aceita assinatura HMAC/Svix/Standard/GitHub/GitLab/Linear, rotina por perfil, entrega direta sem LLM (`--deliver-only`), disparo de job cron existente e batching. Cron aceita `--workdir`, `--model`, `--provider`, `--script`, `--no-agent`, `--monitor-script`, `--continuity`, `--paused`. O evento identifica possibilidade; a demanda/authoridade permanece no DigItap/ALE.

## Reconciliação ALE/Despachante/Dia Zero

- `coop46-dispatch-beta.mjs` é o tick vigia→ALE→Codex: seleciona tarefa, usa cookie do cliente, checa autoridade/escopo e registra conclusão; `cooperation-native.mjs` é o port nativo. O webhook/cron deve apenas disparar o adaptador ALE, não injetar payload privado do DigItap no prompt nem substituir o cliente/custódia.
- O webhook oficial é o mecanismo de ativação; o cron é o mecanismo de janela/recorrência; o ALE/Despachante mantém escolha de tarefa, autoridade e confirmação. Não criar segundo orquestrador.
- Dia Zero rev. 11 §4.8–4.9: preparação local, não abertura contínua; guarda/gate intactos; não declarar despertar sem recibo real.
- OpenClaw `docs/automation/cron-jobs.md` é referência de wake/repouso, não runtime a instalar.

## E7

Não há PASS. Impedimento observado: harness encerra `120` com `stdout/stderr` vazios e sem proof; gateway isolado sobe (PID 23325/23012, served profiles `default` + `dd01-cycle...`), mas a sessão de chat não completa; prova direta com tag 262k ainda falha `conversation has grown too long`. A causa raiz não está isolada entre timeout/budget/roteamento/contexto; não há evidência material de perfil/sessão/cwd isolados. `HERMES_PROFILE_ROUTING_UNVERIFIED` mantida. Sem inferência nova sem orçamento/mandato/autoridade operacional.

## Integração Astra

`c5e8d2c` foi revisado (refatoração simplificada do cliente, 251 linhas; não sobreposta nem reaplicada). `550b281` permanece; candidato `6904319` revisado por stat/docs. Sem overlap de worktree e sem refazer correção do cliente.
