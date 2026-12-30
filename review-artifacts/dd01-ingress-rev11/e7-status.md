# E7 — harness Hermes sob AI Jail (local)

Data: 30/12/2026. Janela hospedada expirada; trabalho somente local. Sem claim hospedado, deploy, migration, gate, custo ou inferência paga.

## Estado

- O hang do probe anterior foi eliminado: o harness passou de `spawnSync` sem resposta para `ETIMEDOUT`/saída explícita; não há mais bloqueio silencioso.
- O harness não copia mais `~/.hermes` inteiro (copiação massiva com dereference trava); cria perfil mínimo e roda `sandbox-exec`.
- Resultado atual: **exit 1**, sem inferência: `Hermes couldn't start the model connection: Gateway could not start: the gateway exited with status 1 before it could serve`.
- `HOME=/private/tmp/dd01-hermes-jail-home` ainda resolve config/perfil para `/Users/alexandrechagasleaocryptoboy/.hermes/...`; o perfil mínimo custom/fake não é usado. O perfil real aponta para `ollama`/gateway, não para o fake server local.
- Portanto, **AI Jail não está comprovado**; não há execução Hermes, `HERMES_PROFILE_ROUTING_UNVERIFIED` permanece, e não se retirou guardia.

## Cliente

- `05e8271` (base `d79d326`): `coop-daily-http-client.py` + `test_coop_session_marker.py`.
- 3 testes focais PASS: novo sem marcador/persistência antes do POST; 404→mesma chave com uma única request; estados `approved/claimed/sending/done` preservados e ID diferente rejeitado sem nova request.
- Isso qualifica os caminhos afetados do delta; não qualifica execução sob AI Jail.

## Impedimento concreto

Hermes 1.1.2 neste ambiente não honra `HOME`/perfil isolado no harness; resolve perfil/gateway do host e falha antes do modelo. É um bloqueio de startup/configuração do harness, não resultado de segurança. Sem corrigir esse desvio, não há prova de execução sob AI Jail; não declarar acionamento/contribuição/repouso.


## Diagnóstico de gateway (19:xx)

- Host profile `dd01-cycle-.../config.yaml`: `provider: ollama`, model `qwen2.5-coder:3b`, base `http://127.0.0.1:11434/v1`; log mostra `ValueError: Model qwen2.5-coder:3b has a context window of 32,768 tokens, below the minimum 64,000 required by Hermes Agent`. O gateway falha antes do modelo.
- Harness com perfil isolado fake custom/base local: não escolhe/configura o perfil isolado de forma estável e regride para hang/timeout; com host profile, falha no gateway/contexto. O problema é seleção/startup de perfil e contexto mínimo, não o probe.
- Não há AI Jail comprovado; `HERMES_PROFILE_ROUTING_UNVERIFIED` mantida. Não corrigi configuração de host/contexto sem autorização e sem liberar guardia.
