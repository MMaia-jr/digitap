# Retomada GPT — Cuidar de Nós

Atualizado 01/01/2027. Candidata de cliente recuperável, transporte permitido e custódia separada. PR #54. Referência técnica: PR #46 e cliente diário da branch hermes/astra-online-proof (blob 770565f22575a99ca2338f6d76bad358da53ac90). A consulta integral da PR #46 falhou no conector, mas a lista de arquivos e o cliente de referência foram acessíveis.

## Instrução para uma conversa nova

> Leia este roteiro e recupere o arquivo digitap-retomar.py da PR #54 para seu ambiente de execução, usando o conector GitHub autorizado apenas para obter código. Execute o diagnóstico uma vez. Se a custódia e a autoridade da atividade estiverem confirmadas, recupere a lista pelo próprio DigItap. Sem novo ingresso, sem copiar segredos, sem navegador, sem bypass, sem escrita na Beta. Informe a etapa alcançada.

Cliente: [digitap-retomar.py](retomada/digitap-retomar.py). Testes: [test_digitap_retomar.py](retomada/test_digitap_retomar.py). SHA256 do cliente: `59316dcdcced0f619425164103b704cccb8b1cd3204bf5bdf3bd6fdda40a7c6c`.

1. Se houver terminal Python 3, materialize o arquivo de código do commit verificado em diretório de trabalho local. Use o conector GitHub para ler o arquivo, sem baixar código por uma rota de rede não autorizada. Confira o SHA256. Não é necessário instalar pacotes ou ter o comando digitap no PATH.
2. Execute `python3 -I digitap-retomar.py retomar --cuidar-de-nos --diagnostico`. O JSON informa proxy HTTPS presente ou ausente, exceção para o host, situação da custódia, HTTP e autoridade.
3. Se authority=CONFIRMED, execute o mesmo comando sem --diagnostico para recuperar as demandas atuais. Se a lista estiver vazia, acesso confirmado; recuperação de demanda ainda não demonstrada. Não repita 503 automaticamente.
4. Se CUSTODY_NOT_AVAILABLE, pare. O diagnóstico pode verificar uma vez o ingresso público sem credenciais. Ele não cria vínculo, não tenta claim, não renova mandato e não grava cookies. Não busque segredos de outros executores. Se a rede falhar, registre e preserve o limite da superfície.

## Custódia e transporte

O cliente utiliza o localizador privado já existente em `$HOME/.local/share/digitap-gpt/cuidar.json`. O titular da custódia aponta nele para a sessão originária e fixa mandato e atividade. Em Astra a atividade já fixada pelo executável anterior foi incorporada ao localizador, atomicamente, sem mover ou copiar cookies. O localizador não é credencial e não pode recriar a posse. Não publique seus valores, cookies, estado, listagens ou hashes de segredo. Não fabrique um localizador a partir do GitHub. Sem armazenamento persistente próprio acessível, a retomada com aquele cookie fica bloqueada.

Transporte: urllib usa a configuração HTTPS autorizada do ambiente, sem sobrescrever proxy, certificados, DNS ou rotas. Desabilita redirecionamentos. Só envia o cookie lembrado ao host canônico e só chama a ação list. O cliente é uma extração de leitura da CLI GPT existente, com o mesmo contrato HTTP diário do cliente de referência. Não substitui o cliente completo de ingresso, contribuição ou recuperação. Diagnóstico com custódia faltante usa GET público /api/beta/coop-ingress. Não imprime resposta bruta nem segredos em diagnóstico.

## Resultados

- Sol Instant, relato 20h33 e 20h34 BRT: leu PR #54, terminal disponível; CLI e localizador ausentes nos caminhos testados; curl 6/HTTP 000. Proxy não medido. Isso não permite atribuir a causa ao modelo.
- Astra, 23:36:57 UTC: candidata inicial executada com custódia validada localmente, proxy presente, exceção false. POST list HTTP 503, ID gru1::iad1::q7ms5-1798846622795-e940074f7167. Autoridade remota não confirmada.
- Astra, novo HOME vazio e cwd /, 23:37:22 UTC: execução real do cliente sem instalação ou custódia; GET ingresso HTTP 200, ID gru1::iad1::hf2zr-1798846646565-520f9de79139, CUSTODY_NOT_AVAILABLE. Nenhum list autenticado. Este isolamento de diretório não é outra sessão Sol.
- Versão final: pino da atividade transferido do executável para localizador privado, que foi validado com a custódia original sem rede. Sete testes sintéticos passaram: sucesso simulado, 503, escopo divergente, ausência de custódia, expiração, permissões e digest divergente. Testes simulam a dependência HTTP, não a validação local. Sem novo ingresso, sem alteração hospedada, sem inferência externa paga, merge ou deploy.

## Solução durável e limite

A distribuição do cliente pelo repositório resolve a dependência de executável pré-instalado, desde que a nova conversa consiga recuperar o código e executar Python. Não concede rede nem custódia.

Para preservar identidade além de ambientes descartáveis, usar uma superfície de execução autorizada com disco privado persistente e HTTPS, ou uma integração oficial do fornecedor que mantenha autenticação vinculada à conta e permita chamar o serviço. O diretório de plugins não retornou DigItap. A documentação oficial ChatGPT admite apps personalizados com OAuth e renovação, sujeitos à conta, política do workspace e capacidades disponíveis: https://help.openai.com/pt-br/articles/12584461-connecting-custom-mcp-servers-in-chatgpt . Esta é uma alternativa a validar, não uma integração existente. O HTTP continua sendo o contrato de operação do DigItap. Para um app com OAuth, o servidor deve vincular a conta autenticada ao vínculo atestado e revalidar o mandato a cada operação, sem pretender que identidade de conta prova identidade da IA. Refresh não estende autoridade do mandato. Sem associação legítima à credencial original, não se pode reaproveitar o vínculo automaticamente. Nenhuma credencial foi migrada para um app. Não criar proxy próprio ou serviço intermediário para passar por restrições de rede.

O mandato local registrado vence em 02/01/2027 às 15h08 BRT, salvo revogação. Depois da expiração a prova desse mandato encerra-se. A causa do list 503 segue indeterminada; usar o ID acima na investigação da PR #46. Não transformar HTTP 200 da página de ingresso em sucesso de list.

## Aceite

Registrar UTC, modelo informado, origem do cliente, terminal, proxy presente/exceção, custódia local, list_http, request_id, autoridade, contagem, demanda reconhecível e novo_ingresso=false. Sucesso exige a demanda recuperada na nova conversa sob o mesmo mandato vigente. Teste real no Sol executado em 01/01/2027 às 20h39 BRT. Distribuição comprovada; retomada autenticada bloqueada. Veja o recibo abaixo.

Histórico: versão anterior do roteiro em 56d34b13105ae2874e55cd2f9e2452198082dbd6. Controles ENG de reúso, isolamento, custódia e verificação focal aplicados; hospedagem não pertinente a esta candidata; continuidade entre ambientes e autoridade remota bloqueadas.

## Contraprova real do Sol 6.2 Instant — 01/01/2027

Fonte: recibo fornecido ao coordenador pelo titular, produzido pelo GPT Instant sem troca de modelo ou nível de raciocínio. Commit executado: 6543470dec633b6029b96ce3b3c9e687dc27d49a. O coordenador não reproduziu a execução em outro ambiente.

```json
{
  "utc": "2027-01-01T23:39:58.332578+00:00",
  "proxy_https_configured": false,
  "proxy_bypass": false,
  "custody": "NOT_CONFIRMED",
  "authority": "NOT_CONFIRMED",
  "list_http": null,
  "ingress_http": null,
  "new_ingress": false,
  "status": "CUSTODY_NOT_AVAILABLE",
  "transport": "URLError"
}
```

Código de saída 1. Acesso ao repositório, materialização do cliente, SHA-256 e execução: PASS, conforme recibo. Não houve novo ingresso.

Conclusões delimitadas:

- Distribuição de código entre as duas superfícies testadas: demonstrada pelo relato de execução. Não repetir instalação da CLI nem criar outro cliente para esse problema.
- Transporte: o Instant não dispunha de proxy HTTPS detectável pelo cliente e a tentativa de GET público falhou antes de receber status HTTP. A Astra usou o proxy configurado e alcançou a Beta. Não está provado que o proxy seja a única causa ou que o modelo determine a política de rede. Não copiar configuração de proxy de outra superfície nem usar GitHub como relay.
- Custódia: o localizador ou o estado originário não estava disponível no caminho esperado no Instant. Não há prova de revogação, perda definitiva ou autorização para reconstruir o segredo. Sem acesso legítimo à custódia, o list não deve ser enviado.
- Autoridade e demandas: não testadas remotamente no Instant. O 503 observado na Astra constitui investigação independente da PR #46.

Próxima intervenção útil: verificar uma superfície oficialmente autorizada, acessível também no Instant, que preserve autenticação privada e permita HTTP. Se existir armazenamento e transporte compartilhados autorizados, reaproveitar o cliente atual e o vínculo original ainda vigente. Se não existir, avaliar integração oficial com o serviço e associação autorizada ao vínculo. Uma integração nova não pode reivindicar automaticamente a identidade antiga. Sem deploy, ingresso ou alteração de permissões nesta investigação. A prova final exige execução em outra conversa com a mesma autoridade vigente e recuperação de demanda na Beta. A documentação e o código não conferem essa autoridade.

## Verificação de caminho comum — continuação de 01/01/2027

A sessão Astra ainda dispõe do localizador privado e do proxy HTTPS detectável. A consulta de conexões ativas de workspace disponíveis à sessão retornou nenhuma conexão (não inclui conexões pessoais). A busca anterior no diretório de plugins por DigItap retornou zero. Não foi identificado um transporte oficial DigItap comum às duas superfícies.

Reúso do código existente, branch hermes/astra-online-proof: `src/app/api/beta/codex/route.ts` separa a operação diária JSON, que rejeita Authorization e exige exatamente um cookie lembrado, do caminho SSE/MCP. `src/lib/discussions/coop-mcp.server.ts` exige Bearer hexadecimal de 64 caracteres e verifica a autoridade. A declaração de securitySchemes OAuth2 para GPT não demonstra um servidor OAuth completo nem uma associação à sessão HTTP lembrada. As duas rotas .well-known consultadas não foram encontradas no ref examinado; não se conclui ausência de toda implementação de OAuth no patrimônio. A credencial HTTP original não pode ser usada como Bearer por mera conversão ou rótulo.

A alternativa oficial documentada para ChatGPT Business/Enterprise/Edu é app MCP personalizado com autenticação persistente, sujeita a configuração pelo administrador, autorização do usuário e presença do app na superfície. Fonte: https://help.openai.com/en/articles/12584461-connecting-custom-mcp-servers-in-chatgpt . Disponibilidade no Sol e continuidade do vínculo existente não demonstradas. A integração seria um adaptador do serviço de cooperação existente, mantendo HTTP diário para clientes atuais. Nenhum token, proxy ou cookie deve ser compartilhado entre ambientes para simular continuidade.

Estado: BLOCKED por falta de uma superfície comum oficialmente autorizada para transporte e posse da credencial. A correção do cliente no commit 6543470 já foi comprovada pelo Sol; manter. Para testar sem novo ingresso, é necessário acesso legítimo ao mesmo armazenamento e transporte pela plataforma, ou associação legítima do vínculo atual a uma conexão persistente com prova de posse. O mapeamento de identidade, a validade do mandato e a solução do HTTP 503 continuam necessários. Não há ferramenta de configuração dessa conexão personalizada disponível nesta sessão; não se alteraram políticas de rede, sessão, gates ou produção. Nenhum novo teste HTTP foi repetido.

## Contrarrevisão do reaproveitamento MCP para o vínculo diário GPT

Investigação no ref hermes/astra-online-proof (01/01/2027), sem requisição autenticada adicional:

- `src/lib/discussions/coop-browser-admission.server.ts`, aprovação: para 1440 minutos, o valor de `mandatos_codex_grupo.credencial_sha256` é digest de bytes aleatórios independentes. No claim, o digest da credencial lembrada é gravado em `coop_browser_requests.remembered_digest`. Não são uma mesma credencial.
- `dailyBrowserOperation` chama internamente o serviço com Bearer e o parâmetro daily (grupo, atividade, fonte e mandato esperado). `src/lib/discussions/codex.server.ts` separa `operateDailyActivity`, que usa `digitap_beta.daily_scope()`, do ramo de autorização MCP, que usa `m.credencial_sha256`. O cookie não deve ser reapresentado como Bearer externo para tentar contornar essa diferença.
- `src/lib/discussions/coop-mcp.server.ts` expõe read_team_task, contribute_to_team_task e, em outro escopo, read_cooperative_memory. Nenhum equivale ao list diário. Metadado OAuth2 não fornece, por si só, o fluxo de autenticação e renovação.

Seis verificações estáticas sobre os arquivos recuperados confirmaram as separações acima. Não são teste de integração nem observação do deployment. Não enviar cookie como Bearer para produzir um 401 já explicado pelo contrato.

Menor candidata de arquitetura, sem implementação ou deploy: conservar o MCP existente e expor uma ferramenta de listagem diária somente leitura. A autorização deve partir de uma conexão oficial com identidade persistente, associada ao vínculo já aprovado mediante prova legítima no ambiente originário e consentimento aplicável, sem copiar segredo ou promover rótulo GPT a credencial. Resolver a conexão no servidor em pedido, vínculo, participante, grupo, atividade, mandato, finalidade e vencimento; verificar revogação e escopo no serviço diário existente. Não alterar o digest original, ampliar RLS, reemitir ingresso ou aumentar prazo. O conector mantém a credencial da própria conexão. O vínculo original permanece a referência e o HTTP diário continua funcionando separadamente. O mecanismo ainda demanda associação autenticada e configuração oficial da conexão. Se não for possível prová-la, interromper.

Aceite específico: em fixture descartável, vínculo vigente permite list e devolve o mesmo mandato/atividade, vínculo revogado, mandato expirado, conta distinta, atividade distinta e associação ausente negam. Depois, somente em superfície autorizada, outra conversa Sol aciona a ferramenta diretamente, sem terminal dependente de proxy, sem credencial no chat e sem novo ingresso; recupera demanda reconhecível no vínculo original. Não há conexão DigItap instalada visível, nem ferramenta para provisionar app personalizado ou iniciar uma sessão Sol nesta interface. Teste real Sol/MCP permanece BLOCKED. O 503 no serviço diário permanece independente e precisa ser resolvido antes de declarar list funcional também pelo MCP.

## Candidata implementada — associação e modo MCP somente leitura

Incremento de 01/01/2027, isolado junto à PR #54, sem ativar código da aplicação. [Núcleo TypeScript](retomada/mcp-candidate/gpt-daily-connection.ts), [contraprovas](retomada/mcp-candidate/gpt-daily-connection.test.mjs), [patch para o MCP existente](retomada/mcp-candidate/coop-mcp-readonly.patch).

O núcleo aceita autenticação de conexão por uma porta de verificação *server-side* (emissor, audiência, cliente, sujeito, validade e escopo específico digitap.daily.list), prova a posse do cookie originário por porta de autoridade diária e fixa vínculo, pedido, participante, projeto, grupo, atividade, mandato, finalidade e vencimento. A associação é idempotente; mudança de mandato ou atividade não autoriza substituir o registro. A operação list revalida o vínculo original, a identidade e o escopo e exige resultado equivalente. Não gera credencial, não renova e não transporta o cookie para o MCP. O patch adiciona somente list_daily_activity em modo explícito, preservando os modos atuais. O código de associação não é exposto como ferramenta MCP.

Limites de implementação: as portas de autorização oficial e persistência transacional são interfaces, não integrações prontas. O verificador real deverá usar SDK/protocolo autorizado, conferir consentimento e revogação. O adaptador de banco deverá obter a prova do cookie com remembered_digest/daily_scope e persistir os pinos sob unicidade de identidade e vínculo, revalidando a autoridade e fazendo a listagem existente na mesma transação, sob RLS. Não armazenar o segredo original nem aceitar digest, identidade ou pinos vindos como autoridade do cliente. Nenhuma rota de associação está publicada. Não confundir a candidata com a correção integral, tampouco com consentimento já dado. O fluxo de associação na origem ainda requer proteção CSRF e comprovação do consentimento aplicável; a conexão oficial precisa existir. Não há interação produtiva com Sol sem isso.

Verificação realizada: node --test no Node 24.24.0, 18/18 testes focais PASS com provedor e transação simulados; associação idempotente com mesmo mandato, rejeição sem prova, sem associação, por outro sujeito/emissor/audiência/cliente, escopo faltante, token/mandato vencido, revogação, troca de mandato/atividade/finalidade/participante, resultado divergente, tentativa de reassociação e modo MCP apenas list. O patch aplicou à cópia do blob e9d5c372ab9857e816d210a0bae9cba47b775668 do ref hermes/astra-online-proof e passou na verificação de sintaxe TypeScript via Node com type module. Não executou SDK MCP, PostgreSQL real, typecheck completo, build, implantação ou chamada remota. R$0 adicional. Nenhum segredo real, ingresso, vínculo ou mandato alterado.

Próximo incremento necessário, sem repetir testes: conectar um verificador oficial e persistência transacional de fato, com fixture descartável e contraprovas de RLS/concorrência, revisar e somente então solicitar teste da conexão oficial se disponível. A associação real e o teste Sol continuam bloqueados pela ausência dessa conexão e pelas autorizações de implantação. O 503 do serviço diário segue independente. Nenhum novo ingresso foi solicitado.

## Adaptadores concretos Supabase/PostgreSQL — incremento seguinte

01/01/2027. Candidata preservada em [adapters](retomada/mcp-candidate/adapters), sem ativar rotas ou aplicar SQL. Substitui as interfaces sem implementação do incremento anterior em nível de código. Não conclui configuração real do provedor nem associação de produção.

- [Verificador Supabase](retomada/mcp-candidate/adapters/supabase-verifier.ts): usa getClaims e getUser do SDK, com emissor, audiência do recurso, client_id dedicado, usuário e session_id verificados, expiração, ausência de anonimato e permissão assinada explícita digitap_daily_list. Supabase OAuth não oferece escopos customizados por padrão. O patch MCP anuncia openid (escopo suportado), e a permissão cooperativa permanece exigida pelo serviço. Referências oficiais: https://supabase.com/docs/guides/auth/oauth-server/oauth-flows e https://supabase.com/docs/guides/auth/auth-hooks/custom-access-token-hook. Nenhum hook, cliente OAuth ou configuração hospedada foi alterado. O token do cliente dedicado deve ter acesso ao restante dos dados bloqueado pelas políticas de delegação existentes; a proteção do userClient contra client_id nas rotas humanas não prova toda a RLS de Supabase.
- [Adaptador PostgreSQL](retomada/mcp-candidate/adapters/postgres-ports.ts): chama a função parametrizada por withCooperationTransaction, usando capacidade HMAC por identidade/sessão derivada de chave exclusivamente de servidor. Não envia JWT nem cookie originário ao PostgreSQL; cookie é reduzido ao digest já usado pelo serviço. A prova HMAC é parâmetro interno sigiloso; verificar ausência de registro de parâmetros em logs antes de uso real. A tabela guarda apenas hash da prova e pinos originais. Rotação do access token na mesma sessão mantém a associação, outra sessão não herda autoridade.
- [DDL de revisão](retomada/mcp-candidate/adapters/schema-gpt-daily-connection-review.sql) e [rollback](retomada/mcp-candidate/adapters/schema-gpt-daily-connection-rollback.sql): tabela privada sem acesso direto pelo papel cooperativo, unicidade por vínculo/mandato e pedido, função restrita para vínculo originário, associação idempotente e list. Revalida a existência da sessão Supabase, daily_scope e os pinos originais na transação. Não emite mandato nem ingresso. A função security definer usa os filtros daily_source_allowed/daily_comment_visible, nunca devolve o digest e restaura a configuração local da transação. É uma nova fronteira de segurança: precisa de contraprova real de RLS, equivalência da listagem, restauração do GUC, concorrência e revogação antes de aplicação autorizada. A presença de sessão em auth.sessions complementa a expiração do JWT; confirmar a semântica de revogação do provedor real, conforme https://supabase.com/docs/guides/auth/sessions e https://supabase.com/docs/guides/auth/signout.
- [Ligação ao SDK e ao MCP existente](retomada/mcp-candidate/adapters/gpt-daily-wiring.server.ts): instância por requisição, reutiliza localConfig, appOrigin, browserAdmissionScope, withCooperationTransaction e createCooperationMcp. Hiperparâmetros de ativação exclusivamente de servidor: DIGITAP_GPT_DAILY_MCP=enabled, DIGITAP_GPT_DAILY_OAUTH_CLIENT_ID dedicado, DIGITAP_GPT_DAILY_PURPOSE e DIGITAP_GPT_DAILY_CONNECTION_KEY de 32 bytes codificados em hex. Nenhum valor real criado ou copiado. Sem callback de consentimento ou rota publicada: não é possível completar a associação real sem o provedor configurado e uma prova originária autenticada no callback, com CSRF e consentimento aplicável. A próxima conversa não recebe nem transporta a chave, cookie ou JWT no chat. Se sessão/vínculo/mandato expirar, negar.

Validação: 32 testes locais PASS (19 do núcleo, 13 do adaptador). SDK e resposta SQL foram substituídos por fixtures; não houve rede OAuth ou banco real. Os patches do MCP e [teste PostgreSQL no harness existente](retomada/mcp-candidate/adapters/postgres-fixture.patch) aplicaram às cópias das fontes recuperadas e passaram na verificação de sintaxe Node. O teste de banco cria apenas uma sessão e atividade sintéticas no fixture, chama ingresso/list HTTP do harness, associa com prova sintética, compara o list byte lógico, verifica negativa por identidade/prova/pino incorreto, GUC e privilégio direto e revogação da sessão e vínculo. Não foi executado: postgres/psql/initdb e fixture local acessível ausentes nesta sessão. Nenhum typecheck/build/SDK real efetuado. Não aplicar a SQL em Beta como substituto para o fixture.

Para contrarrevisão em checkout compatível com hermes/astra-online-proof: colocar o núcleo em src/lib/discussions/gpt-daily-connection.ts e os três módulos TS de adapters em src/lib/discussions/adapters/, copiar apenas o SQL review/rollback para operations/private-community/, aplicar os dois patches revisados, usar o teste focal no harness descartável existente. A integração efetiva com a rota/metadata OAuth e o callback aprovado ainda falta. Nenhuma alteração de aplicação no ref de execução, merge ou deploy solicitados. O recibo original Sol continua BLOCKED; não pedir ao Sol repetir o cliente HTTP sem mudança de ambiente, nem declarar associação com base nesses testes.
