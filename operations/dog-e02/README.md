# DOG-E02 — pré-requisitos delimitados, não homologado

## Resultado do ensaio autorizado — 02/12/2026

**Segurança FAIL; operação real BLOCKED. Não aplicar a migration no banco vigente
nem ativar o OAuth enquanto esses gates permanecerem falhos.**
[Recibo com hashes,12gates, resultados e limites](checkpoint.json).

- SQL RED por ausência de delegated_client_id, GREEN após a proposta na fixture;
  criação manual, privacidade, origem completa, unicidade conta/cliente e conservação
  da origem na correção sintética verificadas. Rollback do DDL e das fixtures SQL
  comprovados. Ao encerrar, extensão removida também da fixture final.
- Fluxo OAuth nativo completo com consentimento/PKCE/SDK, cliente e titular
  sintéticos: inválido/expirado negados, registro dinâmico negado e tentativa de
  cadastrar outro cliente negada. Revogação removeu sessão; o mesmo access token
  foi negado por getUser e refresh foi negado.
- **FAIL:** PostgREST aceitou token OAuth já revogado e leu confirmação privada do
  próprio titular, fora do escopo da capacidade. Nenhuma linha do outro titular
  retornou; anônimo401. Teste de aceite encerrou exit1, preservado como falha.
- **FAIL:** token válido alterou user_metadata pela API Auth convencional, excedendo
  o mandato de criar uma capacidade privada. Não foi mudança em dados reais.
- **FAIL de logs:** e-mail sintético apareceu10vezes no log Auth coletado; nenhum
  dos marcadores de chave/token atuais foi encontrado nos logs coletados. Não há
  marcador de credencial privada nos artefatos compartilháveis examinados. Não
  desativar auditoria para produzir PASS; tratamento focal ainda necessário.
- Bypass SSR confirmado: token OAuth aceito por getUser e encapsulado em ap-auth.
  TDD3falhas/5→5/5; regressão adicional de erro privado1falha/6→6/6. Correção pequena
  em userClient rejeita client_id verificado pelo SDK na fronteira humana; protege
  consumidores humanos comuns, não Auth/PostgREST diretos.31testes focais atuais
  de guard/cookies PASS, tipagem e lint focal PASS. Não são os31testes DOG-E01.
  R3 independente revisou estaticamente a correção final e manteve os bloqueios.

Identidades distintas: sub=titular, client_id=cadastro OAuth, session_id=sessão.
Posse da credencial não atesta processo/modelo executor; “Codex” permanece atribuição
declarada do executor. Não substituir isso por alegação de atestado independente.

Ensaio usou três fixtures descartáveis com imagens já instaladas, namespace de rede
none compartilhado, sem portas publicadas/volumes/chaves ou dados reais. A cópia
antiga com initdb incondicional não foi iniciada. Dois erros de bootstrap de roles
foram corrigidos apenas na fixture e registrados no recibo. Não afirmar equivalência
integral de grantors/roles com origem. As três fixtures estão paradas e preservadas
como evidência privada; dados nativos sintéticos restantes não foram copiados ao real.
Auth vigente permaneceu sem intervenção e com OAuth desativado. Ledger vigente24
e ausência das quatro colunas confirmados em leitura. Não executado novo scan integral
dos dados reais; nenhuma escrita SQL, migration ou ciclo de serviços vigentes realizado.

Os12gates têm resultados parciais/FAIL/BLOCKED no recibo;5/6(fontes maliciosas),
fluxo delegado de domínio, concorrência, limite de frequência e jornada independente
não foram demonstrados. Não há candidato aprovado para aplicação. A extensão de
origem sozinha é insuficiente: resolver alcance do token nas APIs Auth/Data API e
privacidade dos logs antes de liberar credenciais, com solução nativa comprovada e
autoridade específica para alterações adicionais. Sem novo framework, investigação
abrangente, inferência paga, instalação ou alterações silenciosas de RLS/gateway.

As seções abaixo preservam a preparação anterior ao ensaio; seu estado
“não executado” é histórico e foi substituído pelo recibo acima no recorte comprovado.

Base: dev/digitap,4af2ba256b0b30da31d82bbc93567e8c92f13982, trabalho anterior preservado.
Nenhuma capacidade DOG-E02 criada. DOG-E01 conserva seus três registros privados.
Autorização adicional recebida: preparar/ensaiar e condicionalmente ativar OAuth
exclusivamente no Auth local, sem migrations, atualização de dependências, troca de
chaves ou parada do banco. Ativação ainda NÃO executada; gate físico pendente.

## ADOPT → MAP → COMPOSE → EXTEND → BUILD

**ADOPT:** Auth v2.197.0 e supabase-js/auth-js2.118.0 já instalados, MIT.
O SDK instalado contém getAuthorizationDetails/approveAuthorization/denyAuthorization,
listGrants/revokeGrant e verificação de claims. Endpoint local de descoberta
`/auth/v1/.well-known/oauth-authorization-server` respondeu404,
`feature_disabled: OAuth server is disabled`. Nenhuma variável OAUTH_SERVER foi
encontrada no ambiente do Auth. A rota well-known na raiz respondeu404 simples.
Imagem Auth preservada, seis serviços sem intervenção neste recorte.

**MAP:** OAuth identifica cliente e usuário e guarda consentimento/sessões. Escopos
OIDC não limitam operações E4. O backend conserva ownedProfile/titularidade, conta
ativa, sessão vigente, presença pessoal autorizada e uma única criação privada.
O serviço E4 já cria/lê capacidades e edita por versão. A API E4 atual só aceita
sessão humana; importação DOG-E01 identifica agente declarado, não autenticado.
interpretation_operations e autorizações de publicação têm outros contratos.

**COMPOSE:** candidato mínimo é API HTTP local + OAuth nativo, serviço E4,
transação existente e interface manual de capacidades. Não construir OAuth, JWT,
PKCE ou motor de autorização próprios. Usar implementação cliente madura já
disponível/SDK após comprovar fluxo nativo; callback concreto e consentimento ainda
não implementados. Cliente exclusivo Codex DOG-E02, público com PKCE, registro
dinâmico desativado. Não entregar chave administrativa ao agente.

SDK MCP não instalado; ramo1.x consultado declara1.32.2/MIT, main representa
transição2.x/Apache-2.0 com código legado MIT. mcp-handler não instalado;
main consultado2.5.0/Apache-2.0, peer MCPserver2.x e Next>=13. Compatibilidade
declarada com Next não comprova integração em16.4.5. São alternativas maduras
se houver consumidor MCP; não justificam adicionar transporte nesta operação HTTP.
Nenhuma versão remota mutável foi fixada/instalada nem compatibilidade executada.
Projeto local AGPL-3.0-only: preservar avisos MIT/Apache quando adotados; nenhuma
redistribuição de código terceiro feita neste incremento. OpenFGA Apache-2.0 não
adotado: falta vínculo operacional ao resultado, não evidência de insuficiência do
motor de titularidade. Não realizado novo estudo/ensaio de motor genérico.

**EXTEND:** proposta focal em capability-origin.migration.sql: quatro colunas na
entidade existente para cliente OAuth, operação, digest do pedido e proveniência.
Beneficiário e titularidade já existem na capacidade. Índice limita a um resultado
por cliente/conta, mesmo com outra chave de pedido. Sem nova tabela de concessões,
identidade ou domínio. Registro humano permanece sem essas colunas. O snapshot de
origem distingue fonte humana, evidência local e pendência; hash não atesta verdade.

**BUILD:** não implementado enquanto pré-requisitos/gates não forem satisfeitos.
SQL é rascunho fora do ledger; teste SQL escrito primeiro e NÃO EXECUTADO. A proposta
não prova autorização, concorrência, revogação ou persistência da operação externa.
Revisão independente focal leu os serviços/SDK: confirmou reutilização nativa e
necessidade de estado durável do resultado; não homologou esta proposta SQL.

## Ativação OAuth autorizada: mudança e recuperação delimitadas

Alteração candidata somente no Auth: GOTRUE_OAUTH_SERVER_ENABLED=true,
GOTRUE_OAUTH_SERVER_AUTHORIZATION_PATH=/oauth/consent,
GOTRUE_OAUTH_SERVER_ALLOW_DYNAMIC_REGISTRATION=false. Manter imagem, chaves,
SITE_URL http://127.0.0.1:3215, API_EXTERNAL_URL http://127.0.0.1:57651/auth/v1,
rede/bindings e demais controles. O processo candidato deve usar `auth serve`:
o comando raiz `auth` executa migrate antes de serve na versão instalada. Não
executar migrate automaticamente. Não aplicar o stop/start global da documentação.

Antes de substituir: preservar inspect/configuração privados, ensaiar candidato e
retorno ao Auth anterior, provar descoberta e endpoints via gateway existente,
registro dinâmico negado, nenhuma chave alterada, demais serviços e ledger intactos.
Não solicitar openid nem trocar chaves só para emitir IDtoken: avaliar fluxo code
com escopo nativo mínimo e access token na versão instalada. Não declarar isso testado.

Bloqueio físico específico: a cópia PostgreSQL existente está parada e seu comando
executa initdb incondicionalmente antes do postgres em /tmp/alignment-pg, porta56252,
network=none, sem volumes ou portas publicadas. Repartida cega não é ensaio recuperável.
Nenhum start, stop ou substituição real foi feito. A autorização de ativação Auth
não foi interpretada como permissão para reconstruir a cópia PostgreSQL ou reabrir
a recuperação. Definir ensaio descartável de Auth com banco sintético isolado é o
pré-requisito material ainda não realizado; nenhuma nova infraestrutura criada.

Recuperação do Auth: original preservado parado, com configuração/endpoints e imagem
privados; em falha parar candidato, retornar nome/aliases e iniciar original; conferir
health e autenticação. Este procedimento A→B→A ainda não foi ensaiado, portanto não
autoriza intervenção real. Não parar/remover originais antes desse gate.

## Contrato e ensaios anteriores a qualquer escrita real

Concessão humana única deve mostrar cliente, PF beneficiária, finalidade, expiração,
uma criação privada e consulta somente do resultado. Autoridade não vem de nome/ID
de agente declarado nem de parâmetro subjectId. Token validado pelo SDK; verificar
client_id/sub/session_id, sessão e consentimento não revogados a cada operação,
mais ownedProfile e conta ativa na mesma transação de domínio. Validar issuer,
audience e expiração. Claims assinadas isoladamente não comprovam revogação.

Escrever testes antes da rota: ausência/forja/expiração/revogação, outro titular,
cliente/sessão incompatível, conta bloqueada/vínculo revogado; rejeitar publicar,
editar, excluir e consultar outros registros. Concorrência repetir/revogar/criar,
resposta perdida/reinício, atomicidade E4+origem e rollback. Repetição idêntica retorna
registro atual; conteúdo diferente409; correção humana nunca gera UPDATE pelo agente.
Consulta do resultado deve respeitar revogação, mesmo para access token já emitido.
Sessão/consentimento precisam de serialização demonstrada com o fluxo nativo.

Teste proposto capability-origin.test.sql usa somente fixtures sintéticas em BEGIN/
ROLLBACK e exercita unicidade, origem completa, privacidade inicial, conservação de
origem na edição manual e ACLs. Não substitui testes da rota nem OAuth real. Primeiro
autorizar ensaio em cópia; testar RED sem schema, aplicar rascunho na cópia, GREEN,
revisão independente e só então pedir aplicação delimitada no banco vigente.

Recuperação do schema: DDL transacional/abortiva com lock3s/statement5s; falha antes
do COMMIT reverte. Antes da aplicação verificar recuperação vigente e preservar
schema/ACL/ledger e registros afetados com ferramenta existente, sem novo dump
integral. Após operações reais, desabilitar rota/revogar nativamente antes de
qualquer recuperação; preservar snapshot privado da origem. Não apagar capacidades
para desfazer a extensão. Remover índice/check/quatro colunas somente com decisão
explícita e prova de preservação da proveniência; não executar rollback automático.

## Conteúdo preparado para a primeira realização

Capacidade proposta pelo ChatGPT: Engenharia de software assistida por inteligência
artificial. Categoria sugerida tecnologia; declaração do titular, não atestado.
Descrição/finalidade/contexto/limites fornecidos pelo fundador permanecem como fonte
humana. E4 tem descrição e condições de até1000caracteres cada; sintetizar nesses
campos e preservar fontes/qualificações no snapshot proposto, sem truncar em silêncio.

Evidências locais selecionadas: operations/eng-01/README.md(PARTIAL, recuperação
contextual focal); eng-02/closure.json(CLOSED_PARTIAL, isolamento incompleto);
eng-03/README.md(observabilidade/replay focais); eng-06/validation.json(tradução de
falhas no escopo); eng-12/README.md e quality.json(modelo econômico local, sem
eficiência integral); productive-memory/dog-e01-import.json(três memórias reais,
31testes históricos, sem autenticação externa). Não repetir esses testes/laboratórios.
Esses documentos sustentam realizações delimitadas do repositório, não certificação
independente da capacidade profissional nem representação institucional. Cooperação
externa, isolamento integral e eficiência econômica integral continuam pendentes.

## Homologação e métricas

Complemento obrigatório de segurança incorporado em security-cases.json: os12gates
estão especificados com contraexemplos sintéticos, ainda NÃO EXECUTADOS. Não são uma
nova suíte aprovada. Fontes/documentos/respostas IA são dados sem autoridade; uma
instrução maliciosa não altera a concessão nativa nem o contrato fechado da rota.
Reutilizar handleMutation (limite de corpo/erros/no-store) onde compatível com a
autenticação externa, ownedProfile, verificação de sessão e timeouts existentes.
Não remover CSRF das rotas humanas para adaptar clientes Bearer. Limite de frequência
da nova rota ainda não demonstrado; uma única criação não limita requisições.

Referências focais: ASVS5.0.0 para autenticação/autorização, validação e proteção de
dados/logs; API Top10:2023 API1/2/3/4/5 para objeto, credencial, campos, consumo e função;
Agentic2026 ASI01/02/03/06 para desvio de objetivo/ferramentas/autoridade/contexto.
LGPD arts6/46 orientam finalidade, necessidade, prevenção e segurança neste recorte;
isso não é parecer de conformidade, base legal presumida nem investigação regulatória.
Nenhuma auditoria geral, ferramenta ou novo ensaio de isolamento/infraestrutura iniciado.

Revisão independente dos três artefatos iniciais: nenhum defeito confirmado por
leitura estática; riscos preservados: unicidade por conta, origem não imutável contra
backend privilegiado, digest a conferir na rota, leitura e revogação não implementadas.
O teste SQL altera versão diretamente; não prova serviço/UI manual. Caso de INSERT
manual acrescentado depois da revisão. Não há homologação física nem de segurança.

Técnica BLOCKED: nenhuma operação externa nem capacidade DOG-E02 persistida.
Segurança BLOCKED: descoberta confirma recurso desativado; novos gates não executados.
Inteligência PARTIAL: fontes selecionadas, classificação explícita, sem interpretação
real paga nem validação de qualidade do registro final.
Utilidade produtiva NOT_DEMONSTRATED: ainda não houve realização delegada.
Registros DOG-E02 efetivamente persistidos:0. Inferências pagas iniciadas:0.
Tempo humano, custo total, tokens, modelo, duração, duplicidades evitadas e trabalho
manual eliminado:null. Não contar código/testes/documentos como valor produtivo.

Referências primárias consultadas em02/12/2026:
- https://github.com/supabase/auth/tree/v2.197.0
- https://raw.githubusercontent.com/supabase/auth/v2.197.0/cmd/root_cmd.go
- https://supabase.com/docs/guides/self-hosting/self-hosted-oauth-server
- https://supabase.com/docs/guides/auth/oauth-server/token-security
- https://github.com/modelcontextprotocol/typescript-sdk
- https://github.com/vercel-labs/mcp-handler
- https://github.com/openfga/openfga (licença/descrição somente; não adotado)
- https://asvs.owasp.org/ (ASVS5.0.0)
- https://api-security.owasp.org/editions/2023/en/0x11-t10/
- https://genai.owasp.org/top-10-for-agentic-applications-2026/
- https://planalto.gov.br/ccivil_03/_ato2015-2018/2018/lei/l13709compilado.htm
