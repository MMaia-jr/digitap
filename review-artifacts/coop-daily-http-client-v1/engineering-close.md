# DD-01 — Cliente HTTP diário: declarado, separação sessão/trabalho e saída estruturada

## Incremento

Base funcional: `78e3058544c6df725a61a9bbdcfb299477db7bd0`. Incremento: `22985512180521e6af20f7128e0004354f048072`, árvore `abc3fc0753da48eedefe5a2404ba48510db2c097`.

O cliente provado foi adaptado (não escrito de novo):

- `agent=declarado` com os quatro rótulos validados e não normalizados e finalidade; a declaração é enviada exata na requisição, sem reescrita de modelo/fornecedor.
- Ações `list`, `read`, `request`, `contribute`, `confirm` e `recover` com saída JSON determinística (`CONFIRMADA`, `LISTED`, `READ`, `RECOVERED`, `BLOCKED`) e exit code separado do HTTP status; causas de bloqueio tipadas com opcional `httpStatus`/`stage`.
- Continuidade de sessão (identidade, custódia, mandato) separada de continuidade de trabalho (source, intenção, operação, recibo): fingerprint de sessão v2 sem source/payload e entradas por work com recibos; fingerprint legado v1 preservado para estados antigos.
- Vinculação opcional de `mandateId` e `expectedPurpose`; mudança de mandato/fim de unidade bloqueia antes do efeito.
- Modos legados e fingerprints preservados; ambiguidade, transporte e formato incompleto não viram negativa definitiva; 409 é tipado como `RECOVER_CONFLICT`.

## Verificação

- 28 testes focais em `python3 -B -m unittest discover -s tests/auth -p 'test_coop_daily_http_client.py'`: OK (exit 0), incluindo os 14 anteriores preservados e 14 novos — declarado válido envia declaração exata; inválido bloqueia antes de qualquer HTTP; enumerados sem declaração; sessão reutilizada (list/read A/contribute/confirm A/list/read B sem novo ingresso, claim ou reenvio); retomada de trabalho concluído sem reads/writes; conflito de recover tipado; mudança de escopo antes de HTTP; vinculação de mandato e de finalidade.
- `py_compile` dos dois arquivos: OK. `git diff --check`: OK.
- Não executado: tsc/eslint (incremento Python, não afeta build TS), suíte focal de banco (sem alteração SQL), hospedado/Beta.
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