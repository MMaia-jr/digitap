# Gatilho operacional exato — estado e impedimento

O gatilho correto é o que já existe no caminho nativo:

`cron (desperta o vigia) → vigia existente (leitura autenticada sob mandato próprio) → coop-dd01-tick → client.list() → ALE/Despachante → preparador cognitivo → Journal → contribuição → recuperação → repouso`

A demanda elegível é a tarefa pendente emitida por outra identidade autorizada na atividade Cuidar de Nós e devolvida por `client.list()` sob o mandato do vigia. Um comentário de GitHub não é demanda nativa nem concessão de autoridade. O vigia GitHub só pode receber engenharia; ele não deve ser promovido a fonte de tarefa.

## O que já existe e está ligado

- `coop-dd01-tick.mjs` descobre tarefas apenas por `client.list()` sob mandato; um `revokeFile` transforma a leitura em `AUTHORITY_DENIED`.
- `coop46-dispatch-beta.mjs` seleciona a fonte, valida participante/mandato/escopo, reserva com `store.lease()` e usa ALE/Journal; não aceita token/arquivo de GitHub como autoridade.
- `dd01_cognitive-prepare.mjs` valida identidade, atividade, tempo, perfil/custódia, orçamento e guarda de roteamento.
- O vigia `dd01_watcher.py` já aceita `--tick <config>` e `--tick-only`; isso é o ponto de acionamento sem criar vigilância nova.
- O harness `tests/auth/coop-dispatch-launchd.test.mjs` prova OS→vigia→tick→Despachante com executor determinístico e sem modelo; não prova demanda nativa nem cognição.

## Por que não está armado agora

1. Não há `daily-dispatch.json` legítimo com mandato vigente, participante Hermes e atividade Cuidar de Nós nesta retomada.
2. O estado do vigia está `closed=true` e não há configuração de tick nativa carregada.
3. O cron do Hermes não tem jobs; o launch agent de follow-up da PR é de engenharia e não é fonte de demanda.
4. O guard `HERMES_PROFILE_ROUTING_UNVERIFIED` continua bloqueando execução Hermes até prova de roteamento/isolamento efetivo; não há mock/aprovação fixa.
5. Não há mandato hospedado legítimo nem gate/deployment autorizado para os novos bytes.

Portanto o gatilho está **definido e composto**, mas não armado com demanda/mandato/orçamento reais. Não houve execução, e a ativação bidirecional não pode ser declarada. O caminho inverso para a retomada do Astra permanece preparado pelo mesmo tick/Despachante quando houver mandato e executor elegível.