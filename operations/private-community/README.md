# Prova física da conversa privada de grupo

## Contrato HTTP cotidiano de 24 horas — candidata local, Beta fechada

A candidata anterior `1788112` foi revertida por confundir convite, autoridade e
credencial. O delta atual mantém convite individual sem autoridade, de uso único,
com prazo de **2 horas**; uma decisão expressa do titular pode conceder **até 24
horas** para uma atividade e uma finalidade escolhida. O mesmo cliente guarda
sessão HTTP `HttpOnly; Secure; SameSite=Strict`, limitada pelo mandato SQL e
revogável pelo servidor em cada operação. É uma sessão de até 24 horas como
contingência: renovação automática de token curto **não foi comprovada** no
cliente GPT Sol Instant. Não alegar token curto nem rotação automática nesta
candidata. A credencial separada da relação lembrada permite recuperar a sessão
em outro processo, mas não amplia as 24 horas da decisão. O vínculo individual
pode persistir sem autoridade após o prazo.

O escopo segue preso ao grupo, atividade, fonte e agente. Cada mandato só pode
registrar um resultado para a solicitação exata; uma sessão retomada sob mandato
novo encontra o recibo anterior pela mesma relação, fonte e agente. O acesso
não autoriza produção, publicação, gastos ou terceiros. O gate e a janela da
Beta são independentes do mandato e permanecem DESLIGADOS; não há implantação
nem aprovação hospedada para este delta. A revisão focal, backup aplicável,
rollback e autorização específica devem preceder SQL, deployment e janela.

Reprodução local sem instalação: `/private/tmp/digitap-coop-gpt-admission` usa o
Vitest existente em `/private/tmp/digitap-coop-v3b-app/node_modules` por symlink
temporário. `operations/private-community/run-continuity-db.sh "$PWD"` inicia
PostgreSQL 17.12 descartável sem TCP a partir de
`~/projects/digitap-megazord-01-20261205/.pg17-12/Postgres.app/Contents/Versions/17/bin`,
aplica `schema-coop-browser-daily-review.sql`, verifica rollback limpo,
continuidade/revogação/recibo único e recusa rollback destrutivo, encerrando o
cluster no trap. HTTP focal: `node node_modules/vitest/vitest.mjs run
tests/auth/coop-browser-admission.test.ts tests/auth/codex-group-operation.test.ts
tests/auth/coop-web.test.ts tests/auth/coop-web-recovery.test.ts`.
Não usar o banco hospedado como fixture. Não reutilizar as concessões revogadas
da janela de 28/12.

Limite do contrato atual: uma aprovação acompanha uma solicitação exata e um
resultado por agente. Isto não comprova múltiplas tarefas independentes no mesmo
mandato; novos trabalhos fora do escopo escolhido ainda exigem nova decisão.
Não classificar o GOAL cotidiano como concluído com o teste local.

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
