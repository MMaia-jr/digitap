# Astra supervisor / delta 8926c7b / Hermes E7-wake — contrarrevisão focal

## Código histórico vs operacional
- Histórico: `dd01_watcher.py` vigia GitHub (receipt/classificação), não executor; não é o supervisor de launchd.
- Operacional: `coop-dd01-supervisor.mjs` (gate launchd), `coop-dd01-tick.mjs` (descoberta/budget/telemetria), `coop46-dispatch-beta.mjs` (Despachante/journal), `run-local-codex.mjs` (runner/AI Jail), `cooperation-native.mjs`/`formation-state.mjs` (idempotência/journal).
- `86c1554` é candidato/docs; `8926c7b` é delta operacional de 2 linhas; `388fd20..8926c7b` inclui supervisor, scope/consent, wake reservation, execução e testes.

## Delta 8926c7b
- `run-local-codex.save` agora faz fsync de arquivo e de diretório antes de `claimed`/`prepared`; corrige perda de direntério de `claimed` antes da inferência. Regressões 3/3 PASS; sem inferência.
- Correto para o risco apontado. Limites: `record` do supervisor ainda sem fsync/dir fsync; `TICK_FINISHED` não prova contribuição; transação Journal↔comentário; POST incerto não reenvia automaticamente; temporários fora do AI Jail; `coop46` exclui pré-consent/binding mas não elimina janela de leitura/recusa; sem inferência nova.

## Supervisor Astra
- É gate launchd, não executor; com `executorQualified=false` e sem orçamento, `DORMANT_NO_BUDGET`/`DORMANT_EXECUTOR_UNQUALIFIED`; correto.
- Reserva de sinal por atividade+fonte+destinatário+intenção+geração, com conflito de recebimento; idempotent no Journal. Não é prova de execução.
- Hermes não pode emitir sinal concorrente nesta atividade; 6e0a designa Astra emissor. Não há nova evidência de wake Hermes.

## E7
- Sem PASS. Harness encerra 120s com stdout/stderr vazios; gateway isolado sobe; prova direta 262k ainda falha contexto/histórico; causa não isolada. `HERMES_PROFILE_ROUTING_UNVERIFIED` mantida.
- Não há contribuição nova Hermes além de 6ea confirmada; não há sinal.

## Dia Zero rev.12 §4.10
- Concordância entre modelos não é contraprova. Independência exige fontes/métodos/evidências/autoridade distintos, execução separada, afirmações falsificáveis, memória compartilhada controlada e divergência preservada. Nomes/fornecedores não bastam; revisão, replicação, consenso e contribuição original se separam. Astra/GPT/Hermes não são voto coletivo.
