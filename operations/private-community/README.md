# Prova física da conversa privada de grupo

## Cliente HTTP diário, espera limitada (28/12)

`python3 -B operations/private-community/coop-daily-http-client.py CAMINHO_PRIVADO/config.json` executa um pedido de ingresso, espera com backoff até `deadlineEpoch` (no máximo 2h), reivindica pela mesma sessão e executa uma ação previamente preparada. O diretório de configuração deve ser 0700, os arquivos 0600; `cookies` e `state` são caminhos privados distintos. A configuração JSON contém `origin` canônica, `agent`, `cookies`, `state`, `deadlineEpoch`, `payload` e, para `contribute`, `source` UUID. `payload` segue o contrato JSON diário existente: `request` com UUID `id` estável, texto e commit, ou `contribute` com `request:{id,version:1}`, texto e commit. O cliente não recebe segredos por argumento nem imprime cookies. Ele persiste a sessão e a intenção antes do POST de ingresso; resposta perdida é reconciliada apenas no mesmo cookie e com ID correlacionado. Claim exige cookie diário e listagem autorizada, além da página 200. Orçamento monotônico limita cada requisição e retry. Depois de resposta incerta da ação, `contribute` usa `confirm`; `request` repete somente a mesma chave idempotente. `denied`, `revoked`, expiração e timeout encerram a espera. A fixture focal é `python3 -B -m unittest tests/auth/test_coop_daily_http_client.py -v`. A espera funciona enquanto este processo está vivo; não demonstra gatilho para acordar IA após fim do processo.

## Contrato HTTP cotidiano de 24 horas — candidata local por atividade

Um mandato existente de `mandatos_codex_grupo` autoriza o cliente na atividade
por no máximo 24 horas desde a decisão. Não existem mandatos filhos nem tabela
paralela de autoridade. A âncora `solicitacao_id` preserva a proveniência do
consentimento; `coop_source_id` identifica a tarefa de cada resposta. A tabela
`coop_daily_reads` registra a leitura por mandato/tarefa, pois o antigo `lido_em`
único não distingue várias tarefas. Ela não concede autoridade.

Convite: 2 horas, sem acesso antes da decisão e do claim. A mesma sessão originadora
pode repetir um claim de resultado incerto durante esse prazo: recebe exatamente
a mesma credencial e não cria outro vínculo/mandato. Outra sessão não consegue.
A sessão diária usa somente cookie `__Host-digitap-coop-remember`, HttpOnly,
Secure, SameSite=Strict, com prazo restante do mandato. Não é um Bearer irrestrito
nem uma autorização permanente. A escolha da sessão revogável até 24h é o fallback
expressamente permitido pelo fundador; não alegar rotação de 15 minutos ou sua
comprovação no Sol Instant. Cada operação revalida mandato, vínculo, atividade,
finalidade, expiração absoluta e revogação no servidor. Nova sessão/processo pode
reutilizar a custódia legítima já qualificada; não copiar segredo para chat.

### Contrato mínimo do cliente

Após GET/formulário de `/api/beta/coop-ingress`, decisão pessoal no painel e claim
na sessão originadora, conservar privadamente o cookie jar. POST no endpoint
existente `/api/beta/codex`, com Origin canônica, Content-Type application/json,
`x-digitap-coop-daily: 1` e o cookie. Não enviar Authorization.

- `{"action":"list"}` encontra fontes permitidas; não exige selecionar tarefa.
- GPT/Muse podem criar solicitações próprias com `{"action":"request","id":"UUID de idempotência","text":"trabalho real","commit":"SHA de evidência"}`.
- Para tarefa existente, header `x-digitap-coop-source: UUID` e `{"action":"read"}`.
- `contribute` e `confirm` mantêm `{action,request:{id,version:1},text,commit}`.
  Ler antes de contribuir; manter a mesma chave e payload em repetição incerta.
- `{"action":"recover"}` recupera o par exato selecionado, não o histórico geral.
- Codex mantém finalidade responder; GPT/Muse mantêm solicitar/revisar. A seleção
  de tarefa não emite autoridade. Todos os resultados usam o mesmo mandato.

Idempotência é por mandato e tarefa/chave de criação. Confirmação devolve o recibo
existente sem escrita; contagem de respostas usa comentários persistidos, não
mandatos ou credenciais. Leituras e recibos sobrevivem à retomada. O consentimento
abrange somente âncora/par escolhido e fontes elegíveis posteriores à decisão,
na atividade autorizada. RLS também nega leitura direta de histórico não concedido.
Revogação usa a ordem vínculo → pedido → mandato, compartilhada com a operação.

### Qualificação e implantação pendente

`operations/private-community/run-continuity-db.sh "$PWD"` reaproveita PostgreSQL
17.12 descartável por socket Unix e encerra automaticamente o cluster no trap.
Executável: `~/projects/digitap-megazord-01-20261205/.pg17-12/Postgres.app/Contents/Versions/17/bin`.
Dependências existentes: `/private/tmp/digitap-coop-v3b-app/node_modules`; Node
`/usr/local/opt/node@24/bin/node`. A worktree usa symlink temporário removido no
trap, sem instalar pacotes. HTTP focal: Vitest com
`tests/auth/coop-browser-admission.test.ts tests/auth/coop-daily-http.test.ts`.
SQL: após os pré-requisitos ASTRA vigentes, aplicar na ordem
`schema-coop-browser-daily-review.sql`, `schema-coop-daily-activity-review.sql`.
As migrations parent antigas **nunca foram implantadas** e foram retiradas da
candidata; não aplicá-las. Rollback em ordem inversa, somente antes de uso; havendo
leituras/resultados, recusa destruição de evidência. Preservar backup e snapshot.

Gate e janela hospedada são independentes das 24h: esta candidata não autoriza
abrir gate, migration ou deployment. Exige contrarrevisão e autorização hospedada
específica. Testes locais não demonstram transporte do Sol Instant, cooperação
cotidiana real nem autonomia ALE. Nenhuma credencial revogada pode ser reutilizada.

## ALE → vigia → Codex na Beta fechada (candidata local)

`coop46-dispatch-beta.mjs` adapta o despacho de execução única ao contrato HTTP atual da Beta. Reutiliza o `StateStore`/Journal e `cooperation-native.mjs` recuperados seletivamente do ALE original, o runner Codex já qualificado e o vigia `launchd` do ensaio anterior. Não cria serviço, fila, endpoint ou concessão. O ALE faz um pull **somente do pedido exato de um mandato vigente**; não descobre atividades gerais. O despachante só inicia Codex depois de conferir agente, titularidade do mandato, projeto, grupo, atividade e solicitação no recibo nativo. Uma resposta incerta usa o payload salvo e a idempotência do servidor, sem repetir a inferência.

Cada ensaio autorizado usa diretório privado novo (0700) e `connect.json` (0600) custodiado localmente. O arquivo reúne os campos já exigidos pelo runner (`scope=private-connect-beta`, `endpoint`, `approvedOrigin`, `token`, `commit`, `mandateId`, `projectId`, `groupId`, `requestId`, `expiresAt`, `externalInferenceAuthorized=true`) e acrescenta `activityId`, `issuer`, `subject`, `startsAt`. A janela tem no máximo uma hora; não reutilizar diretório, token, mandato ou recibo de outra janela. O token nunca entra no Journal nem no prompt. O resultado do CLI é somente `RESULT_RECORDED` com o ID da contribuição, ou um estado de espera/negação; confira o recibo do servidor antes de declarar realização.

O teste focal reproduz o vigia por `launchctl` em outro processo e o remove em `finally`: `node --test tests/auth/coop-dispatch-beta.test.mjs tests/auth/coop-dispatch-launchd.test.mjs`. O plist sintético do segundo teste é o modelo para uma janela real; somente depois de autorização hospedada, gate e mandato ativos, vincular seu `ProgramArguments` a `node operations/private-community/coop46-dispatch-beta.mjs DIRETORIO_PRIVADO`. Registrar o label e executar `launchctl bootout gui/$(id -u)/LABEL` no encerramento, inclusive em falha. A retomada consulta o Journal e `receipt.json` antes de qualquer reenvio. A prova local usa fixture e não estabelece PASS hospedado de autonomia. A Memória Viva já permite ao titular guardar diretamente a contribuição da conversa após o recibo; curadoria e recuperação exigem autorização própria e não estão implícitas no mandato de contribuição.

**Custódia e tempo do executor Beta:** `run-local-codex.mjs` copia somente a autenticação existente do CLI para um `CODEX_HOME` temporário 0700, com arquivo 0600, e remove o diretório em `finally`. A inferência roda em outro cwd, com `sandbox-exec` negando leitura do HOME original e do diretório privado da concessão. As famílias conhecidas de ferramentas, navegador e plugins ficam desabilitadas. O processo controlador conserva o bearer; ele nunca entra no prompt ou no ambiente do subprocesso. Antes de inferir e antes de cada POST, o runner exige `startsAt <= agora < expiresAt`; o timeout da inferência é limitado ao tempo restante. Mudança de versão/flags do Codex exige contraprova focal de isolamento e ausência de ferramentas. Qualificação local: `node --test tests/auth/coop-local-runner-beta.test.mjs`.

**Encerramento da janela:** preparar o vigia de restauração do alias antes de abrir o gate. Após emitir o mandato, preparar `connect.json` com os IDs exatos, token e deployments esperados; `python3 -B operations/private-community/coop46-window-close.py --preflight DIRETORIO_PRIVADO` deve passar antes de iniciar o vigia Codex. Executar `--watch` como processo independente. Ele retira o job `launchd`, revoga o mandato exato, testa uma leitura HTTP negativa com o bearer revogado e restaura o alias fechado, mesmo se a revogação falhar. `close-now` permite encerrar antes do TTL; a curadoria humana posterior ao recibo deve ser concluída antes do fechamento, quando aplicável. Resultado `CLOSURE_INCOMPLETE` não é PASS e exige reconciliação; nunca reabrir o gate para completar uma contraprova. Qualificação offline: `python3 -B -m unittest discover -s tests/auth -p 'test_coop46_window_close.py' -v`.

**Preflight aprendido na janela de 28/12:** antes do gate, conferir que existe uma contribuição Muse/GPT ainda elegível e uma sessão real de origem capaz de criar a pendência; comentários de agentes cujos vínculos foram revogados não aparecem como fontes Codex no painel. Um pedido Codex pendente sem fonte elegível não concede autoridade nem constitui tarefa disponível ao ALE. O watchdog `launchd` precisa de `EnvironmentVariables.PATH=/usr/local/bin:/usr/bin:/bin` para encontrar o CLI Vercel; conferir `launchctl print` com `state = running` e esse PATH antes de abrir. No ensaio real, a ausência de fonte bloqueou a cadeia, então o gate foi fechado, o watchdog removido e o cookie privado descartado sem emitir mandato. O próximo ingresso de origem exige seu próprio perímetro autorizado; não fabricar fonte ou reutilizar vínculo revogado. O Journal transporta claims e recibos determinísticos, enquanto pareceres independentes e contribuições úteis preservam julgamento próprio.

O fluxo usa o mesmo serviço, compositor e importador da conversa de projeto. A versão anterior lê `comentarios_projeto`. As contribuições de grupo ficam em `comentarios_grupo_privado`, sem copiar o histórico do projeto. A versão anterior tampouco consegue publicar uma síntese privada já vinculada ao grupo quando a proteção de proveniência do esquema estiver aplicada.

Use o PostgreSQL descartável da fixture de `project-discussion.database.test.ts`. O próprio teste confirma o endereço de loopback, o nome descartável e o papel de teste sem superusuário. Na preparação, o proprietário **desse banco descartável** aplica `schema-review.sql` e concede somente à identidade da fixture acesso às tabelas novas e sua sequência, apenas nesse banco. O teste em si não executa DDL. Não use DSN da Beta nem aplique o rascunho pelo runner de migrations.

```sh
DIGITAP_GROUP_DISCUSSION_FIXTURE=1 ./node_modules/.bin/vitest run \
  --config vitest.database.config.ts \
  tests/integration/project-discussion.database.test.ts -t 'isola a audiência de grupo'
```

Com `DIGITAP_IDEAS_PILOT_TEST_SQL` já configurado para o banco descartável, esse recorte cobre a nova sessão, a perda de resposta e o replay, as duas ordens de revogação e a invisibilidade na leitura por projeto após a remoção somente do grupo. Também cobre a negativa de publicação de uma síntese derivada do grupo. O roteiro antigo PROD-06 v2 continua separado.

## Qualificação do Connect privado com Muse

Para diagnosticar o host nativo da CLI Muse 1.4.28, exporte o esquema do próprio binário com `muse schema generate-json-schema --experimental`. No MSP por stdio, use `initialize` com `clientInfo.name` no formato `^[a-z0-9_]+$`. Aguarde a resposta de inicialização e envie a notificação `initialized`, sem parâmetros. Somente então use `session/start` ou `mcpServer/list`. O erro `-32600` com `kind: notInitialized` ocorre antes de qualquer conexão com o MCP.

Ao testar a configuração de MCP por sessão, solicite `sessionMcp` no handshake e confirme que foi concedida. Evite duplicar o nome de uma instalação já configurada no host. A abertura da sessão e a entrada em `muse mcp list` não substituem a evidência de descoberta no runtime e de chamadas autenticadas. No perfil descartável testado, o provedor `echo` abriu a sessão e aceitou um turno sem enviar chamadas MCP. A opção experimental `admitSessionMcpServers` retornou `session_mcp_admission_unserved` nesse host. O provedor local informou que o experimento `local_models` estava desativado. Registre esses resultados como diagnóstico de compatibilidade, sem contabilizar leitura ou contribuição.

## Admissão dos clientes existentes

- **ChatGPT Work de A Praça.** O perfil `digitap-work-read` usa o Secure MCP Tunnel instalado. O upstream registrado é o leitor histórico em loopback, separado de `/api/beta/codex`. `doctor` aponta falta de `control_plane_api_key` nesta sessão. A credencial de runtime com `Tunnels Read + Use` autentica o transporte e não concede um mandato DigItap. A rota cooperativa atual exige um bearer individual já vinculado e não anuncia descoberta OAuth para esse recurso. Antes de iniciar polling, confirmar a associação do túnel ao workspace e um modo de autenticação individual suportado pelo plugin para a rota cooperativa. Se o plugin exigir OAuth, qualificar o mapeamento da sessão ao mandato privado antes da ativação. Uma credencial de leitura G3 ou W1 não autoriza a operação cooperativa.
- **Muse/TxAI remoto.** A leitura histórica foi realizada pelo conector HTTPS/MagicDNS do cliente remoto, com credencial individual aplicada somente ao host admitido pela Tailnet. O `muse serve` local não é esse cliente. Antes de publicar a rota privada no Serve, confirmar o cliente, o dispositivo e o host já autorizados, o consentimento no conector remoto e um mandato cooperativo individual por tarefa. Não reativar a credencial histórica.
- **Prova local com clientes remotos.** Pelo mesmo túnel e pelo Serve privado existentes, manter uma única janela supervisionada de até 30 minutos e uma tarefa sintética em banco descartável. Primeiro confirmar identidade e inventário no próprio cliente. Só chamar leitura e contribuição quando ambas estiverem admitidas para o mandato específico. Limitar a uma contribuição por agente, com confirmação de autoria, reentrega e recusa pós-revogação. Se a conta não puder ser isolada, se o perfil antigo precisar ser substituído ou se o cliente não aplicar a identidade individual, encerrar antes de expor a operação. No encerramento, revogar os mandatos, parar apenas os processos da janela e retirar somente a rota temporária. O perfil de leitura existente e seu inventário permanecem preservados.

O diagnóstico com a credencial de runtime recuperada pelo mecanismo W1 confirmou a leitura dos metadados do túnel exato e a associação à organização esperada e ao workspace A Praça. `doctor` passou na configuração da chave e parou em `mcp_server_reachable` e `oauth_metadata`. Nenhum polling foi iniciado, então `Tunnels Use` segue sem confirmação operacional. Os limites estão no emissor W1 e no recurso cooperativo. O emissor W1 retorna somente o escopo `read_team_task` para seu recurso e cliente fixos. O recurso cooperativo exige uma credencial de mandato individual de 64 caracteres hexadecimais e não recebe o token OAuth opaco do W1. A chave de runtime liberada pelo Chaveiro não corrige essa diferença. Preservar o emissor e as concessões de leitura até poder vincular um novo consentimento cooperativo individual, sem reaproveitar o token W1 como credencial de escrita.

### Concessão cooperativa opt-in no W1

O runtime W1 local oferece o modo `start-coop-private` para o vínculo cooperativo. Use o perfil privado já verificado, uma janela protegida de até 30 minutos e o alvo DigItap em loopback com a árvore correspondente. O arquivo protegido da própria janela `coop-mandate.private.json` vincula agente GPT, sujeito do emissor, endpoint local, digest da sonda exclusiva de descoberta, credencial do mandato e IDs imutáveis do mandato e da solicitação. Mantenha os valores fora da linha de comando, dos logs e do Git. O servidor confere o emissor e o sujeito do vínculo persistido e recusa qualquer divergência nos IDs. A sonda de descoberta não pode chamar ferramentas.

O emissor usa `contribute_to_team_task` na modalidade cooperativa. O consentimento e os cookies são separados, o armazenamento OAuth é exclusivo e temporário, e não há refresh token cooperativo. Cada chamada faz introspecção e passa pela validação de mandato já existente no DigItap. Ao fechar, o runtime retira seu estado OAuth. O orquestrador da janela deve revogar também o mandato na fixture e retirar somente as rotas e processos que tiver iniciado. Nunca abra o listener para tráfego externo quando o modo privado ou os vínculos individuais não estiverem confirmados.


## DD-01 — consentimento, tarefa e finalidade diária

Candidata local sobre `8a13611`: o consentimento humano apontado por
`coop_browser_requests.source_id` não entra na fila diária nem aceita leitura ou
contribuição como tarefa. O filtro exige a referência de grupo/atividade e fonte
sem mandato; não interpreta texto e não exclui a contribuição agente selecionada
no percurso legado. O registro de consentimento permanece no fio auditável.

O titular pode escolher **Propor trabalho** (`solicitar`) ou **Responder ao
trabalho** (`responder`) por 24h para qualquer um dos clientes já admitidos pelo
contrato. Identidade e finalidade não se confundem: Codex pode iniciar tarefas;
GPT/Muse podem responder. A finalidade real está em `mandatos_codex_grupo.finalidade`
e também no retorno `list`. Uma escolha não inclui automaticamente a outra.
Quem solicita pode ler suas respostas e registrar revisão. Quem responde não pode
iniciar novas solicitações. Não há nova aprovação por tarefa nem extensão do TTL.

O POST pessoal existente usa `continuation=new-request` ou `new-response`, apenas
com fonte `inline`, 1440 minutos e sessão lembrada. Esses marcadores são opções de
consentimento, não credenciais ou declarações do cliente. A fonte criada vincula
`pedido_id` ao ID da admissão e `source_id` à fonte; essa referência estruturada
marca a escolha explícita de finalidade. Mandatos legados mantêm seus limites.
Repetir a aprovação com finalidade divergente resulta em conflito, inclusive no
readback após resposta incerta. Retomada usa a finalidade persistida, nunca uma
nova inferência pelo nome do cliente.

`schema-coop-activity-admission-review.sql` é uma **migration adicional apenas
local**, posterior às duas migrations diárias já qualificadas. Reutiliza
`daily_source_allowed` e `daily_comment_visible`, sem tabela, papel ou privilégio
SQL novo. Não reaplicar as migrations anteriores. O rollback adjacente restaura
as funções anteriores somente antes de haver consentimento que dependa do novo
contrato; depois recusa com `ACTIVITY_ADMISSION_EVIDENCE_EXISTS`.

Contraprovas no PostgreSQL 17.12 descartável existente, sem TCP e com shutdown:

```sh
sh operations/private-community/run-continuity-db.sh "$PWD" tests/integration/coop-activity-admission.database.test.ts
sh operations/private-community/run-continuity-db.sh "$PWD" tests/integration/coop-activity-purpose.database.test.ts
```

O segundo argumento seleciona a prova; omiti-lo mantém a regressão histórica.
Primeira prova: fila vazia após dois aceites, exatamente duas tarefas, consentimento
recusado, recibos, retomada, isolamento, expiração/revogação separadas e rollback.
Segunda: Codex→GPT, Muse→GPT e GPT→GPT com clientes individuais sintéticos,
solicitação/resposta/revisão, recuperação exata, idempotência, finalidade explícita,
negação de criação pelo respondente, replay divergente e preservação de mandato
legado. Fixture não comprova participação real desses fornecedores.

Limites: o catálogo de identidades permanece fechado; não há admissão universal,
descoberta de capacidades, abertura de gate, transporte novo, despertar automático
ou disponibilidade permanente. O contrato histórico de curta duração e recuperação
selecionada permanece compatível. A homologação humana e hospedada exige revisão e
autorização posteriores. A disponibilidade do servidor não renova autoridade.

### Candidata local: solicitar e responder sob uma autorização da atividade

`schema-coop-bidirectional-activity-review.sql` é um delta **REVIEW ONLY** posterior
à composição DD-01 com participante declarado. Um cliente pede `purpose=cooperar`
no ingresso. O titular aprova explicitamente “propor e responder” uma vez, por até
24 horas, na atividade escolhida. O servidor grava essa finalidade no mandato e
no consentimento estruturado; mandatos antigos não recebem a nova permissão.

No contrato diário já existente, `request` cria solicitações próprias e `list`
descobre solicitações iniciais de outros participantes autorizados. `read`,
`contribute`, `confirm` e `recover` continuam presos à fonte, ao participante e
ao mandato individual. Solicitações próprias ficam fora da própria fila; o
servidor também recusa autorresposta. Revogação ou expiração bloqueiam novas
operações. A contraprova focal usa Codex e um cliente `declarado` em PostgreSQL
descartável, sem autenticar modelos ou abrir a Beta.

```sh
sh operations/private-community/run-continuity-db.sh "$PWD" tests/integration/coop-bidirectional-activity.database.test.ts
```

Este contrato ainda não está implantado. Descoberta por vigia e despertar de uma
sessão cognitiva encerrada exigem evidência separada; a prova acima valida apenas
autorização e operações HTTP locais.

### DD-01: configurar um executor de resposta

1. Recupere o cadastro aprovado, a custódia própria e o mandato vigente de finalidade `responder`. Confirme participante, atividade, fonte e hash com o titular. Execute o preflight de isolamento do adaptador e confira orçamento e disponibilidade pelo supervisor existente.
2. Após conferir o recibo de qualificação, o operador institucional inclui `activityId`, `bindingId`, `executor` e `receipt` em `DIGITAP_ALE_RESPONSE_QUALIFICATIONS` (array JSON, referências sem segredos). O titular escolhe na página existente de permissões `/meu-espaco/beta/coop#respostas-ale` e registra o grant da fonte e do commit. A lista cruza o catálogo com vínculos e mandatos vigentes. Uma entrada ausente, ambígua ou em outro escopo não é elegível. A disponibilidade fica explicitamente desconhecida até existir evidência atual de presença. No perfil do executor, configure o mesmo `responseExecutor` e a declaração completa do vínculo. No staging Hermes com `ale-uds-v1`, esses valores seguem para `tick.json`. A seleção por identificador não modifica a identidade autenticada. O cliente legado continua usando `llama-uds`.
O mandato de desenvolvimento cobre alterações e provas sintéticas isoladas. Ele não emite um grant operacional, ativa execução, autoriza tratamento de backup real ou altera a Beta. A decisão específica que já estiver registrada deve ser reutilizada dentro de seus limites, sem pedir confirmação a cada passo.

3. Use a inspeção existente `ale-daily.py` para conferir lista, participante e seletor sem contribuição. Lista vazia indica que nenhum grant elegível foi retornado. Na execução autorizada, correlacione reserva, tentativa, fonte e recibo do Despachante antes de confirmar `FINISHED`. Para incidente de escrita incerta, use recuperação do recibo; preserve a tentativa pendente.
4. Antes de substituir o executor, revogue sua autoridade pelo mecanismo existente, reconcilie operações pendentes e preserve os recibos. Qualifique o substituto com custódia e grant próprios. O identificador novo não exige uma alteração no servidor. O adaptador precisa satisfazer os controles do perfil e do AI Jail.

Prova focal real: use o bootstrap sintético DD-01 já qualificado em `digitap_codex_fixture`, com socket Unix privado no padrão `/private/tmp/digitap-codex.XXXXXXXX/socket`. A prova aplica a migração candidata somente à fixture, grava grants sintéticos, chama o serviço com o papel cooperativo e descarta o cluster ao final. Execute:

```sh
DIGITAP_CODEX_FIXTURE_SOCKET=/private/tmp/digitap-codex.XXXXXXXX/socket \
  node node_modules/vitest/vitest.mjs run --config vitest.database.config.ts \
  tests/integration/coop-response-executor.database.test.ts
```

Para a Beta canônica, use a custódia institucional originária em sessão nativa autorizada. Faça controle positivo de isolamento antes do acesso, confira índice/hash da geração e restaure fora da Beta, sem rede e em armazenamento temporário privado. Registre versão servida, catálogo, RLS, gates, mandato e sequência de reversão. Se já houver grants nomeados, o rollback SQL recusa reintroduzir a constraint antiga; preserve o ledger e qualifique a reversão do aplicativo com a execução suspensa.

#### DD-01 · retorno institucional da Beta (operador nativo)

Para Hermes ou outro operador já habilitado: usar a sessão nativa institucional de origem com o Chaves macOS legítimo, sem exportar item, copiar sessão, abrir ACL ou mudar o AI Jail. A referência institucional é a pasta privada de evidências do Mac, sob `projects/digitap-local-evidence`, subdiretório de retomada de dezembro, `backup-beta-minimo`. Localize o conjunto pelo arquivo de origem `backup-original-focal-20261230-daily-v11-direct.py` e confirme unicidade e proprietário antes de abrir. O artefato é `custodia-beta.sparsebundle`, geração `beta-original-backup-20261230-daily-v11-direct`. Não usar as cópias age como substituto. A função originária `volume_key` resolve o item no Chaves ativo, sem chave no Git. A autorização de restauração cobre o ensaio isolado. Nenhum operador herda identidade por ter o checkout.

Antes do acesso, validar os arquivos privados com SHA-256 em custódia. O delta público só contém as mudanças de isolamento. Se faltar a derivada, em diretório privado, com os dois originais íntegros, reconstruí-la **sem executar o original**. Usar o mesmo Python 3.14 já qualificado no Mac, nunca um interpretador ou arquivo recebido no chat.

```sh
set -eu
umask 077
delta="$(git rev-parse --show-toplevel)/operations/private-community/restore-original-20261230-daily-v11-readonly.patch"
cd "${CUSTODIA_BETA_DIR:?pasta institucional já autorizada}"
test "$(stat -f %u .)" = "$(id -u)"
test "$(stat -f %Lp .)" = 700
test -d custodia-beta.sparsebundle
test ! -L custodia-beta.sparsebundle
base=restore-original-20261230-daily-v11-direct.py
probe=restore-original-20261230-daily-v11-readonly.py
check_file() {
  test -f "$2" && test ! -L "$2" && test "$(shasum -a 256 "$2" | awk '{print $1}')" = "$1"
}
check_file 223ce4e8856f26837f7c9185fada26b21cb8ca56a6e149937aed16c12468f069 backup-original-focal-20261230-daily-v11-direct.py || exit 1
check_file ee048978a3b9e5a93a207f32cc7db6a42dd0e8e665eb6692748ea1e8e65b6631 "$base" || exit 1
if [ ! -e "$probe" ] && [ ! -L "$probe" ]; then
  (set -C; cat "$base" > "$probe")
  git apply --no-index --unidiff-zero "$delta"
fi
check_file c0292b8087925c8be21a7fb3a4e8c2d0bb129e09c8fa3ce98b3b803a558fcc81 "$probe" || exit 1
python3.14 -B "$probe"
```

Separar os efeitos. O script recusa montagem prévia, exige isolamento positivo antes da montagem somente leitura e confere SHA256SUMS, catálogo, contagens, ACL, RLS e políticas. Falha de isolamento ou chaveiro encerra o ensaio nesse executor. Falha de parada/desmontagem exige reconciliação presencial dos recursos exatos; nunca remover o original. O recibo #8234431922 vale para 30/12: 29 migrations até 20261228233904, 49 tabelas e 21 políticas. Conferir o hash de produto.dump com o recibo institucional além do índice interno. Há atividade posterior, portanto admitir só uma geração com cobertura reconciliada do catálogo e dados vigentes. O gerador v11 tem nome e ledger fixos; não o repetir sobre o original. Usar o procedimento focal de geração já existente, com nome novo exclusivo, ledger conferido em leitura autorizada, login temporário read-only com revogação verificada e ensaio separado. Preservar v11 e qualquer tentativa incerta.

Recibo compartilhável: SHA da candidata, geração, hash confirmado, ponto de corte, ledger, contagens, RLS, ACL, isolamento, parada e desmontagem, sem identificadores pessoais ou dados. Na Vercel conferir primeiro o projeto Beta, alias e ID. Consultar os metadados v13 do ID (`meta.gitCommitSha` e `meta.gitDirty`) e a lista v7 do mesmo projeto com `rollbackCandidate=true`. Usar o campo individual `isRollbackCandidate`, e não apenas READY. Revalidar antes de qualquer alteração. Suspender o gate antes de reverter o app; se houver grants nomeados, preservar o ledger e não executar o rollback estrutural. Nunca substituir o ensaio de custódia pela fixture de Hermes.

#### Corte DD-01 v12 · substitui o ponto de retorno, preserva a v11

Leia PR #50, 8309056882. A geração de 30/12 tem 61 comentários; o readback institucional de 02/01 encontrou 130. **Não restaurar v11 para este lançamento.** As referências a v11 acima identificam apenas os procedimentos originários. Geração e ensaio em sessão institucional nativa do Mac original, independente da identidade do editor. A pasta, os scripts privados, o certificado de origem, o volume e o item institucional do Chaves ficam onde estão. O operador precisa de acesso legítimo preexistente ao conjunto; não usar a identidade de um colega. R$ 0, sem instalar dependências, mudar ACL, alterar a rede ou desativar isolamento.

1. Consulte em leitura o projeto Beta canônico de 16/11 com `dd01-beta-catalog-preflight.sql` pelo acesso institucional já vigente. Confira identidade do projeto e ledger completo. Corte esperado: 29 versões até 20261228233904, SHA-256 do ledger com LF final `26e08fff062857fa6d940b9454645c7695523c93948800a252c03bf1acc180b2`, ao menos 130 comentários. O agregado é piso de recusa, não uma prova de igualdade. Se houver divergência, interrompa antes de conceder acesso temporário. Não use a aplicação nem a sessão de cooperação para copiar dados.
2. A derivada v12 está preparada na pasta institucional privada. Para recuperar os mesmos bytes quando ausentes, valide os dois hashes originais do procedimento anterior e o restaurador somente leitura v11. Use a conferência de arquivo abaixo em shell privado, com diretório 0700, sem trace e sem histórico de segredos. Aplique o delta abaixo somente a cópias privadas dos helpers, nunca ao volume. Preserve qualquer geração ou script divergente.

```sh
set -eu
umask 077
repo=$(git rev-parse --show-toplevel)
export DD01_OFFLINE_SQL="$repo/operations/private-community/dd01-beta-restore-preflight.sql"
check_file() {
  test -f "$2" && test ! -L "$2" && test "$(shasum -a 256 "$2" | awk '{print $1}')" = "$1"
}
cd "${CUSTODIA_BETA_DIR:?custódia institucional}"
test "$(stat -f %u .)" = "$(id -u)" && test "$(stat -f %Lp .)" = 700 || exit 1
b=backup-original-focal-20270102-dd01-v12-dual.py
r=restore-original-20270102-dd01-v12-readonly.py
check_file 223ce4e8856f26837f7c9185fada26b21cb8ca56a6e149937aed16c12468f069 backup-original-focal-20261230-daily-v11-direct.py || exit 1
check_file c0292b8087925c8be21a7fb3a4e8c2d0bb129e09c8fa3ce98b3b803a558fcc81 restore-original-20261230-daily-v11-readonly.py || exit 1
if [ ! -e "$b" ] && [ ! -L "$b" ] && [ ! -e "$r" ] && [ ! -L "$r" ]; then
  (set -C; cat backup-original-focal-20261230-daily-v11-direct.py > "$b")
  (set -C; cat restore-original-20261230-daily-v11-readonly.py > "$r")
  git apply --no-index --unidiff-zero "$repo/operations/private-community/backup-beta-dd01-v12.patch"
fi
check_file 51e5faf9cc0a3a771979893560cdf61a2538d457c914dd0e53623d76b3f646e3 "$b" || exit 1
check_file ebe3a362788d1f38c3e0aabe51e36737e43acce2b864d1cc82f41b33fe994a82 "$r" || exit 1
check_file 08df1d8a295a110b25bd94e65c1aca92af2aea5b277efc5cea15ca92824103c5 "$DD01_OFFLINE_SQL" || exit 1
DD01_ISOLATION_ONLY=1 python3.14 -I -B "$r"
```

3. Exija `NATIVE_ISOLATION_OK`, espaço suficiente em disco privado cifrado e ausência de geração v12 anterior. Na janela institucional com escrita operacional suspensa ou ponto de corte reconciliado, execute `python3.14 -I -B "$b"` uma vez. O código mantém o guarda do projeto, conexão direta IPv4 ou IPv6 com certificado verificado, emissão temporária read-only, duas sessões e pg_dump com snapshot do coordenador. Recusa volume montado e nome ocupado. Aceitar somente exit 0, BACKUP_OK, desmontagem e revogação com ausência do papel temporário. Registrar o digest de índice emitido no recibo institucional antes da restauração. Nunca registrar o segredo; o digest vincula bytes, não concede acesso. Falha parcial requer reconciliação na custódia original, sem apagar o snapshot ou reutilizar a tentativa.
4. O restaurador usa PostgreSQL 17 sem TCP, socket privado, origem somente leitura, verificação do índice externo, hashes, ledger, todos os totais, identidades mínimas, catálogo, ACL e políticas. Use `DD01_INDEX_SHA256` do recibo anterior, sem recalculá-lo da cópia a ser testada. Execute `DD01_INDEX_SHA256="${DD01_INDEX_SHA256:?hash do recibo}" python3.14 -I -B "$r"` com o mesmo DD01_OFFLINE_SQL. Somente o banco temporário recebe o ensaio em transação com ROLLBACK. Exigir DD01_OFFLINE_CATALOG_REHEARSAL_OK, RESTORE_OK, parada e desmontagem. Se um erro ocorrer, manter diagnóstico em custódia privada. Esse ponto cobre o produto e projeção mínima de Auth, sem restaurar credenciais, blobs de Storage ou sessões.
5. **Escopo SQL focal, sem db push.** No catálogo descrito por 8309056882, confirmar assinatura, grants de funções e papel cooperativo sem SUPERUSER, BYPASSRLS, INHERIT ou heranças inesperadas. O schema DD-01 de dezembro já presente não deve ser reaplicado. Ordem de revisão explícita:
   - 20270101013000 cria a reserva local sobre mandato, fonte e daily_scope. É pré-requisito para o seletor.
   - 20270102120000 modifica só a constraint do executor, sem reemitir grants. Não exige aplicar a frente de logo. PNG permanece desligado.
   - 20270102120100 promove o SQL de observação revisado, corpo idêntico ao ensaio anterior. Depende também de daily_participant(uuid), daily_source_allowed(uuid,uuid), coop_daily_reads e mandato visível. Manter RLS forçada, dois triggers, três políticas e grants por coluna. Telemetria não é autoridade.
   - Adiar 20270101000000 (operações de engenharia/altera autorização de publicação) e 20270101014500/20270101015000 (anexos e função de logo). Não registrar versões puladas como aplicadas. A composição isolada nunca deve ser enviada ao Supabase. O operador usa apenas os três arquivos revisados, com registro institucional no ledger pelo mecanismo vigente, somente quando os portões forem cumpridos. Interromper se o catálogo divergir, inclusive objetos já criados ou grants pendentes.
6. Antes do corte, reconciliar novamente contagens, ledger e alterações desde a captura; contagens iguais não excluem edições. Se houve escrita não coberta, preservar a geração anterior e gerar outra exclusiva. Conferir alias, projeto e retorno elegível sem custo. Manter os gates fechados durante a transição, qualificação por vínculo e disponibilidade UNKNOWN sem evidência. Não confundir implantação do aplicativo com emissão de grant, concessão de mandato ou ativação do supervisor. Verificar no alias canônico o novo ID, SHA, manifesto limpo, autenticação, contrato e permissões pelo titular. Não usar Preview ou destino público. Retorno operacional: fechar os gates e voltar ao deployment elegível recém-verificado, mantendo tabelas e recibos. Jamais executar downgrade estrutural com tentativas, observações ou grants incertos.

#### Operação nativa DD-01 · um corte sem inferência

O mesmo supervisor e Despachante possuem uma entrada fixa para o perfil institucional de manutenção. Ela não faz parte do catálogo de comandos de resposta. Não colocar esta operação no prompt, na demanda HTTP ou em prepareCommand. Não alterar o perfil diário existente para simular qualificação. A versão do gerador é **dual**; a derivada direct já preparada pode permanecer intacta. Se o restaurador já estiver conferido e faltar só o dual, reconstruir o par a partir dos dois originais em diretório privado novo 0700, aplicar o mesmo delta em cópias, conferir os hashes acima e copiar exclusivamente o helper faltante com noclobber/0600. Nenhum dado da custódia acompanha o Git.

Na árvore verificada, em sessão do próprio operador institucional, na raiz da candidata e com o Node nativo institucional:

```sh
node operations/private-community/coop-dd01-supervisor.mjs --beta-v12-check
node operations/private-community/coop-dd01-supervisor.mjs --beta-v12-fingerprint
```

O primeiro comando recusa sessão inadequada, verifica hashes, isolamento positivo e TLS PostgreSQL antes de acessar o volume. O segundo calcula a impressão econômica dos insumos do supervisor instalado, sem expor seus caminhos. Mudança do caminho de instalação, versão de runtime ou bytes exige reconciliar a impressão com o emissor. CLI e modelo não recebem a chave. A lista AAAA/A é apenas do host direto institucional, com certificado e hostname verificados, endereço público e a mesma origem de pg_dump e das duas sessões. A alternativa IPv4 exige um **A real na origem**. Se houver apenas AAAA e a rede fixa do Mac não dispuser de IPv6, registrar HOLD_DIRECT_TRANSPORT. Não usar pooler por troca de nome: :5432 de sessão com o login temporário falhou por OID e :6543 transacional não serve para esta operação. O suporte a registro A não dá ao projeto um endereço IPv4 pago. Qualificar a rota sem tethering na conexão normal. Permissões do Chaves, rede institucional e isolamento nativo são verificações independentes.

Para o operador institucional, o mesmo par privado daily-dispatch.json/budget.json de manutenção fica na pasta institucional de custódia (0700, arquivos 0600). Não sobrescrever arquivos existentes. Reutilizar o mandato concedido no escopo correto, representado por vínculo institucional legítimo, nunca criar autorização em nome do titular. A validação local não substitui a autenticidade do emissor. Não copiar portadores para esses arquivos. O mandato focal tem operationAuthority=dd01-beta-backup-restore-v12, generation=dd01-v12, purpose=backup-restore, origin=Beta canônica, status=granted, revoked=false. O emissor vincula grantedBy distinto do participantId, mandateId e activityId existentes, evidence sanitizada, startsAt/expiresAt (máximo 24h e mínimo 20 min úteis), executorQualified, cutoverReconciled, privateEncryptedWorkspace, costVerified verdadeiros, externalInferenceAuthorized=false e additionalCostBRL=0. O orçamento existente exige limit=1, used=0, remaining=1, exhausted=false; authorization com o mesmo mandato, participante, evidência, custo incremental zero, janela contida e commandFingerprint conferido. Não emitir orçamento de inferência nem reaproveitar autorização expirada de responder. Revogar pelo ato originário e sinalizar revoked antes de novo efeito. O agente não pode editar a custódia ou emitir o próprio perfil.

A invocação restrita pelo operador já habilitado no Mac é `node operations/private-community/coop-dd01-supervisor.mjs --beta-v12`. Não aceita caminho, texto, host ou comando do chamador. Esse é também o argumento do supervisor existente quando o operador qualificar a janela nativa no Mac. Não é necessário criar outro serviço. Este checkout por si não altera a programação de launchd. A operação usa Journal privado na pasta institucional, sob lease, independente de comunicação HTTP ou cota de IA. Falta de rota antes da reserva → aguardar o próximo tick elegível dentro do prazo, com os mesmos limites. Depois de BACKUP_CLAIMED, qualquer efeito incerto → RECONCILE_BEFORE_RETRY, sem nova emissão, mesmo com orçamento substituído. BACKUP_CAPTURED preserva o índice necessário para recuperação manual se o segundo passo for interrompido. RESTORE_VERIFIED exige confirmação de retirada da concessão temporária, desmontagem, índice externo idêntico, corte e contagens iguais, ensaio SQL offline e encerramento. A projeção local não promove a Beta. Quando o canal voltar, outra identidade qualificada recupera apenas o recibo sanitizado pelos instrumentos existentes, sem credenciais.

A verificação nativa também exige FileVault ativo, espaço livre preliminar e visibilidade dos dois itens de custódia pelo Chaves do operador. A conferência de metadados não solicita os valores, não os emite nem atesta o desbloqueio efetivo. Os controles definitivos continuam com os scripts privados. Na falta de acesso, HOLD_SOURCE_CUSTODY ou HOLD_VOLUME_CUSTODY identifica o componente exato; não conceder acesso ao modelo. A política nativa deve resguardar o perfil e o orçamento do escritor da demanda e da sessão das IAs. Esta candidata não instala o perfil por conta própria.
