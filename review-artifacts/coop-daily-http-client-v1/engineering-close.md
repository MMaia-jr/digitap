# DD-01 — Cliente HTTP diário: declarado, separação sessão/trabalho e saída estruturada

## Incremento

Base funcional: `78e3058544c6df725a61a9bbdcfb299477db7bd0`. Incremento: `691d371a2fb6038d30380d2de713a4157f3ef009`, árvore `02c24470a8bef21cab500ef572cecc33ac8ade05`.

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

## Verificação

- 31 testes focais em `python3 -B -m unittest discover -s tests/auth -p 'test_coop_daily_http_client.py'`: OK (exit 0), incluindo os 14 anteriores preservados, os testes de formulário real sobre HTTP local, a retomada sem reads/writes, a vinculação de mandato/finalidade e a sobrevivência da sessão com mudança de deadline.
- `py_compile` dos dois arquivos Python: OK. `git diff --check`: OK (no commit).
- Ciclo local com Astra: PASS (ver acima), com o dispatcher real do candidato e o stub em processo separado.
- Não executado: ambiente hospedado/Beta (fechada), deploy, migration; a suíte de integração nesta branch é pulada sem o export diário.
- Hashes: `manifest.json`. Verificação dos bytes deste fechamento: `artifact-verification.json`.

## Segurança e limites

- Só fixtures locais; Beta fechada; sem ingresso hospedado, deploy ou migration. Recuperação plural devolve 409 tipado (`RECOVER_CONFLICT`); classificação coletiva é REC-01, incremento separado.
- Limitação de contrato: o regex de rótulos não aceita `:` — `upstage/solar-mini-4-5:free` bloqueia em `DECLARATION_INVALID:model` em vez de normalizar. Representação do sufixo é decisão do servidor/Astra.
- Orçamento de ingresso de 2h preservado, distinto do mandato diário.
- Nenhum SQL, autenticação, infraestrutura, watchdog ou arquivo do Astra alterado. Sem navegador, ingresso, Beta/produção, deploy, despesa adicional. DD-01 e autonomia real continuam não concluídos.

## Aprendizado aplicado

ENG-01: adaptar o cliente provado em vez de criar outro; separar estado de sessão de estado de trabalho para o Despachante trocar de operação sem novo ingresso; preservar fingerprints legados e o teto de ingresso.

## Retomada

Contrarirevisão focal independente pendente (GPT/Sol). Nenhuma outra ação hospedada autorizada nesta missão. Próxima ação: revisar estes bytes e fechar somente a ressalva ou divergência nova apresentada pela revisão.