<!-- cons01:current:start -->
# Candidata local de Beta operacional — 25/12/2026

## Retomada focal — rotas humanas e cooperação v3b — 25/12/2026, 22:38 BRT

- Base hospedada preservada: `b233f70765b9547d370a42e487a195cbf1d9ebf2`, deployment Beta `dpl_BM1L1ypEb958nweNme8NfgzjmVFN`. Candidata local de aplicação: `9f6c697ebe0acc11d421c13c04ef8c7b5762e731`, descendente da base; as correções focais estão nos commits locais `87abe8bea5247e4ea7c5f62e12f15a18e5c506bd` e `fbbc0a20e8ec567f70a2b366d7cceafc366c6d52`, branch `candidate/coop-http-v3b-route-fixes`. Diff integral sanitizado e SHA-256 em [PR #46 #8081626425](https://github.com/MMaia-jr/digitap/pull/46#issuecomment-8081626425); revisão Muse solicitada diretamente no cliente, ainda não presumida concluída. Nenhum deployment, DDL, ACL, mandato ou variável hospedada foi alterado.
- Consulta somente leitura ao projeto Supabase Beta ativo: a conta Auth do titular consultado tem e-mail confirmado; `contas_acesso` está ativa, com papel `editor`, sem organização; há vínculo atual de titular de pessoa física com `ler_privado`, `editar` e `enviar`, cadastro pessoal correspondente e três projetos. `/dashboard` é a área institucional e `institutionalState()` a recusa corretamente para essa conta; `/dashboard/pessoa-fisica` é a área pertinente. Não alterar papéis ou titularidade para eliminar a mensagem.
- Delta local: `src/app/dashboard/page.tsx` redireciona de `/dashboard` para `/dashboard/pessoa-fisica` somente quando a autorização institucional nega **e** `personState()` confirma vínculo pessoal válido. A negativa sem vínculo permanece. `tests/components/registered-dashboard-taps.test.tsx` acrescenta as duas contraprovas. Verificação: arquivo focal 12/12 PASS, `npm run typecheck` PASS, `git diff --check` PASS. O efeito hospedado e as outras rotas com falha ainda não foram observados sob sessão autenticada; as guias acessíveis estavam no login/recuperação.
- O catálogo hospedado Beta contém dados de atividades e projetos, mas **não** contém `digitap_beta.admissions`, `comunidades_privadas`, `grupos_privados`, `comentarios_grupo_privado`, `mandatos_codex_grupo`, `vinculos_clientes_coop` ou `memorias_grupo_privado`. Portanto a v3b local não pode realizar Muse → Codex → Muse nessa Beta sem reconciliar schema, ACL/RLS, papel SQL efetivo, candidata e autorização focal de aplicação. A consulta administrativa ao catálogo não prova o papel da conexão runtime. `SUPABASE_DB_URL` Secret não foi lida nem exibida; a configuração pública de Auth aponta ao projeto Beta ativo.
- Logs PostgreSQL da Beta registraram SQLSTATE `42P01` na consulta de recuperação que unia `auth.users` a `digitap_beta.admissions`; também houve `42P01` numa leitura de `comentarios_grupo_privado`. Isso confirma ausências materiais distintas, sem atribuir todas as telas de erro à mesma causa. Delta local adicional em `src/lib/beta-admissions/admission.server.ts`: consulta primeiro o Auth do titular; para os demais endereços, só consulta admissões se a tabela existir, mantendo negativa para não admitidos. TDD focal: 3 RED antes da alteração, 3/3 PASS depois; conjunto focal com a navegação 15/15 PASS, typecheck e diff check PASS. Não houve novo envio de e-mail nem operação hospedada.
- Próximo ato: qualificar o papel/destino runtime pela sonda focal já preparada e revisada, somente se autorizada para implantação; preparar migração baseada no catálogo real e reversão não destrutiva; obter revisão focal e autorização hospedada consolidada antes de aplicar. O ciclo real e a recuperação cruzada seguem **BLOCKED**, não simulados.
- Uma guia autenticada foi aberta pelo titular durante esta execução: `https://beta-homolog.digitap.com.br/` retornou JSON `403 {"message":"Acesso indisponível."}`. A origem exata é `src/proxy.ts`: a Beta fechada recusava todo `contas_acesso.papel` diferente de `publicador` antes do roteamento, embora o titular pessoal existente esteja como `editor` e `personStateForUser()` já aceite `editor` mediante vínculo válido. Delta local adicional no proxy aceita `editor` **apenas** quando `isBetaOwner(user.id)` confirma o titular configurado; preserva conta ativa, ausência de organização, presença válida, Auth confirmado, admissão, host e negativas. Contraprovas focais: RED antes da alteração; depois, titular válido passa, outro editor e presença inválida recebem 403. Arquivo focal do proxy 42/42 PASS; conjunto pertinente 57/57 PASS, typecheck e diff check PASS. A verificação é local; o deployment antigo continua negando até revisão e autorização de implantação.
- **Isolamento SQL pendente:** nos logs do banco, as consultas ausentes que correspondem ao código da Beta aparecem sob o usuário SQL `postgres`; o catálogo mostra que esse papel tem `BYPASSRLS=true`. Isso não equivale à sonda transacional de `session_user/current_user`, nem prova todas as rotas, mas é evidência suficiente para impedir habilitar a cooperação v3b sob essa conexão sem qualificação e isolamento do papel. O papel experimental não bypass existente não foi reaproveitado por presunção. No Vercel Production Beta, as flags cooperativas continuam ausentes; `SUPABASE_DB_URL` permanece Secret. Próximo portão material: identificar/qualificar a conexão e preparar papel exclusivo de menor privilégio, políticas aplicáveis e configuração restrita somente à Beta para revisão e autorização focal. Não ampliar privilégios do papel compartilhado nem aplicar SQL fixture diretamente.

## Execução autorizada beta-homolog — 25/12/2026, 16:05 BRT

A candidata `b233f70765b9547d370a42e487a195cbf1d9ebf2` foi implantada uma vez no projeto Vercel de Beta `digitap-beta-fechado-20261116`, deployment `dpl_89wgTB6TQKiSwHoHJ5JEsnCqZzJw`, estado `READY`. O root project `digitap`, a Preview MARCOS-01, código, dados, RLS e mandatos não foram alterados. `APP_ORIGIN` foi passado como override somente desse deployment; nenhuma variável de projeto foi editada. Plano Hobby e máquina `basic`; nenhum add-on/upgrade ou cobrança iniciada.

O domínio foi anexado ao projeto e confirmado pelo Vercel. A integração Cloudflare Domain Connect criou somente o CNAME `beta-homolog` para o alvo Vercel e um TXT de verificação `_vercel`, ambos DNS-only; raiz e `www` não foram alterados. `vercel domains verify` retornou configuração correta.

**Smoke test não passou.** A URL customizada responde HTTP 503 JSON da aplicação, sem página de autenticação da Vercel. A URL direta `.vercel.app` continua protegida pela autenticação Vercel. Assim, o host custom não exige Vercel Auth, mas a autenticação própria DigItap não pôde ser demonstrada: `/`, `/login`, `/auth/confirm` e `/dashboard` retornaram 503. Log runtime sanitizado registrou `public_activities_query_failed XX000`. Uma consulta somente leitura feita por Management API administrativa em outro projeto ativo (o do backup) retornou resultado; ela não reproduz o usuário/runtime deste deployment e não explica o `XX000`.

A leitura protegida do ambiente Production confirmou que `NEXT_PUBLIC_SUPABASE_URL` da implantação referencia um projeto Supabase de nome `digitap-beta-fechado-20261116`, estado `INACTIVE`. O backup/restauração renovado anteriormente é de outro projeto ativo e **não** cobre esse backend. A variável `SUPABASE_DB_URL` permanece Secret no Vercel; não foi revelada. O pull temporário omitiu o valor Secret e o arquivo foi apagado sem registrar credenciais. A enumeração de variáveis Production também não encontrou `DIGITAP_BETA_PERIMETER=closed`, `DIGITAP_ACCESS_MODE=invite-only` nem allowlist/seleção de participantes. O código do candidate falha fechado sem esse gate; não foi acrescentado nem presumido.

Uma inclusão de callback de autenticação foi feita por engano no projeto Supabase ativo que não é backend dessa implantação; foi revertida imediatamente, comparando o estado atual com a cópia local protegida, e a allowlist anterior foi confirmada byte a byte. Nenhuma outra configuração Supabase permanece alterada.

**Limite e retomada:** não migrar credenciais nem apontar a Beta para outro banco por inferência. A menor decisão pendente é o fundador definir se autoriza recuperar o backend Supabase original inativo (somente após confirmar retomada sem custo e backup próprio/restaurável) ou trocar o backend da Beta para o projeto ativo após reconciliação explícita de dados, credenciais e RLS. Só então configurar o gate fechado de identidade para a implantação e repetir o smoke. Rollback da aplicação sem novo build: `vercel rollback digitap-beta-fechado-20261116-pzfvtvfj4-digitap.vercel.app --scope digitap`. O DNS/attachment permanecem reversíveis, mas não executar outro rollback/configuração sem a escolha do backend; nenhum dado foi escrito.
Recibo técnico sanitizado na PR #46: https://github.com/MMaia-jr/digitap/pull/46#issuecomment-8074532665.


## Atualização focal — 25/12/2026, 15:42 BRT

Esta atualização substitui as observações anteriores deste bloco sobre acesso Cloudflare, uso Vercel e renovação do backup. Nenhuma mudança hospedada foi feita.

**Backup versionado e custódia:** renovado no volume cifrado existente, sem substituir `beta18-backup`. O dump novo é `beta18-backup-20261225/produto.dump`, 501.014 bytes, SHA-256 `1ec1bc4571f45a0460cb256684e53c46ccf2e8f9db9e76eb3fb1f95820b8dd9b`; o índice interno verifica seis artefatos de payload. O snapshot antigo continua íntegro com SHA-256 `b828d038f7846beb5afbc6454bc813d00f25d974d84dbb41cc53ef33da9c4444`. A restauração isolada PostgreSQL 17 terminou `RESTORE_OK`: 27 migrations, 51 tabelas e 151 políticas conferidas, cluster encerrado e volume desmontado. O dump conserva o escopo existente (`public`, `digitap_beta`, `supabase_migrations`) e projeção mínima de identidades; a dependência exata do schema/função `mctc_private` necessária às políticas foi guardada cifrada. Leitura atual da Beta encontrou 0 linhas de `entries`, `journeys`, `resources`, `memory_refs` e `requests` em `mctc_private`, e 1 linha sistêmica em `revision`. Isso confirma a ausência de conteúdo MCTC de usuário no snapshot; não declara que o dump reproduz esquemas fora do escopo original. O papel temporário read-only foi encerrado pela API oficial `DELETE /v1/projects/{ref}/cli/login-role` (HTTP 200) e uma leitura posterior confirmou zero papéis `cli_login_*`; o TTL não foi usado como substituto de revogação. A execução inicial do script detectou um `KeyError` no verificador de encerramento após concluir o dump; a revogação explícita e a conferência independente foram concluídas logo depois. O script versionado foi corrigido para tratar a resposta da API e o formato do catálogo. Verificador de restauração: `projects/digitap-local-evidence/mctc-retomada-c2003dce/backup-beta-minimo/restore-resume-20261225.py` (SHA-256 `6b66f26c09c683007159d25dbea0126164ef9466e72761188bd37d2e8540f6c5`). Script de captura versionado: `backup-focal-20261225.py` (SHA-256 `4b628cdf3e687fde09d8a5dd9698461f15cfa0ce9c186ceff2173f7a9ed434de`). Chave e dump permanecem apenas na custódia privada local.

**Economia observada:** o painel Vercel mostra o time `digitap` no Hobby e, nos últimos 30 dias, CPU ativa 1h37m/4h, invocações 112 mil/1 milhão, memória provisionada 18,5/360 GB-h, transferência de origem 638,9 MB/10 GB e transferência total 1,21/100 GB; armazenamento de functions 2,05/10 GB, deployments 107,29 MB/10 GB. Cloudflare mostra a zona `digitap.com.br` Free com 14/200 registros. O projeto Supabase Beta permanece no Free e ativo/saudável. Nenhum upgrade, add-on, compra ou despesa adicional ocorreu.

**DNS e candidata:** a sessão Cloudflare está autenticada e a zona `digitap.com.br` foi inspecionada em leitura. O registro existente da raiz e o de `www` permanecem inalterados; não há registro `beta-homolog` e não houve mudança DNS. A leitura Vercel anterior confirma que o domínio candidato ainda não está associado ao projeto Beta e não resolve. O alvo CNAME informado pelo Vercel CLI é `5c1ede54b00609d9.vercel-dns-017.com`, DNS-only (Cloudflare proxy desligado). A candidata local identificada continua no commit `b233f70765b9547d370a42e487a195cbf1d9ebf2`; o deployment Beta anterior preservado é `digitap-beta-fechado-20261116-pzfvtvfj4-digitap.vercel.app`. MARCOS-01 e o projeto de produção raiz `digitap` não foram alterados.

**Portão restante:** a candidata ainda não foi implantada, o domínio ainda não foi anexado no Vercel e o redirect Supabase `https://beta-homolog.digitap.com.br/auth/confirm` ainda não foi acrescentado à allowlist. A autorização seguinte deve nomear explicitamente: (1) deploy manual do commit candidato somente no projeto `digitap-beta-fechado-20261116` em seu ambiente Production de Beta; (2) anexar `beta-homolog.digitap.com.br` somente a esse projeto; (3) definir `APP_ORIGIN` somente no escopo Production desse projeto, preservando o valor anterior para rollback; (4) acrescentar somente a URL de confirmação acima à allowlist Auth Supabase existente; (5) criar somente o CNAME `beta-homolog` para o alvo informado, DNS-only. Não reconectar Git, alterar Preview/MARCOS-01, projeto raiz, domínio raiz, registros existentes, produção, RLS, credenciais ou dados. Smoke test: abrir a URL, autenticar o titular pelo DigItap e conferir leitura/retomada; não emitir mandatos nem publicar conteúdo. Rollback de aplicação: `vercel rollback digitap-beta-fechado-20261116-pzfvtvfj4-digitap.vercel.app --scope digitap`; rollback de config: restaurar o valor Production anterior de `APP_ORIGIN`, remover apenas o callback acrescentado e retirar o CNAME/domínio Beta. Rollback de dados é distinto: o dump é pre-deploy, a restauração local não prova execução de `pg_restore` hospedado; qualquer restauração destrutiva de dados exige decisão própria. Nenhuma dessas operações está autorizada ainda.

Preservação da worktree: as alterações já staged (105 arquivos, 4.577 adições/235 remoções, sem arquivos com nomes de segredos) foram registradas localmente em `beta-operacional-candidata-20261225`, commit `b233f70` (`feat(beta): checkpoint closed operational candidate`). A worktree original não foi limpa: mudanças unstaged e não rastreadas continuam presentes. Esse commit é checkpoint identificável, não revisão externa, homologação integral nem publicação. O delta Muse → Codex → Muse posterior permanece fora do commit e referenciado no comentário #8072370981.

Host candidato suportado pelo código: `beta-homolog.digitap.com.br` (`src/lib/supabase/config.server.ts`, lista `betaHosts`). `beta.digitap.com.br` não foi adotado. O Vercel CLI confirmou que o projeto Beta existente tem a Preview MARCOS-01 `READY`, sem alias, e existe projeto Vercel separado `digitap-beta-fechado-20261116`. O domínio raiz `digitap.com.br` está associado ao projeto `digitap`; `beta-homolog` não está associado e não resolve no DNS observado. A conta Vercel vê domínio raiz registrado com nameservers Cloudflare, mas esta sessão não confirmou acesso/titularidade do titular para editar DNS. Não houve mudança de domínio/DNS/deployment.

**Backup próprio recuperado:** a custódia ASTRA existente contém `custodia-beta.sparsebundle`, cifrada, com dump datado de 2026-12-22 19:36 -03, SHA-256 `b828d038f7846beb5afbc6454bc813d00f25d974d84dbb41cc53ef33da9c4444`. `restore-resume.py` validou os checksums e restaurou em PostgreSQL 17 local isolado da rede: `RESTORE_OK`, 27 migrations, 51 tabelas e 5 políticas; o cluster foi parado e o volume desmontado. Em comparação somente leitura com a Beta em 2026-12-25, o ledger de 27 migrations ainda coincide, mas as cardinalidades divergem no conjunto de 51 tabelas. Logo o backup é íntegro e restaurável como snapshot, mas está **defasado para rollback integral dos dados atuais**. Nenhum backup novo foi criado. A comparação GET da Management API confirmou plano Supabase Free, projeto ativo/saudável e tamanho atual de banco de 17.077.363 bytes. O script existente de atualização cria um login temporário de leitura por API e exige destino de arquivo vazio; para preservar o snapshot antigo, a próxima cópia deverá usar nome versionado dentro do mesmo volume cifrado. Essa escrita de custódia e emissão temporária não foram autorizadas nesta etapa. A tela Supabase “No backups” refere-se aos backups gerenciados, não à custódia local.

**Vercel:** em 2026-12-25 `vercel teams ls` confirmou o time `digitap` no plano Hobby. `vercel billing usage` não retorna dados de faturamento para esse período; isso não invalida o plano, mas também não atualiza as métricas. O recibo público [#7994258166](https://github.com/MMaia-jr/digitap/pull/46#issuecomment-7994258166) documenta Hobby em 2026-12-23; a observação anterior fornecida na conversa de 2026-12-24 apontou consumo abaixo dos limites. A operação não usa upgrade, compra de domínio ou add-on. A documentação atual do Vercel descreve Hobby como gratuito e com pausa ao atingir os limites. Não alegar que os números de 2026-12-24 foram reobtidos hoje. A API read-only do projeto confirmou proteção Vercel Auth no escopo legado Standard (`prod_deployment_urls_and_all_previews`), sem Password Protection nem Trusted IPs. Segundo a documentação Vercel, URLs Preview e deployment continuam protegidas, enquanto a URL de produção atualizada/custom domain fica pública; isso preserva a proteção de MARCOS-01 e permite o host próprio sem conta Vercel, com autenticação do DigItap. A opção não foi alterada.

**DNS e autenticação:** verificação somente leitura do Vercel confirmou que `beta-homolog.digitap.com.br` ainda não está anexado ao projeto Beta. O Vercel recomenda CNAME `beta-homolog` → `5c1ede54b00609d9.vercel-dns-017.com.` com proxy Cloudflare desligado (`disableProxy=true`); após anexar o domínio, conferir novamente o destino emitido pelo Vercel antes de salvar no Cloudflare. Nameservers atuais do domínio são Cloudflare. A guia Cloudflare disponível está em `/login`, sem sessão; não há token local nem certificado `cloudflared`. Nenhuma alteração DNS/domínio foi feita. A inspeção de nomes de variáveis do Vercel confirmou que `APP_ORIGIN` e as variáveis de runtime já existem nos escopos Production/Preview, sem ler seus valores. A leitura somente GET do Auth config Supabase mostrou que o novo host não está na allowlist de redirect nem é o `site_url`; o fluxo do código retorna a `/auth/confirm`. O delta mínimo futuro é anexar o host apenas ao projeto Beta, atualizar apenas o `APP_ORIGIN` Production da Beta, acrescentar `https://beta-homolog.digitap.com.br/auth/confirm` à allowlist existente da Beta, e manter MARCOS-01/produção intactos. Proteção do deployment Vercel para o host está **não verificada**; não presumir acesso público sem Vercel Auth.

**Rollback:** o projeto Beta existente tem 48 deployments Production listados; o mais recente anterior é `READY`, criado em 2026-12-19, na URL direta `digitap-beta-fechado-20261116-pzfvtvfj4-digitap.vercel.app`. Após um futuro deployment autorizado, a volta da aplicação é a operação Vercel `vercel rollback digitap-beta-fechado-20261116-pzfvtvfj4-digitap.vercel.app --scope digitap`, sem build novo; isso não altera o projeto de produção `digitap` nem MARCOS-01. Rollback dos dados é separado: o snapshot local pode ser restaurado offline, mas não corresponde às cardinalidades atuais; não usar para restaurar dados hospedados. Primeiro obter um backup atual por mecanismo autorizado; restauração hospedada exige decisão própria. Estado: candidata local identificada; operação final ainda não pronta. Dependências concretas: Cloudflare sign-in para ler a zona e confirmar plano; refresh do backup, cujo procedimento existente emite um papel temporário de leitura e precisa gravar um nome versionado no mesmo volume cifrado; allowlist Auth Beta com URL `/auth/confirm`. Sem alterações hospedadas, deployment, DNS ou custos nesta retomada.

# Continuidade imediata — ciclo web Muse → Codex → Muse (25/12/2026)

Retomada do pedido do fundador para completar a operação web na atividade existente. O delta anterior `coop-web-local-1` e seus quatro testes-base permanecem preservados; este incremento adiciona a modalidade `museFirst` ao contrato já existente de admissão. A solicitação confirmada pelo titular é a fonte do mandato Muse (`finalidade=solicitar`); a contribuição Muse tem ID reservado e, na mesma transação, vincula um mandato individual Codex àquela contribuição. A recuperação verifica a fonte, o grupo, a identidade do titular e os dois IDs de contribuição. A extensão SQL mantém o mesmo vínculo; a readmissão requer vínculo histórico revogado, nova fonte posterior à revogação, limite de uma hora e não altera a linha revogada.

Arquivos: `src/lib/discussions/coop-admission.server.ts`, `src/lib/discussions/codex.server.ts`, `src/app/api/beta/codex/route.ts`, `operations/private-community/schema-coop-review.sql`, `operations/private-community/schema-muse-regrant-review.sql`, `tests/auth/coop-muse-first.test.ts`. Hashes atuais obtidos com `shasum -a 256`; não representam SHA de commit. Teste focal novo 4/4 PASS; typecheck e `git diff --check` PASS.

Bloqueios: o socket/fixture PostgreSQL descartável não está disponível nesta sessão; a extensão SQL não foi exercitada nele. Não foi encontrado canal autenticado verificável para entregar em privado a concessão ao cliente real Muse; `muse sessions --json` lista zero sessões locais e não representa o cliente remoto. Nenhum mandato ou configuração hospedada foi alterado. A revisão do delta atualizado ainda não foi obtida. Sem evidência atual de backup restaurável, franquia atual R$0 ou rollback preparado, a candidata não está pronta para disponibilização.

Próxima retomada: recuperar socket descartável já autorizado e qualificar apenas a finalidade `solicitar`; disponibilizar os bytes atuais a revisores independentes; resolver a entrega privada da concessão por canal real do Muse. Em seguida, preparar isolamento, backup/quota/rollback da Preview existente e solicitar autorização focal da operação hospedada. Até lá, ciclo real pela internet permanece BLOCKED.

# Atualização de continuidade — 25/12/2026

A síntese de recuperação patrimonial desta sessão está em [RECUPERACAO-INTEGRAL-2026-12-25.md](RECUPERACAO-INTEGRAL-2026-12-25.md). Ela reconcilia fontes públicas seletivamente e marca as fontes privadas/operacionais que não puderam ser verificadas; não altera autorizações nem substitui a conferência atual de Git/estado hospedado. O ciclo histórico ALE–Muse está em [PR #46 #8001254512](https://github.com/MMaia-jr/digitap/pull/46#issuecomment-8001254512); a direção de operação cotidiana está em [#8061477044](https://github.com/MMaia-jr/digitap/pull/46#issuecomment-8061477044), condicionada aos portões e autorização focal ali descritos.

# DigItap — retomada imediata

**Continuidade do pivot web — delta integrado coop-web-local-1:** pacote exato entregue à equipe em https://github.com/MMaia-jr/digitap/pull/46#issuecomment-8071976256 (ZIP base64 + manifesto; SHA-256 `08bd44aab2a3126c495642db4acc454bd89284286bcb082f36b67afe80e53b40`). Recuperação independente pelo GitHub API e verificação dos sete hashes PASS; recebimento/revisão de GPT/Muse/Claude externo não presumidos. Cópia local na custódia existente `../digitap-local-evidence/coop-web-20261225/`. Não foi enviada ao Drive nesta execução.

O adaptador web agora reaproveita a concessão individual em cookie HttpOnly/Secure/SameSite=Strict por no máximo dez minutos, limitado à vigência; cada POST revalida mandato/vínculo/revogação e exige CSRF. GET com cookie apenas apresenta retomada por POST, sem consumir concessão. Não há ativação de uso único implementada nem teste de cookie do cliente Muse. A recuperação de contribuições exige par e fonte exatos, por configuração de reviews locais ou janela cooperativa hospedada existente; CTE comum impede devolver o ramo Muse com âncora Codex divergente. Erro preserva rascunho e botão de conferência sem reenvio, com status do contrato; corpo reutiliza limite MCP 8s/32KiB; nenhuma credencial é devolvida no HTML. Readmissão usa seletor exato compartilhado com guardas existentes, sem ativar globalmente vínculos revogados.

Verificação nova pertinente: 13/13 testes nos dois arquivos `tests/auth/coop-web*.test.ts`, última duração 498 ms; typecheck e diff check PASS. Os quatro testes iniciais foram preservados e repetidos somente após mudanças no mesmo adaptador. Revisão auxiliar independente local encontrou e corrigiu seis achados; reavaliação estática PASS, sem alegar parecer do Claude externo. PostgreSQL real deste delta NÃO EXECUTADO: socket conhecido ausente; comandos/busca seletiva não localizaram initdb/pg_ctl. Não repetir as homologações anteriores como substituto.

Portão externo atual: revisão dos bytes pela equipe e contrato de readmissão hospedada. `authorizedLocalReviews` admite exceção de readmissão somente em development; não remover esse controle para publicar. Confirmar identidade/entrega privada da concessão e suporte de sessão no cliente real antes do ciclo. A inspeção Vercel somente leitura confirmou MARCOS-01 READY/preview/alias null; não prova quotas atuais, backup restaurável ou rollback de dados. Sem nova emissão, DDL, deployment ou custo. Não pronto para autorização hospedada; nenhum pedido genérico feito. Próximo operador recupera o ZIP do comentário, confere SHA, lê a resposta da equipe e prepara somente a concessão e aplicação exatas autorizáveis. GOAL ainda não concluído.

**Pivot web operacional — incremento local 25/12/2026:** `src/lib/discussions/coop-web.server.ts` adapta formulários HTML GET/POST sobre `createCodexGroupOperation`, reutilizando mandato/vínculo/validade/revogação/idempotência existentes. Mesma rota `/api/beta/codex`, habilitada somente pelos gates cooperativos existentes; proxy admite GET de entrada sem sessão humana, serviço exige POST com credencial individual e origem correta para operação. GET não autentica/consome token; resposta não inclui credencial; CSP sem scripts, no-store, no-referrer. Quatro testes focais em `tests/auth/coop-web.test.ts` PASS (373 ms), typecheck PASS, diff check PASS. Não hospedado. Limites: não implementa ativação de uso único, sessão cookie, recuperação cruzada nem nova autorização de fonte Muse. Requer concessão já emitida e reapresentada no POST; isso é transporte alternativo do contrato atual, não ciclo concluído. Próximo ato: revisão independente do delta exato e completar somente admissão/recuperação necessárias antes de autorizar aplicação hospedada. HTMLs do CEO preservados; vitrine deixou de ser prioridade pelo pivot do fundador. Não aguardar sessão Muse para desenvolvimento local.

**Demo focal — porta de origem:** consultas atuais `muse sessions --json` e `muse session-message list --json` retornaram listas vazias (0,048 s no executor; não é latência do ciclo). CLI Muse oferece gestão MCP e mensagens entre sessões; não confundir CLI local com cliente remoto/celular do CEO. Nenhuma resposta posterior ao pedido #8071268679 encontrada nesta consulta. Recibo direto ao Muse: https://github.com/MMaia-jr/digitap/pull/46#issuecomment-8071593467. Primeiro impedimento: identificar sessão real acionável e ferramenta de saída do Muse; não há evidência de necessidade de endpoint novo. Não criar sessão substituta nem atribuir execução ao CEO. HTML pronto continua preservado; nenhuma publicação autorizada ou executada. Próximo operador recupera a resposta no fio existente antes de configurar acesso ou emitir mandato.

**Habitar o DigItap — 25/12/2026:** recuperados os dois HTMLs do Muse em `docs/produto/`, commit de origem `8b79c131241ae6df7574aa43d5441b07bfabbb4c`. Original preservado (10.240 bytes, SHA-256 `e1cc16c11a97a7630310e42db6284553fbc885f2d865e7b73a1dc9431630ffca`); sucessora selecionada sem alterações (8.931 bytes, `dae4e2bca4c8ce48c39c6e9b31367543e5870c459abb8e863c0e3f6e39d1a5be`). Supersede a pendência anterior de localizar HTML. Recibo e retorno direto ao Muse: https://github.com/MMaia-jr/digitap/pull/46#issuecomment-8071338425. Fonte do pedido da porta continua #8071268679; consulta atual não encontrou resposta posterior. Não declarar tentativa do Muse executada. HTML sem scripts/form/coleta, com espaço reservado da Demo; conferência estática não é avaliação humana. Não publicado. Para abrir localmente a sucessora: `open docs/produto/proposta-limpa-sucessora-2026-12-25.html`. Fase 1 INCONCLUSIVE, fase 2 PARTIAL (árvores históricas recuperadas; candidata hospedada/franquia/backup/rollback atuais não qualificados), fase 3 BLOCKED para ciclo novo, fase 4 PARTIAL pelos bytes recuperados. Próximo ato: resposta real do Muse no fio existente e julgamento da sucessora; nenhuma autorização genérica de deploy solicitada. Curadoria Memória Viva não executada. Arquivos locais são cópias exatas dos artefatos públicos existentes, não novo catálogo.

**Primeira página Muse + DigItap — checkpoint focal:** lida a convergência #8070754250 e a referência de produto PR #49 em `b8024a77039ca025f62398010ec85048df821a8d`. A direção de conteúdo do CEO está em #8064880472, corrigida pelo fundador em #8065951453 (whitelist com Demo; não adotar a interpretação anterior de zero convites como decisão atual). O HTML original citado pelo Muse não foi localizado nos caminhos examinados; solicitado diretamente ao CEO, com versão e critério técnico, em https://github.com/MMaia-jr/digitap/pull/46#issuecomment-8070778611. Publicação do pedido não comprova recebimento.

**Impedimento nativo delimitado:** `git show 77a48083153947e01f1e861b0f77535ae30404bd:src/lib/discussions/codex.server.ts` mostra fonte obrigatoriamente humana (`s.autor_sujeito_id=g.titular_id`) e autoria de saída fixa Codex. A árvore local posterior distingue responder/revisar, mas responder continua exigindo origem humana. Nova credencial isolada não habilita Muse como solicitante. Não alterar essa guarda sem contrato focal de autoridade, escopo e entrega. Não foi demonstrada necessidade de v3d integral; não houve novos testes, emissão, alteração hospedada ou HTML atribuído ao Muse. Próximo ato: recuperar o original pelo canal existente e adaptar localmente; para o canal nativo, revisar somente autorização de fonte Muse e entrega ao executor, preservando revogações e revisão independente.

### Retomada MARCOS-01 e reconciliação da cooperação — 25/12/2026

**Correção da verificação anterior:** o bloqueio por ausência de sessão e a consulta à Beta estável descritos abaixo foram supersedidos nesta sessão. A guia autenticada foi identificada e direcionada à Preview MARCOS-01: `https://digitap-beta-fechado-20261116-e7luwwfbp-digitap.vercel.app`. Vercel CLI 65.16.0 confirmou deployment `READY`, target `preview`, `alias:null`; a custódia local de MARCOS-01 associa esse deployment à árvore `77a48083153947e01f1e861b0f77535ae30404bd`. Não houve alteração hospedada.

**Acesso e uso humano assistido:** a sessão autenticada de M. Maia Jr. abriu, em MARCOS-01, o rascunho privado existente vinculado a Desenvolvimento, “Consolidação da API própria Connect/MCP”. Em 25/12/2026, às 11:13, foi registrada na conversa privada do grupo Desenvolvimento uma proposta curta de percurso para a Demo, baseada na necessidade pública #8018372731 e explicitamente identificada como texto preparado por Codex/Luna e enviado pela sessão humana do titular. A interface confirmou “Enviado. Registro salvo.”; após recarregar a conversa, a mensagem apareceu novamente no histórico. A autoria no DigItap é da conta M. Maia Jr., não de uma identidade técnica do Codex, ALE ou Muse. O rascunho da atividade não foi editado, enviado para revisão ou publicado; a mensagem da conversa ainda não foi curada na Memória Viva nem avaliada por Marcos em uso humano.

**Reconciliação de ambientes e credenciais:** o ciclo ALE–Muse de [#8001254512](https://github.com/MMaia-jr/digitap/pull/46#issuecomment-8001254512) ocorreu na Preview temporária `digitap-beta-fechado-20261116-ipppscdxj-digitap.vercel.app`, diferente de MARCOS-01, e foi retirada no encerramento; sua custódia local `coop46-live-8000336945.7ZpJLTOP` confere 10/10 itens de execução, 1.188/1.188 do pacote-fonte e 3/3 do complemento. O recibo registra que, ao encerrar, os quatro mandatos foram revogados, as credenciais antigas receberam HTTP 401, o vínculo temporário ALE foi revogado, o vínculo anterior Muse continuou revogado, e a Preview/rota temporárias foram retiradas. Portanto, a evidência sustenta **revogação e retirada deliberada**, não expiração nem perda acidental. Não reutilizar tokens revogados.

MARCOS-01 também teve um piloto separado do Codex: a custódia `marcos01-codex-hosted.1flk3xsc` registra uma contribuição e uma memória recuperadas, seguida de revogação do mandato, remoção da credencial da custódia ativa e 401 para a credencial revogada. A rota permaneceu no artefato, mas sem acesso operacional. A sessão humana atual e a leitura do rascunho não demonstram bearer/mandato atual para ALE ou Muse; não localizei `connect.json` ou `coop-mandate.private.json` na configuração local examinada. Estado de eventual segredo no Chaveiro ou fora desta custódia: **NÃO VERIFICADO**.

**v3d:** não é necessária para o login humano nem para recuperar a atividade existente; a leitura acima foi concluída na árvore MARCOS-01 `77a48083`. A necessidade da v3d para reemitir mandatos não foi demonstrada por essa leitura. Ela continua sendo a candidata local para admissão segura após revogação, com revisão independente e autorização focal ainda pendentes; não foi aplicada à Preview.

**Estado resultante:** PASS — instância MARCOS-01 identificada; PASS — leitura humana autenticada do rascunho; PASS — proposta útil registrada na conversa privada por sessão humana, com confirmação e readback após recarga; PASS histórico — ciclo ALE–Muse em outra Preview; BLOCKED — contribuição nativa atual de ALE e Muse, sem mandatos/bearers vigentes comprovados nem reemissão revisada/autorizada. Pendente: Marcos avaliar a proposta em uso real; curadoria da mensagem na Memória Viva; revisão independente e autorização focal para readmitir agentes. A v3d não impede a Demo humana/assistida e não foi aplicada à Preview. Recibos sanitizados: [PR #46 #8068479575](https://github.com/MMaia-jr/digitap/pull/46#issuecomment-8068479575) e [Issue #16 #8068482481](https://github.com/MMaia-jr/digitap/issues/16#issuecomment-8068482481).

### Delta local de continuidade — 25/12/2026, v3d

O v3c foi preservado. O incremento v3d resolve a objeção sobre o ID da solicitação: a autorização prévia prende cada slot à chave idempotente `operationId`; `service.send` passa essa chave e o ID efetivamente persistido à admissão; o SQL confere ambos no mesmo registro e grupo; no passo posterior, a rota resolve o ID persistido para a emissão Muse. O replay exige a mesma chave, e a revisão local mantém a distinção entre chave idempotente e ID resolvido. Os testes focais executados reportaram 16/16 PASS, `npm run typecheck` PASS e `git diff --check` PASS. A integração PostgreSQL não foi executada porque `DIGITAP_CODEX_FIXTURE_SOCKET` está ausente. O ZIP sanitizado e o manifesto foram publicados na branch já aberta da PR #46 no commit `d83ba830578bb35ab878471bafcd3be0aba840a9`; os dois arquivos foram baixados de volta pelos URLs RAW fixados nesse commit e seus SHA-256 conferiram com os originais locais. A tentativa de upload para o Drive privado ficou sem confirmação da interface; a custódia privada remota não é declarada concluída. A disponibilidade pública do pacote não comprova que cada revisor recebeu ou leu.

Portões separados:

1. **Delta local:** checkpoint v3d preparado; unit tests focais 16/16, typecheck e diff check PASS; integração PostgreSQL permanece não executada.
2. **Equipe:** artefato sanitizado disponível por links RAW fixados em `d83ba830578bb35ab878471bafcd3be0aba840a9`; recebimento/revisão por GPT, Muse CEO e Claude externo ainda não confirmados. Parecer do Claude sobre v3c não cobre v3d.
3. **Propostas de admissão:** somente preparar novos mandatos individuais ALE e Muse, cada qual com identidade/issuer/subject, atividade-fonte, finalidade e validade verificáveis. Não escolher TTL enquanto a divergência entre contratos não for reconciliada. A decisão do titular precisa de registro durável; variável de ambiente não é registro de decisão. Não emitir nem aplicar mandato antes do parecer e da autorização focal de Marcos sobre o artefato exato.
4. **Contribuição e Demo:** um rascunho de percurso foi de fato registrado na conversa privada de Desenvolvimento pela sessão do titular e recuperado depois de recarregar. O rascunho da atividade existente permanece intacto; a contribuição não foi publicada nem curada. A próxima etapa humana é Marcos avaliar o percurso no uso real e, se considerar útil, decidir se guarda a mensagem na Memória Viva. Não alegar que agentes nativos participaram.

Estado da atividade: **rascunho privado existente, lido**; a proposta de Demo está como mensagem na conversa privada de Desenvolvimento, com confirmação e readback na mesma sessão humana após recarga. Isso não altera nem substitui o rascunho. Estado atual dos mandatos: **NÃO VERIFICADO diretamente** por Connect/MCP nesta sessão; as últimas evidências disponíveis registram zero mandatos ativos em 24/12 e revogações explícitas no encerramento, sem evidência de reemissão desde então. Não houve chamada Connect/MCP privada, emissão de mandato, contribuição nativa, DDL, deployment ou outra alteração hospedada nesta retomada. A integração PostgreSQL local v3d continua não executada por falta do socket descartável; para cooperação nativa, o próximo portão é revisão focal e autorização do delta exato de reemissão. Ver detalhes/evidências na seção “Atualização focal — 25/12/2026” de [RECUPERACAO-INTEGRAL-2026-12-25.md](RECUPERACAO-INTEGRAL-2026-12-25.md).

Verificação remota: `2026-12-15`
main verificada (SHA): `61317d5570da37576d12e4948dbd4280b6cab6bc`
Frente: https://github.com/MMaia-jr/digitap/pull/25
Homologação: pendente

## Remoto verificado

1. Reconfirmar no GitHub a base, o HEAD e as novidades da [PR #25](https://github.com/MMaia-jr/digitap/pull/25). Conferir a autorização da sessão e ler o [Status](STATUS_REPORT.md).
2. Aplicar a [ENG-01](../AGENTS.md#eng-01--verificação-de-reúso) em toda retomada. Conferir a [decisão vigente](STATUS_REPORT.md#eng-01--verificação-de-reúso) antes de propor outro recurso. Em worktree antiga, comparar com a regra compartilhada por SHA e registrar diferenças.
3. Codex verifica se a rota existente distingue os recursos. Work confere a evidência disponível e o alcance das permissões. A meta é a cooperação na tarefa em duas rodadas, com autoria e recuperação verificadas.

## Local relatado — NÃO VERIFICADO

Sem acesso à worktree original. Reconferir a última prova e o isolamento antes de qualquer janela autorizada, sem executar migrations, abrir serviços ou mudar permissões por conta desta passagem. Merge e deploy dependem de autorização própria.
<!-- cons01:current:end -->

## Histórico preservado — 14/12/2026

# DigItap — retomada imediata

Verificação remota: `2026-12-14`
main verificada (SHA): `f051df046fe3a643d0697a164770f51ae37c6235`
Frente: https://github.com/MMaia-jr/digitap/pull/25
Homologação: pendente

## Remoto verificado

1. Reconfirmar GitHub, HEAD, comentários posteriores e autorização da sessão. Ler [Status](STATUS_REPORT.md) e [produto](../docs/produto-em-uma-pagina-2026-12-13.md). A [mudança experimental](https://github.com/MMaia-jr/digitap/pull/25#issuecomment-7687631038) suspendeu a extensão de E4 por inércia.
2. Codex conduz [idempotência](https://github.com/MMaia-jr/digitap/pull/25#issuecomment-7688614854). Evitar execução paralela no mesmo laboratório. Para revisar, exigir retorno do mesmo ID e efeitos únicos sob concorrência e retomada, distinção de nova intenção e conteúdo divergente, autorização revalidada após revogação.
3. ChatGPT revisa as evidências e o ciclo da [PR de continuidade](https://github.com/MMaia-jr/digitap/pull/24). TxAI/Muse mantém suas contribuições separadas. Conferir os blocos vigentes até o primeiro delimitador final. Reconciliação documental não concede autoridade para merge, release, deploy, coleta, gastos ou contato.

## Local relatado — NÃO VERIFICADO

Sem acesso à worktree do Codex. Conferir recibos e recuperação antes de qualquer ação física autorizada. Preservar evidência negativa e patches. Prosseguir em leitura, sem executar migrations ou reiniciar serviços por conta desta passagem. Só promover com evidência de aceite independente dos testes locais.

## Histórico preservado — 13/12/2026

# DigItap — handoff vigente (13/12/2026, noite)

**Referência de leitura.** Estado observado no GitHub em 2026-12-13 à
noite e registrado na branch da
[PR #24](https://github.com/MMaia-jr/digitap/pull/24) (draft, sem merge).
Reconferir Git na retomada; esta fotografia não transfere autorizações.
Histórico anterior preservado abaixo do marcador.

## Onde retomar

1. Ler o corpo da PR #24 (índice e critérios) e os três documentos:
   `docs/ciclo-fechado-entre-ias-2026-12-13.md`,
   `docs/produto-em-uma-pagina-2026-12-13.md` e
   `docs/primeiro-ciclo-entre-ias-evidencia-2026-12-13.md`.
2. Conferir main (`f051df0` na fotografia), head da branch e PRs
   abertas; `ESTADO_ATUAL.md` da raiz está defasado (05/11/2026).
3. Revisão independente já feita: PARTIAL, correções aplicadas no
   mesmo incremento. Falta retomada por sessão nova/outro modelo só
   pelo repo e aceite entre contribuintes.
4. Não promover draft a integrado/homologado/entregue; BETA INTEGRADA
   01 segue NÃO VERIFICADA remotamente; Memória Viva sem conexão aos
   dados vivos demonstrada.

**Autorização necessária:** merge, deploy, publicação, contato externo,
gasto ou coleta de dados exigem autorização humana específica de Maia.
Autoridade de decisão acompanha contribuição e responsabilidade pelo
incremento, não cargo.


## Histórico preservado — 10/12/2026

# DigItap — handoff ENG-01 entre worktrees (10/12/2026)

**Referência de leitura.** Verificação remota: `2026-12-10`. main verificada (SHA): `dd5d93194ad00171996c66a2e5ec6fa0be320fcf`. Esta fotografia informa o que foi observado; não substitui a conferência de Git na retomada nem transfere autorizações.

## Remoto verificado

- A [main](https://github.com/MMaia-jr/digitap/commit/dd5d93194ad00171996c66a2e5ec6fa0be320fcf) inclui correção de autorreferência E4 da PR #15, com CI público pós-merge PASS. A [PR #8](https://github.com/MMaia-jr/digitap/pull/8), a [PR #10](https://github.com/MMaia-jr/digitap/pull/10) e a [PR #11](https://github.com/MMaia-jr/digitap/pull/11) permaneciam em draft, ainda não integradas. A PR #2 documental continua aberta.
- Os instrumentos existentes são [Status](STATUS_REPORT.md), [Plano](PROJECT_PLAN.md), [AGENTS](../AGENTS.md) e os recibos por missão. Não abrir outro banco/canal de memória para resolver esta divergência.

## Local relatado — NÃO VERIFICADO nesta reconciliação

- A **BETA INTEGRADA 01** é descrita em relatos locais do Codex com 303/303 testes PASS, typecheck/lint/build PASS e recibo ENG-09. Esses resultados e os hashes atuais exigem conferência na worktree original: aqui estamos **sem acesso à worktree** do Mac, e uma descrição do fundador não comprova sincronização ou homologação física pendente.
- Auth, PostgreSQL, migrations, transporte loopback seguro, proteção dos logs de bootstrap e jornada real no navegador com duas identidades seguem sem aceite físico demonstrado nesta leitura remota. Preservar FAIL/BLOCKED, inclusive DOG-E02, e a diferença entre simulação e inferência real.

## Retomada sem repetir erros

1. **Reconfirmar GitHub** e estado da worktree original em leitura: HEAD, índice, mudanças não commitadas, hashes, recibos e PRs correspondentes. Não atribuir os estados locais à main nem considerar status remoto como fotografia completa.
2. Identificar exclusivamente as decisões/correções ainda não compartilhadas e os bloqueios vigentes. Para cada uma, ligar fonte, versão, ambiente, teste/resultado, limite e consequência para a próxima ação. Distinguir proveniência de opinião e conservar registro divergente.
3. Preparar somente o delta sanitizado que melhora a continuidade; a reconciliação não autoriza escrita local, `git add -A`, merges, execução de serviços, novas migrations, deploy ou limpeza. Preservar worktrees e recibos existentes.
4. Quando houver execução autorizada da candidata, selecionar um único gate material por vez, sem executar migrations nem testes físicos não autorizados. Aproveitar regressões no mesmo hash; novo teste exige uma mudança relevante ou lacuna demonstrada. O resultado deve informar o que uma pessoa consegue realizar, não apenas quantidade de testes.

**Próxima decisão:** confirmar a fonte local atual da candidata e seus limites de autorização antes de qualquer integração técnica. A fotografia compartilhada é um índice de continuidade, não atestado de homologação nem permissão operacional.


## Histórico preservado — fotografia anterior (02/12/2026)

# DigItap — continuidade após CONS-01

**02/12/2026 · fechamento patrimonial após integração do código em `origin/main`.** Ler este bloco e o [Status](STATUS_REPORT.md), conferir Git e a [Issue4](https://github.com/MMaia-jr/digitap/issues/4). O [recibo final](../operations/cons-01/executive/completion.json) aponta os aceites e o [plano](PROJECT_PLAN.md) contém o próximo recorte. Não reconstruir conversas ou ler todo o histórico.

## O que foi concluído

Cadeia patrimonial preservada e integrada por [PR5/merge](https://github.com/MMaia-jr/digitap/pull/5), referência `0ac72a9584b1fd25c9e5b5335105f1df2d29d7a4`; gates do código integrado PASS. Este registro final exclusivamente documental é publicado por PR/gates; seu SHA e recibo posterior são conferidos no Git/Issue, sem auto-hash. Recuperação independente passou no input público fixo por executor sem histórico, somente consultas remotas. [Evidências e limitações](../operations/cons-01/executive/recovery.json).

`origin/main` é a linha compartilhada de desenvolvimento. A nova worktree irmã `digitap-main-cons01-20261202`, branch local `dev/compartilhado-20261202`, acompanha essa referência. Não usar a main local divergente nem transportar indiscriminadamente a ancestralidade de `dev/digitap`; a origem, seus 177 commits e dados privados continuam preservados. Reaproveitamentos futuros permanecem seletivos.

## Condições para trabalhar e publicar

O vínculo Git Vercel foi desconectado sob autorização específica e verificado; produção/deployments/aliases preservados após eventos reais. [Recibo de controle](../operations/cons-01/executive/git-guard.json). A política [vercel.json](../vercel.json) desativa deploys Git, mas não foi ensaiada isoladamente enquanto desconectado. Não reconectar, promover, reverter, cancelar ou criar deployment sem decisão própria. GitHub continua executando o gate read-only em PR para main e em push de main; [reparos e limites do gate](../operations/cons-01/executive/ci-regression.json). Não dispensar checks por falta de proteção automática configurada.

A autorização executiva consumida não inicia nova missão, funcionalidade, pesquisa/contato comercial ou gasto. Requisitos de autoridade, privacidade, sandbox e ambiente seguro continuam; não iniciar banco, serviços, migrations ou gravar em produção por consequência deste fechamento. Usar o ambiente validado/autorizado pertinente ao próximo recorte.

## Próxima realização produtiva

O próximo incremento está delimitado no [Roadmap](PROJECT_PLAN.md): uma necessidade e fonte próprias/consentidas → recuperação/interpretacão contextual → revisão humana → próxima ação privada materializada/realizada → recarga/nova sessão e evidência. Referência manual é baseline; uso de IA real exige admissão/dados/custo autorizados e resultado separado da simulação. Não construir busca unificada, motor paralelo ou delegação nova por antecipação.

Não reabrir DOG-E02/ENG-02; preservar FAIL/PARTIAL e G6/G7 pendentes. Inteligência cooperativa e continuidade produtiva mantêm igual peso de segurança, privacidade, soberania e qualidade; patrimônio técnico não prova utilidade humana. A frente empresarial paralela e o objetivo candidato de primeiro cliente pagante continuam contemplados sem mercado/receita presumidos. Acervo restrito segue [catálogo](../docs/ACERVO-RESTRITO.md); histórias e recibos anteriores permanecem recuperáveis. Métricas ausentes: `null`.


## Snapshot anterior preservado — anterior à correção focal


# DigItap — retomada imediata

**02/12/2026 · CONS-01, fechamento documental integrado.** Este é o ponto curto de retomada; ler o [Status vigente](STATUS_REPORT.md) e conferir Git. Não carregar os históricos integrais por padrão. Identidade/requisitos: [contexto canônico](../docs/00-master-context.md); prioridade/backlog: [Roadmap Mestre](PROJECT_PLAN.md).

## Missão, escopo e próximo passo

**CONS-01 é a única missão principal.** Documentação consolidada e pacote preparado para versionamento seletivo; **staging/commit aguardam autorização**, push/deploy e sincronização remota não autorizados. Nenhuma nova frente de produto, segurança, infraestrutura ou comercial iniciada. Não reutilizar autorizações históricas consumidas.

1. Ler os blocos vigentes delimitados por `cons01:current:start/end` em Status, neste Handoff e, conforme a tarefa, contexto/plano. Comando de leitura: `sed -n '1,/^$/p' sitrep/STATUS_REPORT.md`, substituindo o caminho para os outros documentos. Conferir HEAD, branch, status e índice.
2. Recuperar [escopo do pacote — disponibilidade restrita](../docs/ACERVO-RESTRITO.md#ref-cf40b6cddc02), [hashes — disponibilidade restrita](../docs/ACERVO-RESTRITO.md#ref-0441b80a10e8) e [validação — disponibilidade restrita](../docs/ACERVO-RESTRITO.md#ref-2fffd9ae8fcd). A seleção inclui documentos com alterações de sessões anteriores; não atribuir todo o diff desta branch à CONS-01.
3. Antes de staging/commit autorizado, revisar diff integral de cada arquivo selecionado, confirmar hashes atuais, manter trabalho funcional anterior fora do índice e usar caminhos explícitos; nunca `git add -A`. Se fonte mudou, o manifesto anterior não valida os bytes novos. Nenhuma seleção automática da árvore inteira.
4. Conferir separadamente `git diff --check` e `git diff --cached --check`, avaliando cada exit. Conferir índice final exato. Commit/push/deploy/alteração de dados não são consequência automática de PASS documental. Verificação de ancestralidade e autorização remota permanecem pendentes antes de enviar ao remoto.

## Invariantes para a retomada

- Base deste pacote: `4af2ba256b0b30da31d82bbc93567e8c92f13982`, `dev/digitap`; há mudanças funcionais e evidências anteriores fora do pacote. Preservar arquivos não rastreados, worktrees e backups; sem reset/clean/prune.
- Não reiniciar/parar a aplicação deixada para uso humano: sua disponibilidade atual não foi medida neste fechamento. Se uma tarefa futura depender dela, comprovar somente a prontidão pertinente sob autorização vigente; não repetir auditoria/experimento por conveniência.
- Não ativar OAuth/delegação DOG-E02: segurança FAIL em Auth/Data API/revogação/logs. Correção humana parcial não libera consumidores diretos. ENG-02/Chromium/MCP e segurança integral/LAN/repetibilidade continuam com limites no Status.
- Inteligência cooperativa e continuidade produtiva são requisitos aprovados do mesmo peso que segurança, privacidade, soberania e qualidade. Registrar separadamente técnica, segurança/autoridade, inteligência e utilidade; simulação não prova inferência real.
- Frente empresarial paralela e primeiro cliente pagante são recomendação pendente de confirmação; descoberta de mercado não depende de G6/DOG-E02. Reutilizar o material empresarial vinculado no plano; nenhum contato, cobrança ou compromisso iniciado/autorizado por este pacote.
- G0/G7 têm critérios recuperados da mensagem do fundador em02/12; candidatura submetida é declaração do fundador. G6 não iniciado e G7 integral não demonstrado. Não repetir busca pelo critério como se ainda estivesse ausente, nem atribuir PASS por submissão.

## Onde ampliar a leitura

[Guia de responsabilidades/leitura seletiva](../docs/COMO-USAR-SITREP.md), [skill de fechamento](../.agents/skills/digitap-engineering-close/SKILL.md), [AGENTS](../AGENTS.md) e operações referenciadas no Status. Abrir histórico apenas para contrato, origem, conflito ou evidência necessários; registrar caminho/seção/data/versão. O histórico abaixo mantém os detalhes das missões anteriores, sem conceder autoridade vigente.

## CONS-01 — próxima realização patrimonial

A instrução posterior autoriza **somente preparar** o lote de todo o patrimônio pendente. Retomar pela [tabela concreta — disponibilidade restrita](../docs/ACERVO-RESTRITO.md#ref-d947a7a1372d), [caminhos/hashes de exportação — disponibilidade restrita](../docs/ACERVO-RESTRITO.md#ref-bc6e12c74a97) e [procedimento de sincronização — disponibilidade restrita](../docs/ACERVO-RESTRITO.md#ref-4f41ba1c74d0). C00–C07 respeitam dependências; código/testes/evidências são distinguidos por função e destino. Não iniciar outra rodada de planejamento nem repetir testes com evidência válida.

Ainda não executar staging/commit/push/merge/reset/clean/deploy. Origin/main foi confirmado em `cfa65fe`; dev tem177commits adicionais e um ancestral de licença inconclusiva. Não push direto de dev. A branch patrimonial proposta parte do SHA remoto confirmado e recebe apenas snapshots autorizados; os originais, históricos privados, worktrees e backups ficam intactos. Conferir o delta de hashes somente se a fonte mudou; atualização destes checkpoints não invalida testes do código inalterado.

## CONS-01 — retomada do complemento focal

C00–C07 estão concluídos no HEAD `8cbc3014efe81d13dbc68655380eee38d6845dc7` e não serão reescritos. Trabalhar apenas nesta árvore patrimonial isolada; `dev/digitap`, seus 177 commits e alterações pendentes permanecem preservados. A autorização atual cobre correções de composição do último RED, regressões/typecheck/lint/build e preservação local durável, sem commit adicional, push, merge, deploy, migration, instalação ou IA paga.

Retomar pelo [recibo sanitizado](../operations/cons-01/closure/public-evidence.json), [delta](../operations/cons-01/closure/delta.json) e [índice de disponibilidade restrita](../docs/ACERVO-RESTRITO.md). Não usar as antigas referências de preparação como nova permissão. Fixtures sintéticas e harness portátil resolvem apenas as falhas descritas; não ampliar allowlists, ativar serviços, exportar memórias pessoais ou reabrir DOG-E02/ENG-02. O aditivo empresarial ficou como proposta no plano existente, sem pesquisa ou execução comercial.

A próxima decisão é sobre versionamento complementar dos deltas efetivamente verificados. Resultados completos e REDs ficam em armazenamento local durável com acesso restrito; não copiá-los indiscriminadamente para o remoto.


<!-- cons01:current:end -->

> Copia patrimonial seletiva: o historico integral e os originais privados permanecem preservados na worktree dev/digitap. Referencias a esses originais podem exigir acesso local; o recibo publico agregado fica em operations/cons-01/public-evidence.json. Esta exportacao nao publica uma release nem declara conter todo o historico.
