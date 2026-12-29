# DD-01 — despacho diário local v1

## Delta e contrato entre worktrees

`dispatchDailyBeta(dir,{client,prepare,now})` adapta o Despachante histórico sem mudar `dispatchBeta`. `dir` é privado 0700 e contém `daily-dispatch.json` 0600, versão 1, com origem canônica, atividade/projeto/grupo, participante/mandato individuais, finalidade `responder`, início/vencimento de até 24 horas, commit e autorização explícita de inferência. A configuração não contém cookie. O cliente HTTP permanece propriedade do Hermes.

O objeto `client` tem `list(): Promise<DailyList>` e `operate(action,sourceId,mandateId): Promise<DailyResult>`. Ele deve preservar o cookie originador e o mandato da sessão; cada escrita mantém fingerprint e estado próprios. `list` devolve **o envelope do servidor**, com `agent`, `participant.id/client`, `mandateId`, `projectId`, `groupId`, `activityId`, `purpose`, `expiresAt` e `tasks[]` (`id`,`createdAt`). `operate` devolve o resultado real de `read`, `contribute`, `recover` ou `confirm`, com o `sourceId` fixado no servidor. `AUTHORITY_DENIED` é reservado à negativa definitiva tipada; 404, timeout, 409 ambíguo e falha transitória não são revogação. Nenhuma identidade ou permissão é inferida do rótulo do modelo.

`prepare` é a fronteira do executor: recebe o recibo de leitura verificado e `{source,mandateId,expiresAt,commit}` e devolve `{text,commit}`. O padrão `prepareLocalCodexDaily` reutiliza a inferência Codex isolada e um slot 0700/0600 por fonte: `claimed.json` antes da inferência e `prepared.json` depois. Uma interrupção entre ambos impede reinferência silenciosa. Cookie e segredo nunca entram no prompt nem no Journal.

O Despachante valida finalidade, identidade, atividade, mandato e expiração do envelope; ordena tarefas por `createdAt,id`; grava a fonte escolhida no `StateStore` antes de chamar o ALE. O ALE lê, prepara, entrega e reconcilia por `dailyCooperationPort`. O Journal conserva `writeUncertain` e `observedEntryId`, além da fonte e do recibo. Uma resposta incerta só permite lookup; uma divergência ou negativa terminal não chama novamente o cliente. Mesmo recibo para fontes distintas é conflito terminal. A modalidade diária de até 24h exige `issuer=digitap-activity-participant-v1`; o hash e o limite de 1h do modo legado permanecem inalterados.

## Provas e limites

Contraprovas locais novas por `node --test --test-name-pattern='daily dispatcher|daily runner|daily coordinator|daily terminal|daily transport' tests/auth/coop-dispatch-beta.test.mjs`: 8/8 PASS. Abrangem duas tarefas/um mandato, fila vazia, correlação no Journal, confirmação incerta após reinício sem nova escrita, negativa tipada, fonte duplicada, escopo divergente, claim de inferência único, limite diário separado do legado, colisão de recibo e estado terminal sem novo HTTP. Apenas clientes e inferência determinísticos de fixture foram usados; **não** é despertar real de IA. Qualificações históricas não foram repetidas.

O caminho CLI do cliente Hermes ainda precisa ser conectado ao objeto `client` e provar, com sessão única, `list → read A → contribute/confirm A → list/read B`, sem novo ingresso ou troca de mandato, conforme a ressalva GPT/Sol #8169244632. O recover bilateral hospedado pode devolver 409 quando há várias respostas legítimas; este incremento não substitui REC-01 e não declara recuperação coletiva. A Beta segue fechada. Sem deploy, migration, job launchd ou inferência real neste incremento.

Próximo ato: Hermes publica a interface HTTP v1 no cliente existente; Astra liga seu invocador a ela, qualifica o percurso integrado com duas tarefas e um executor determinístico, verifica o isolamento do runner e submete à revisão focal antes de qualquer janela hospedada. Nenhuma decisão de infraestrutura foi tomada aqui.
