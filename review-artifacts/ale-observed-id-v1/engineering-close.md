# DD-01 — ID observado do envio preservado na retomada

## Ressalva e correção

Base: `7bcc404031a8ea32faa38587fa5bd4bd1eb4a1d0`. Incrementos funcionais: `0713d3390000badfd33c58e3a9863eaa88a4180f` e `1d15f34dcefcb65a744246e219a925e9162f89bc`; árvore final: `955d849d6f816824328e6ae4acb8a6def77a9314`.

O coordenador passa ao `start` do `dailyCooperationPort` um callback local de persistência. Assim que `contribute` retorna ID UUID, antes de `recover`/`confirm`, o callback grava `observedEntryId` e a projeção de vínculo (operation key, fonte, atividade, projeto, grupo, agente, emissor, participante e mandato) no Journal existente e marca `writeUncertain=true`. Não persiste corpo, cookie ou credencial.

O callback recusa substituir ID ou vínculo já observado. Em retomada, o coordenador valida a projeção contra o escopo atual, passa o ID observado à lookup e compara a confirmação. ID incompatível gera estado terminal `RECEIPT_DIVERGENT`; `writeUncertain=true` e o ID A permanecem registrados. Só após confirmação exata o estado recebe `entryId` e `writeUncertain=false`, preservando `observedEntryId` como evidência.

Se o envio não devolver ID ao processo, o comportamento anterior continua: a retomada recupera por fingerprint/identidade/fonte/mandato e só conclui com recibo confirmado e compatível. Nenhum ID ausente é inventado.

## Evidência

- RED: a contraprova A→B falhou antes da correção: `observedEntryId` era `undefined` após confirmação indeterminada.
- PASS focal: `node --test --test-name-pattern='dailyCooperationPort' tests/auth/coop-dispatch-beta.test.mjs`: 7/7. Inclui A observado, confirmação inicialmente indeterminada, reconstrução de cliente/Journal, B confirmado com os mesmos dados e divergência terminal sem sobrescrever A; a retomada final registra zero chamadas externas/preparação.
- O mesmo recorte cobre divergência, negativa, ausência e ambiguidade já qualificadas no adaptador.
- Integração positiva existente de retomada quando o POST comita mas a resposta/ID se perde: 1/1 PASS em PostgreSQL 17.12 descartável. O harness de banco completo não foi repetido.
- ESLint focal, `tsc --noEmit --incremental false` e `git diff --check`: PASS.
- Evidências preservadas sem repetição: PostgreSQL 8/8, cliente 18/18, coordenador ALE 11/11, HTTP 1/1, adaptador 5/5 e integração focal 1/1.
- Manifesto e verificador local: `manifest.json`, `artifact-verification.json`.

## Revisão de continuidade por ponto de interrupção

| Ponto | Estado/evidência persistidos | Próxima operação legítima e risco |
|---|---|---|
| Antes de `prepare` | Sem claim de envio; leitura autenticada apenas. | Releitura permitida. Se `prepare` já executou e o processo morreu antes do claim, a preparação/inferência pode se repetir; nenhuma escrita ocorreu. |
| Após `prepare`, antes do claim | Hash/fingerprint ainda só em memória. | Pode repetir preparação; não há contribuição enviada. |
| Claim persistido, antes de `contribute` | Chave, hash, fonte, participante e mandato. | Retomar somente por lookup; se o POST nunca saiu, a tarefa pode aguardar até expiração, mas não é reenviada às cegas. |
| POST enviado, resposta perdida antes de ID | Claim/hash; nenhum ID inventado. | Lookup por fingerprint. Ausente aguarda; ambíguo não escolhe; resultado único precisa de confirmação. Pode ficar inconclusivo até expirar. |
| ID A recebido, antes de persistir | Processo conhece A; Journal ainda contém somente claim/hash. | Há intervalo inevitável entre retorno remoto e persistência local. Se ocorrer crash aí, só resta recuperação pelo fingerprint e A não pode ser comparado posteriormente. |
| Durante persistência do ID | `StateStore` grava novo item encadeado via arquivo temporário/fsync/link/fsync de diretório. | Em erro/crash, reabrir e validar a cadeia antes de agir. Se o item não estiver, usar apenas fallback sem ID; se a cadeia falhar, parar por integridade. |
| ID A durável, antes/durante `confirm` | `observedEntryId=A`, escopo correlacionado e `writeUncertain=true`. | Recuperar e confirmar sob o mesmo mandato. Timeout/INDETERMINADA preserva A; não reenvia. |
| Recuperação retorna B | A continua no Journal. | Confirmar o recibo B no servidor e comparar com A; mismatch comprovado vira terminal, sem substituir A. Múltiplas linhas não são escolhidas arbitrariamente. |
| Confirmação indeterminada | A permanece durável e incerto. | Nova lookup apenas; sem nova preparação ou contribuição. |
| Revogação/expiração | Escopo/mandato inalterados; API devolve negativa tipada, ou janela já está fechada. | Negativa tipada torna-se terminal; erros genéricos não simulam revogação. Nenhuma nova chamada após estado terminal. |
| Divergência definitiva | Terminal, `writeUncertain=true`, ID A preservado. | Nenhuma comunicação externa/inferência/escrita; reconciliação fora deste fluxo. |
| Confirmação exata | ID confirmado e observado preservados; `writeUncertain=false`. | Retomada retorna o resultado local sem novas chamadas. |
| Reconstrução do processo | Journal relido e cadeia/hash validados. | Revalidar o vínculo observado com escopo atual antes de lookup; outra atividade/mandato não pode adotar o ID. |

## Garantias e limites

O mecanismo não prova execução exatamente uma vez. Ele impede replay automático após claim, conserva o ID observado quando a gravação local foi concluída e utiliza a idempotência/recuperação já qualificada do servidor. Um crash após o servidor responder com A, mas antes do commit local de A, não pode ser atomicamente eliminado pelo cliente; nesse caso a correlação por fingerprint continua sendo fallback e uma reconciliação ambígua pode permanecer sem solução. Falha da cadeia do Journal encerra com segurança, não autoriza reenviar.

## Fechamento

ENG-01 aplicada: reuso de `StateStore`, callbacks do coordenador e adapter diário existentes; nenhuma infraestrutura, dependência, SQL, autenticação ou serviço novo. Sem navegador, ingresso, Beta/produção, gate, migration, deploy ou gasto. DD-01 e autonomia integral não declarados concluídos. Contrarrevisão final focal pendente.
