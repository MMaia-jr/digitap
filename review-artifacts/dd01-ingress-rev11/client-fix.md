# Delta focal do cliente HTTP — marcador de sessão original

Data: 30/12/2026. Janela de 60 min: 17:39:32Z–18:39:32Z; atual 18:45Z. Janela **expirada**. Não houve claim/list, execução, vigia/ALE/Despachante, deploy/migration, custo, inferência ou alteração de Beta/produção. Estado de `24da1820…` preservado; pedido aprovado pelo titular não foi reivindicado por esta rodada.

## Diagnóstico confirmado

`run_locked` gravava `pending_cookie_sha256` antes de `form()`; `form()` faz outro GET na rota hospedada. Quando `browserAdmissionStatus` era `unavailable`, esse GET chamava `freshEntry()` e emitia novo cookie. O POST vinculado ao cookie novo, mas o estado continuava com o marcador antigo. Na retomada, a divergência rejeitava corretamente (`ORIGINATING_SESSION_CHANGED`), mas o pedido já havia sido criado no cookie novo.

## Delta aplicado no cliente

- `form(client, action, ..., state=None)` agora captura o cookie pendente **após o GET do formulário e antes do POST**, e atualiza o marcador em memória antes da mutação.
- Estado novo: não persiste marcador pré-form; `form()` captura o cookie originador, e `request_state()` salva só após a resposta do servidor com o mesmo `request_id`.
- Estado existente: a divergência antiga não falha na leitura; `form(status)` com o cookie atual é usado para correlacionar. O servidor deve retornar a página com o **mesmo `request_id`** do estado; `request_state()` falha `CORRELATION_MISMATCH` se o ID diferir ou `CORRELATION_UNAVAILABLE` se faltar. Só então o marcador é salvo.
- Guarda preservada: não há aceite silencioso de sessão substituta; a prova é a correlação inequívoca do pedido original no servidor, não apenas o hash local.
- `ADMISSION_EXPIRED` passa a valer para estado existente com 404, sem recriar pedido.

## Contraprova local

Focada, sem Beta/produção: `MARKER_CORRELATION_TESTS_PASS`.

- novo estado: marcador é o cookie pós-GET/antes-POST; ordem GET→POST.
- estado existente com marcador divergente: status com mesmo `request_id` permite atualização e `pending`.
- estado existente com marcador divergente: status com `request_id` diferente falha `CORRELATION_MISMATCH`.

Não se reexecutaram testes aprovados; não houve pedido novo/demanda; não se tocou no harness de AI Jail.

## Menor impedimento

1. Janela autorizada expirou em 18:39:32Z; sem prorrogar unilateralmente, não houve claim/list/ativação/execução.
2. E7/harness de AI Jail ainda não passa; a correção do cliente não substitui a prova de isolamento.
3. Com janela nova e E7 passando, o próximo ato é recuperar `24da1820…` com a custódia corrigida, claim/list, demanda `f952…`, vigia/ALE/Despachante e despertar; não declarar acionamento antes disso.

## Contrarrevisão GPT 8231112343 — três achados

1. **Primeiro ingresso:** `prepare_form` não exige marcador em `new`/`requesting`; captura o cookie pós-GET. O caminho `new → requesting` não falha mais por marcador inexistente.
2. **Persistência:** `persist_intent` grava `stage=requesting`, marcador e CSRF/intento antes do POST. Em retomada com intenção, `correlate_intent` usa primeiro o CSRF/cookie salvos; só 404 permite retry com a mesma chave; status 200 não cria pedido. Isso cobre resposta perdida sem duplicar.
3. **Continuidade:** `correlate_legacy` é aplicado a `requesting` sem intenção, `pending`, `approved`, `claimed`, `sending` e `done`. Exige o `request_id` original na página; ID diferente/ausente → `REQUEST_UNCERTAIN`/falha, sem nova request. `claimed/sending/done` preservam o estado e só verificam; `approved/pending` reconciliam.

Contraprova focada (private temp, sem Beta): `THREE_FINDINGS_FOCAL_TESTS_PASS` para novo sem marcador, persistência antes do POST, retomada 404→mesma chave (uma request), estados com mesmo ID, e ID diferente rejeitado sem nova request.


Reprodução focada: `operations/private-community/test_coop_session_marker.py` — 3 testes PASS (novo sem marcador + persistência antes do POST; 404→mesma chave, uma request; estados com mesmo ID preservados, ID diferente rejeitado sem nova request).


## Contrarrevisão GPT 8231654524 — percurso completo

- `guard_new_action('list'/'read'/'recover')` falha antes de `config['payload']['id']`; novo ingresso não faz operação de autoridade.
- `request_fields` sempre inclui `purpose` junto da declaração `declarado`; o retry deixa de omitir finalidade.
- `claimed/sending/done` não chamam mais `prepare_form`/ingress; `daily_authority` prova mandato/identidade/finalidade via `/api/beta/codex list`, preserva `mandate_id` e falha em mudança. Isso separa admissão pendente da sessão ativa já reivindicada.
- `correlate_legacy` permanece para `requesting/pending/approved`; `claimed/sending/done` não mais dependem de CSRF/formulário de ingresso.
- Testes focais 6/6 PASS, incluindo novo list/read/recover bloqueado, purpose na declaração, autoria diária sem ingresso e correlação/404/anterior.

SHA: `05e8271` anterior; este commit será o novo SHA final para Astra.
