## DOG-E01 vigente — primeira carga assistida real, 02/12/2026

[Resultado focal — disponibilidade restrita](../../docs/ACERVO-RESTRITO.md#ref-e779acebebb0):3memórias privadas reais sob a presença pessoal,
com contextos documentais do perfil, A Praça e DigItap; não são três entidades locais novas.
A nova direção do fundador supera o antigo roteiro apenas comparativo abaixo, no escopo
autorizado. Fontes e pacote com IDs pessoais ficam no armazenamento privado do runtime.

A IA externa prepara o lote; a sessão titular importa pela seção “Memórias e importação
privada”, sem digitar campos individualmente. API: POST `/api/memorias/importar`, com
`agent:{id,name}`, `operationId`, `subjectId`, `purpose:ativacao_documental_privada` e
`records:[{sourceKey,classification,content}]`. `content` é MemoryContent existente;
publicação é rejeitada, todos itens precisam ser privados. Máximo10itens/262144bytes.
`classification` informada: documentada/autodeclarada/inferida/verificada/desconhecida;
“verificada” continua declaração do preparador, sem elevar autoridade ou provar fatos.

Conservar agent.id/sourceKey/operationId ao retomar o mesmo pacote. A API só cria versão1;
409 conserva conflito/correção humana e não autoriza gerar outra chave para contornar.
O lote é atômico. A identidade do agente é declarada; o beneficiário é autenticado pela
sessão normal e pelos vínculos existentes. Não transmitir cookies/senhas ou usar admin
como delegação. Uma credencial independente de agente/revogação não foi implementada.

O fundador confirmou os3registros na interface; SQL em leitura conferiu hashes/autoria/
privacidade, e a API pública negou os3IDs.31testes focais PASS. Gate independente completo
continua separado; não repetir suítes aprovadas ou iniciar outras integrações automaticamente.

# Memória produtiva no beta

E12 precisa registrar a origem privada da ação posterior. O pedido existente e a
capacidade não registram proveniência estruturada. A migration
`20261127012331_productive_memory_origins.sql` acrescenta uma referência opcional
a cada um dos dois registros E4. O evento fica no histórico da cooperação. O
backend valida realização, autoria e presença vigente. A referência não copia
relato, evidência ou condição para a projeção pública nem é entregue a quem
recebe o interesse. Capacidades e manifestações preexistentes continuam válidas
com ambas as colunas nulas. RLS forçada e grants vigentes continuam aplicáveis.

A abertura em Encontros usa a categoria declarada em comum. Trata-se de uma
sugestão determinística. Alterar, publicar ou ocultar a capacidade e manifestar
interesse continuam sendo decisões separadas.

E10 e E11 recuperam as fontes declaradas e o roteiro público a partir da
cooperação. Os planos TAP08 registram somente adaptações humanas, privadas,
mantendo a referência como texto editável. A ferramenta nunca salva a sugestão
por conta própria. Aceites, documentos e pagamentos têm seus próprios registros.

## Mudança e recuperação

Escopo remoto exclusivo do Supabase beta `looaneeqzxikneophzlv`. Antes de aplicar,
conferir destino, contrato local, recuperação e dry-run que liste somente a
migration acima. A aplicação não altera dados existentes nem grants. As duas
constraints validam registros existentes e podem adquirir locks durante o DDL.

O primeiro retorno é redeploy da interface `92e7346687d44b68bb8efbb2405d4c6a90fd8bcc`.
O retorno é compatível com as colunas adicionais. Preservar referências já
gravadas. Qualquer retirada remota de colunas exigiria autorização posterior e
exportação restrita das referências.

## Percursos para avaliação humana

Use a conta sintética autorizada da presença indicada. Mantenha as sessões da
técnica, da Distribuidora e da Casa separadas. O alias estável continua sendo
[digitap-beta-fechado-20261116.vercel.app](https://digitap-beta-fechado-20261116.vercel.app).

| Tarefa | Percurso DigItap | Tarefa equivalente no fluxo habitual |
| --- | --- | --- |
| A · Técnica | Abra [E12](https://digitap-beta-fechado-20261116.vercel.app/atividade/e4000000-0000-4000-8000-000000000012/cooperacao). Use a realização própria para revisar a declaração de tecnologia, escolha a visibilidade e procure a necessidade de reparo da balança em Encontros. Manifeste interesse de forma explícita e recarregue. A proposta de reparo é uma ação opcional na cooperação da formação. | Localize o trabalho anterior e suas condições em mensagens e documentos. Confira qual informação pode ser divulgada e mostre interesse no novo pedido pelo meio habitual. Guarde a origem da decisão. |
| B · Distribuidora | Abra [E10](https://digitap-beta-fechado-20261116.vercel.app/atividade/e4000000-0000-4000-8000-000000000010/cooperacao). Em “Experiências para a próxima ação”, leia E06 e E07. Abra a revisão logística, adapte o planejamento e recupere a origem depois de sair e entrar novamente. | Localize o pedido, a previsão e a situação da entrega nas ferramentas usadas hoje. Prepare a próxima janela de chegada e indique de onde veio a decisão. |
| C · Casa Horizonte | Abra [E11](https://digitap-beta-fechado-20261116.vercel.app/atividade/e4000000-0000-4000-8000-000000000011/cooperacao). Consulte E08, E09, E14, S13 e o roteiro da Biblioteca. Registre no planejamento o que pretende adaptar para a triagem e para a formação. | Localize os registros de materiais e o roteiro em documentos e mensagens. Prepare as duas adaptações e guarde as referências de modo que outra sessão consiga retomá-las. |

Para cada tarefa, anote o tempo até a primeira ação útil, etapas, informações
redigitadas e trocas de ferramenta. Verifique se foi possível recuperar a fonte,
o compromisso vigente e a evidência permitida. Registre também se ficou claro
quem pode ver a adaptação e quem pode realizar a próxima ação. Os resultados
dessa comparação dependem da observação do fundador.

## Evidências de execução

A migration foi autorizada especificamente e aplicada pela CLI no beta. A
recuperação atualizada restaurou 30 tabelas no clone em transação, conservando
hashes, RLS e grants. A comparação remota posterior reproduziu os 30 hashes
anteriores. O ledger confirmou a versão 20261127012331.

O QA independente de B/C/D concluiu as três adaptações explícitas. E10 passou
para plano v1 e E11 para v3, com itens anteriores e totais preservados. Rascunhar
e navegar produziram zero gravações automáticas. Outra presença recebeu 404
nos planos. Os históricos e pagamentos de cooperação permaneceram íntegros.
Relatório local sanitizado em
`/private/tmp/digitap-memory-plan-qa-7917d1c.json`.

D08 passou com uma contestação da loja sobre a realização nº 5 de E12,
recuperada pela técnica em nova sessão mobile. Os oito registros anteriores
foram preservados. O relatório está em
`/private/tmp/digitap-memory-d08-92e7346.json`.

A suíte integrada passou 1.162 testes e typecheck. Lint terminou sem erros e
com cinco avisos preexistentes. A comparação independente em Encontros observou
2,725 s no alias anterior e 2,069 s na candidata de planejamento até E12 visível.
As recargas ficaram entre 1,994 e 2,811 s. Cache e carga do servidor não foram
controlados. A amostra está em
`/private/tmp/digitap-encounters-productive-qa-7917d1c.json`.

O ciclo A passou na candidata integrada 8bb192b. A técnica vinculou sua
capacidade existente à própria realização nº 5 de E12, com publicação escolhida
explicitamente, e manifestou interesse na necessidade da balança da Casa.
O interesse persistido tem ID `b08faf66-ad07-47f4-bb35-218141cacef5`. Uma nova
sessão mobile recuperou o interesse e abriu a preparação opcional da proposta,
que permaneceu sem envio. A Casa recebeu o interesse sem a origem privada.
A outra presença recebeu 403. Perfil e descoberta públicos conservaram apenas
a declaração autorizada. Evidência em
`/private/tmp/digitap-productive-memory-cycle-a-8bb192b.json`.

A matriz detalha critérios aprovados e limites em [aceite — disponibilidade restrita](../../docs/ACERVO-RESTRITO.md#ref-2228faaa9546).

O reteste final aprovou os planos, a privacidade da origem em perfil, descoberta
e Open Graph e a retirada/restauração da capacidade pela interface. A ocultação
preservou a manifestação anterior e a origem privada. Relatórios em
`/private/tmp/digitap-memory-final-smoke-8bb192b.json` e
`/private/tmp/digitap-productive-memory-visibility-8bb192b.json`.

## Entrega

SHA hospedado `8bb192b10ba0479a31f5e3eb1938adbb83932c13`, deployment
`dpl_58N9RAHNKyRXtUgYSBpbQozoD61s`, promovido somente no projeto beta.
O projeto confirmou como único domínio
`digitap-beta-fechado-20261116.vercel.app`. O share antigo expirou e foi
confirmado bloqueado. O share da candidata integrada foi revogado pela API.

O fundador pode usar sua autenticação vigente em
[/login](https://digitap-beta-fechado-20261116.vercel.app/login) e as presenças
que já lhe são autorizadas. Os ensaios com sujeitos sintéticos utilizaram
credenciais operacionais locais protegidas. A interface exige a presença
pertinente para abrir o histórico privado. O acesso editorial não concede
automaticamente representação das partes de uma cooperação.

O ciclo A deixou um interesse ativo com origem recuperável. E10 conserva seus
aceites e a execução/pagamento abertos. E11 conserva as contribuições existentes
e os novos planos humanos. A adaptação de metodologia registra intenção de
aplicação. A observação de eficácia, impacto e diferencial humano permanece
pendente.

Após a promoção, a API confirmou o alias estável no deployment integrado.
O host individual em sessão limpa exigiu Vercel Authentication. A API de leitura
de protection-bypass do host individual respondeu Not Found, impedindo obter
uma contagem direta de shares. A revogação do acesso temporário retornou sucesso.

O smoke independente no alias estável passou em desktop e mobile para
home → Encontros → E12/balança e S09 com cinco relatos. O login contextual e
uma nova sessão desktop da técnica recuperaram a origem e o interesse após
recarga. O preview sem bypass respondeu 302 para autenticação Vercel.
Evidência em `/private/tmp/digitap-productive-memory-stable-smoke-8bb192b.json`.


## Benchmark de recuperação e reutilização — 01/12/2026

**PARCIAL: navegador bloqueado antes da navegação (SIGTRAP); backend/Auth local
medidos separadamente. Não é benchmark ponta a ponta nem validação humana.**
[Consolidação](benchmark-20261201.json), [brutos lote1](benchmark-20261201-raw.json),
[brutos lote2](benchmark-20261201-repeat01-raw.json),
[preflight Chromium protegido](browser-benchmark-preflight-20261201.json).
Instrumentação focal no teste existente de integração/config Vitest e serviços reais:
`tests/integration/productive-memory-benchmark.database.test.ts`. Não há telemetria
instalada, mudança de produto, extension/schema, container novo ou serviço pago.

Reprodução somente na stack local existente56151/56152, com autorização para fixtures
sintéticas próprias. Guardas recusam outro destino, resíduos anteriores do namespace
ou sobrescrita de resultados. A preparação1110ideias/4contas e o warmup ficam fora
das distribuições. Cada volume é isolado por titular;20iterações por volume/lote,
dois lotes, cache aquecido, ordem ascendente, sem controle de carga/GC. Cada ideia é
curta; alvo com duas revisões de decisão. Não generalizar para textos máximos/acervos reais.

```sh
DIGITAP_MEMORY_BENCHMARK=1 A_PRACA_ALLOW_FIXTURE_CLEANUP=1 DIGITAP_MEMORY_BENCHMARK_OUTPUT=operations/productive-memory/benchmark-NOVO-ID-raw.json ./node_modules/.bin/vitest run --config vitest.database.config.ts tests/integration/productive-memory-benchmark.database.test.ts
node --test operations/productive-memory/benchmark-summary.test.mjs
node operations/productive-memory/benchmark-summary.mjs
```

Escolher um NOVO-ID explícito preserva resultados; o consolidador acima reproduz os
dois lotes fixados desta campanha, sem executar rede/fixtures. `benchmark-summary.mjs`
reutiliza `simulate` da ENG-12 com fração IA0 e demais premissas desconhecidas. Isso
produz inferência marginal0 e custo total null, não uma fatura/ROI ou infraestrutura
gratuita. Resultados técnicos automatizados não equivalem a aceite do fundador.

Cobertura: Auth real pelo SDK local (entrada/saída/nova entrada), listagem própria,
recuperação vigente/histórico/autoria no DB, atividade privada/fotografia de origem,
retomada pelo serviço e recusa de outra conta. O ator do serviço é injetado a partir
da identidade Auth verificada; não foram exercitados cookies/redirects/DOM do Next.
Os26SQL instrumentados incluem1consulta diagnóstica de autoria e excluem controles
transacionais e SQL interno do Auth. Bytes JSON são projeção serializada, não HTTP/RSC
ou protocolo PostgreSQL. CPU/RSS pertencem ao worker de benchmark, incluindo overhead;
não são CPU/memória do servidor, browser, DB ou custo de produção. Mediana convencional,
p95 por posição ceil(.95*n), sem intervalo de confiança; Auth tem n1/volume/lote.
Não somar linha backend-total novamente às etapas ou somar maxRSS de processos. Em
`resourceUsage`, CPU é expressa em microssegundos e maxRSS em KiB; nas amostras,
RSS de endpoints é em bytes. Os zeros estruturais dos outros campos de
backend-total nos brutos são normalizados para null na consolidação.

## DOG-E01 — comparação manual pelo fundador (preparada, não executada)

Reutilizar a [ficha de observação existente — disponibilidade restrita](../../docs/ACERVO-RESTRITO.md#ref-ef77e2c5ba60),
sem criar outro formulário. Esta comparação do próprio fundador não é G6 independente.
Usar apenas decisões empresariais não sensíveis, de sua autoria ou com autoridade
para consultar, em ambiente/conta já autorizados. Não importar conversas/arquivos
privados nem registrar senhas, nomes de terceiros ou conteúdo empresarial no Git.
O agente não cria dados reais, não opera a sessão nem delibera em seu lugar.

Tarefa neutra, antes de dar nomes de funções ou rotas: **“Recupere uma decisão
empresarial que continua valendo, mostre qual versão foi substituída, quem decidiu
e onde está a fonte; use-a para preparar a próxima atividade privada e retome isso
após sair e entrar novamente.”** Registrar o primeiro caminho escolhido sem ajudar.

Comparar com seu método habitual de arquivos/conversas: executar tarefa equivalente
em ambos, anotando ordem e familiaridade. Preferir duas decisões de dificuldade
semelhante e alternar a ordem DigItap/habitual; se usar a mesma decisão, registrar o
efeito de já conhecê-la. Não afirmar causalidade ou representatividade com um participante.

Na ficha, marcar separadamente tempo de busca, conferência de vigência/autoria/fonte,
preparo da atividade, retomada após nova autenticação e total; anotar passos,
redigitações, erros, auxílio, troca de ferramentas, confiança e resultado aceito.
Não preencher resultados antecipadamente nem contar tempo automatizado como esforço
humano. Se autorizado e disponível, uma segunda conta sintética própria confere a
negação; indisponibilidade fica NÃO OBSERVADA, nunca acesso a registros de terceiros.

Somente depois da descoberta, se necessária uma pista, indicar a jornada existente
`/meu-espaco/ideia` e registrar a intervenção. Registrar vantagem, desvantagem ou
nenhuma diferença nas palavras do fundador. Custo/hora só entra se informado;
economia financeira/custo unitário permanecem null sem tempo e tarifas observados.
Não iniciar IA paga, publicação, convite, migração ou mudança de ambiente para completar
DOG-E01. Encerrar as próprias sessões criadas e guardar apenas síntese sanitizada.


## Uso humano local — Garagem / 01/12/2026

**BLOCKED antes da inicialização; nenhum dado real importado.** Worktree
`digitap-dev`, branch `dev/digitap`, HEAD `d634fc52ad5dc1e2ccffe221b4d5f159148d0ee4`;
patch anterior integralmente preservado. Benchmark encerrado, sem novas fixtures,
medições sintéticas, Chromium automatizado, alterações de produto ou credenciais.

Reprodução operacional somente leitura, usando os instrumentos existentes:

- `npm run beta:check`: exit1. Após permitir somente a consulta local do executor,
  conectou ao PostgreSQL e encontrou pendentes
  `20261127222933_commercial_requests.sql`,
  `20261128184538_interpretation_operations.sql` e
  `20261129033405_restrict_portfolio_author_backend_privileges.sql`.
  O preflight interrompe antes de iniciar Next; não aplicou DDL nem limpou registros.
- `node scripts/e2e-server.mjs`: exit1, `Diretório não autorizado.`, linha47,
  antes de consultar a stack/iniciar filho. A allowlist não inclui esta worktree.
  Reproduzido como teste do ponto de entrada, sem remover a guarda.
- GET loopback `/auth/v1/health` em56151:200; GET `/login` em3215:
  ECONNREFUSED. Consultas iniciais no sandbox deram EPERM; repetidas mediante
  aprovação de acesso somente leitura. Nenhuma tentativa de autenticar pessoa,
  ler contas, redefinir senha ou extrair credenciais.

O [procedimento local existente](../../docs/operacao/BETA-FECHADO-LOCAL-E-HOMOLOGACAO.md)
é `npm run beta:check` seguido de `npm run beta:demo`; o supervisor vincula somente
127.0.0.1:3215, usa credenciais da stack em memória e Gateway simulado fail-closed.
Não substituir por `npm run dev` sem o ambiente validado nem usar `local:start`,
que permanece explicitamente bloqueado. O endereço pretendido é
http://127.0.0.1:3215/login, seguido de `/meu-espaco/ideia`; **não está disponível agora**.
Auth saudável não comprova login/cookies/área privada; credenciais remotas não
são automaticamente contas locais. Cadastro/confirmacão local e recuperação
existem na interface; reutilizar conta local própria, se existente, sem redefinição.
Nenhuma conta do fundador foi procurada ou validada nesta missão.

Menor desbloqueio proposto: autorizar correção focal da allowlist do supervisor
para esta raiz exata, com regressão RED/GREEN, mantendo loopback e transporte
fail-closed; e revisão de alinhamento das três migrations locais, com recuperação
verificável e dry-run, antes de qualquer pedido específico de aplicação no banco
127.0.0.1:56152/postgres. A missão atual proíbe migrations: não aplicar nem omitir
entradas do ledger para satisfazer o preflight. Ausência dessas versões no ledger
não prova falha de cada função manual, mas impede o procedimento seguro vigente.
Há alteração de ACL entre as pendências; não tratar como mero ajuste de metadados.

### Tarefa concreta preparada para o fundador (após desbloqueio)

Escolha nos seus documentos da candidatura uma decisão empresarial não sensível,
por exemplo o público e o problema priorizados, **somente se essa for uma decisão
realmente tomada**. Não usar o CSV da inscrição nem importar documentos integrais.

1. Entre com sua conta local própria em `/login`. Abra Meu espaço → Minhas ideias.
   Busque uma nota existente pelo tema. Se ainda não existe, registre você mesmo
   uma síntese curta privada, com título, decisão vigente, data efetivamente
   conhecida, autoria humana, título/data/versão da fonte e localização original.
   Diferencie sua decisão de sugestões recebidas de IA e de versões superadas.
2. Salve o rascunho sem interpretar com IA. Use Retomar → Consultar decisões para
   registrar somente a decisão que você tomou. Alterações da mesma decisão usam
   a mesma chave; consulte Histórico de decisões. Não fabrique uma versão anterior
   apenas para demonstrar histórico. O momento do registro não é a data histórica
   da decisão; declare esta no texto quando conhecida.
3. Em outra ideia, recupere a nota e adicione explicitamente a referência privada.
   Prepare uma próxima ação concreta, por exemplo validar o problema priorizado
   com um potencial cliente, sem inventar resultado realizado ou compromisso.
   Use “Usar esta ideia para criar uma atividade”, revise a origem e salve somente
   o rascunho privado. Não enviar/publicar. Saia, entre de novo e retome o rascunho
   e a origem; registre dúvidas/intervenções na ficha DOG-E01 já vinculada acima.

Incorporação documental existente é **manual e seletiva**, sem importador genérico
comprovado nesta jornada. Em Meu espaço → presença própria → “Minhas memórias e
conhecimentos”, “Registrar memória ou conhecimento” aceita síntese, natureza,
fontes (título, autoria, tipo, data, URL pública opcional, licença/páginas), limites
e visibilidade privada inicial. “Corrigir ou retirar compartilhamento” preserva
versões e “Consultar histórico privado” distingue quem registrou da autoria da
fonte. Não preencher URL com links privados/de sessão e não marcar “Compartilhar
publicamente esta versão”. Upload de evidência em realização é outro percurso;
não é importação automática de decisões nem substitui referência/autorização.

Minhas ideias e Memórias são acervos distintos: a busca de ideias não pesquisa
automaticamente todas as memórias/documentos. Nas ideias, referências são
manualmente declaradas; não há arquivo completo de todas as revisões do texto.
O histórico de decisões e a fotografia de origem da atividade são específicos.
Nenhum conteúdo do Garagem foi consultado, transferido ou publicado pelo agente.
Aceite humano permanece pendente; duração, tokens e custo desta missão: null.


Preparação posterior: [desbloqueio focal A/B — disponibilidade restrita](../../docs/ACERVO-RESTRITO.md#ref-3c96084517ad). O patch do
supervisor permanece separado e não aplicado; ensaio/backup e aplicação têm
autorizações distintas. As falhas históricas acima permanecem válidas.


Execução A/B1 autorizada: [recibo — disponibilidade restrita](../../docs/ACERVO-RESTRITO.md#ref-18b3e6c247d3). Supervisor
GREEN38; B1 interrompido no gate de acesso, sem backup/clone ou migration. Banco
e aplicação continuam sem alinhamento/inicialização; DOG-E01 aguarda desbloqueio.


Estado atual após manutenção autorizada da rede: [FAIL e recuperação incompleta — disponibilidade restrita](../../docs/ACERVO-RESTRITO.md#ref-45d2bd39718d).
Seis serviços locais estão pausados, sem portas publicadas; não iniciar DOG-E01,
Next, B1 ou B2. Nenhum restart/recriação está autorizado. Histórico anterior preservado.
