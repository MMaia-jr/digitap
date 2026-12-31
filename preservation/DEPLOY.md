# Deploy reproduzível da Beta fechada — inventário para verificação

**Estado:** documento preparatório. Nenhum deploy, dump, leitura de segredos ou alteração de ambiente foi realizado para produzi-lo. O experimento proposto usa o mesmo SHA e não aplica migrations. Referências de arquivo e linha abaixo são do repositório; registros históricos não comprovam a configuração hospedada atual.

## 1. Pré-requisitos

| Item | Evidência no repositório | Estado |
| --- | --- | --- |
| Projeto Vercel Beta | O código reconhece `VERCEL_PROJECT_ID=prj_4VYoWBzr1DrF52gD67qTxzL1Lcma` como perímetro cooperativo (`src/lib/database.server.ts:99`; `src/lib/discussions/codex-config.ts:30`). O nome operacional `beta-fechado` e a associação atual deste ID ao projeto devem ser conferidos na Vercel. | [VERIFICAR] associação atual, conta e escopo do projeto. |
| Projeto Supabase Beta | Registro histórico da Beta `looaneeqzxikneophzlv` em `sitrep/STATUS_REPORT.md:195`. | [VERIFICAR] referência e destino atuais; não inferir a partir do estado de 28/12. |
| Credenciais e configuração | Somente **nomes**, sem valores: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SECRET_KEY`, `SUPABASE_DB_URL`, `SUPABASE_DB_ALLOWED_ENDPOINT`, `SUPABASE_DB_CA_PEM`, `APP_ORIGIN`, `VERCEL_URL`, `AI_GATEWAY_API_KEY`, `AI_GATEWAY_MODEL` (`docs/operacao/BETA-FECHADO-LOCAL-E-HOMOLOGACAO.md:63-69`). `DIGITAP_COOP_DB_URL` é alternativa para a conexão de cooperação (`src/lib/database.server.ts:14`). `VERCEL_PROJECT_ID` participa da guarda Beta (`src/lib/database.server.ts:99`). | [VERIFICAR] presença, escopo e necessidade efetiva no projeto, sem copiar valores. |
| `VERCEL_TOKEN` | Nenhum requisito foi encontrado nos arquivos inspecionados; a autenticação efetiva da CLI não está documentada. | [VERIFICAR] se é necessário ou se a CLI usa sessão autorizada. |
| `SUPABASE_SECRET_KEY` | Usada no servidor (`src/lib/supabase/admin.server.ts:5`) e listada no procedimento (`docs/operacao/BETA-FECHADO-LOCAL-E-HOMOLOGACAO.md:66`). | ENCONTRADO; [VERIFICAR] configuração atual, sem ler o valor. |
| `SUPABASE_DB_URL` | Conexão PostgreSQL (`src/lib/database.server.ts:14`); TLS/CA e endpoint permitido são verificados em `src/lib/database.server.ts:34,44`. | ENCONTRADO; [VERIFICAR] configuração atual. |
| Vercel CLI | Deploy histórico pela CLI em `sitrep/STATUS_REPORT.md:197`. | ENCONTRADO historicamente; [VERIFICAR] versão, autenticação e vínculo local atuais. |
| Supabase CLI | Dependência `supabase` em `package.json:50`; uso local registrado em `operations/command-log.md:17-23`. | ENCONTRADO no projeto; [VERIFICAR] instalação e autenticação disponíveis para este experimento. |
| `psql` / `pg_dump` | Referências de uso local em `operations/productive-memory/mvp-01/physical/bootstrap/native-probe.mjs:91-98`; o `pg_dump` ali é **somente schema**. | ENCONTRADO como referência; [VERIFICAR] versões, acesso e procedimento de exportação de dados da Beta. |

O arquivo `.env.example:1-9` contém placeholders locais, não um inventário completo das variáveis hospedadas. Não inserir segredos neste documento nem no repositório.

## 2. Deploy do mesmo SHA

1. **SHA fixo:** [VERIFICAR] identificar o SHA exato aprovado e como a Vercel vincula os bytes enviados a esse commit. `npm run build` é o script de build (`package.json:15`); não prova o SHA servido.
2. **Projeto destino:** [VERIFICAR] confirmar que o projeto selecionado pela CLI é o `beta-fechado` associado ao ID acima, e que não é produção. O repositório não documenta o comando de seleção/vínculo.
3. **Comando histórico:** `vercel deploy --prod --skip-domain` foi registrado para um deployment Beta em `sitrep/STATUS_REPORT.md:197`. **Não executar apenas por estar aqui:** faltam seleção do projeto, autenticação, SHA e preflight atual. O `vercel.json:3-4` desabilita deploy automático por Git.
4. **Conferência:** [VERIFICAR] como comparar SHA/manifesto do deployment, estado READY e endpoints antes de qualquer mudança de alias. O procedimento atual não está escrito como receita reproduzível.
5. **Alias/domínio:** [VERIFICAR] se o experimento precisa atribuir o alias canônico e o comando exato. `sitrep/STATUS_REPORT.md:197` registra que o deploy com `--skip-domain` deixou o domínio no deployment anterior e tratou a atribuição do alias como ato separado; não fornece uma receita geral.

## 3. Exportação do estado das IAs

As sete tabelas abaixo compõem o conjunto inicial a preservar para ingresso, identidade, mandato, solicitação, contribuição e leitura. [VERIFICAR] catálogo e dependências **efetivos** da Beta antes de tratar a lista como cobertura completa.

| Tabela | Papel e referência |
| --- | --- |
| `public.comentarios_grupo_privado` | Solicitações/contribuições e vínculo de fonte (`operations/private-community/coop-hosted-apply-review.sql:49`; `operations/private-community/schema-coop-daily-activity-review.sql:6-13`). |
| `public.mandatos_codex_grupo` | Mandatos individuais (`operations/private-community/coop-hosted-apply-review.sql:100`; `src/lib/discussions/codex.server.ts:245-267`). |
| `public.vinculos_clientes_coop` | Identidade/vínculo do cliente (`operations/private-community/schema-coop-review.sql:5-13`). |
| `digitap_beta.coop_browser_requests` | Ingresso e claim (`operations/private-community/schema-coop-browser-admission-review.sql:7-25`). |
| `digitap_beta.coop_daily_reads` | Registro da leitura de fonte sob mandato (`operations/private-community/schema-coop-daily-activity-review.sql:15-23`). |
| `digitap_beta.admissions` | Admissão Beta (`supabase/migrations/20261219222500_beta_admissions.sql:6-18`). |
| `digitap_beta.admission_events` | Eventos de admissão (`supabase/migrations/20261219222500_beta_admissions.sql:20-27`). |

**Dump de dados:** NÃO ENCONTRADO script versionado de exportação dessas sete tabelas. O único `pg_dump` identificado no código inspecionado usa `--schema-only` (`operations/productive-memory/mvp-01/physical/bootstrap/native-probe.mjs:95-98`). Alternativas a avaliar, **não validadas neste repositório para a Beta**:

- `[VERIFICAR] pg_dump --data-only --table=public.comentarios_grupo_privado --table=public.mandatos_codex_grupo --table=public.vinculos_clientes_coop --table=digitap_beta.coop_browser_requests --table=digitap_beta.coop_daily_reads --table=digitap_beta.admissions --table=digitap_beta.admission_events ...` — confirmar conexão, versão, autenticação, RLS/visibilidade, dependências e destino do arquivo. A origem comprovada no repo é apenas o uso de `pg_dump --schema-only` citado acima; **esta variante de dados é uma proposta [VERIFICAR]**.
- `[VERIFICAR] supabase db dump --data-only ...` — a CLI consta em `package.json:50`, mas essa invocação e seu uso remoto não estão documentados no procedimento do projeto.

**Verificação do arquivo:** [VERIFICAR] como conferir, sem expor conteúdo privado, que cada uma das sete tabelas tem cobertura, contagem de linhas esperada, integridade/hash, tamanho plausível e leitura/restauração em banco descartável. Um arquivo não vazio, sozinho, não comprova restauração. Guardar o dump **fora do repositório**, em custódia privada cifrada, como no backup histórico descrito em `sitrep/STATUS_REPORT.md:195`; [VERIFICAR] localização, retenção e acesso atuais.

## 4. Rollback da aplicação

Procedimento proposto: restaurar o deployment anterior ou redeploy do SHA anterior **após confirmar projeto e alias**. [VERIFICAR] qual opção e comando específicos são suportados para `beta-fechado`. O registro histórico separa deployment e alias (`sitrep/STATUS_REPORT.md:197`); `docs/operacao/BETA-FECHADO-LOCAL-E-HOMOLOGACAO.md:170-174` pede versão anterior e rollback antes de deploy/migration. Tempo esperado: **não medido; [VERIFICAR]**. Executor: **fundador ou operador por ele designado; [VERIFICAR] quem está autorizado**. Não tratar rollback de código como rollback do banco.

## 5. Rollback do banco

**Não se aplica ao experimento de redeploy do mesmo SHA sem migrations.** Para mudanças futuras, [VERIFICAR] dump atual e restauração primeiro em banco descartável; confirmar cobertura e integridade antes de qualquer mudança na Beta. Há precedente de restauração offline histórica em `sitrep/STATUS_REPORT.md:195`, mas ele não documenta um procedimento universal para o estado atual. [VERIFICAR] comando, papéis, privilégios, ordem e destino da restauração descartável. Não restaurar um backup antigo sobre dados atuais.

## 6. Dependências ocultas a documentar

- [VERIFICAR] vínculo da CLI ao projeto Vercel correto e conta que o administra.
- [VERIFICAR] prova de que os bytes do deployment correspondem ao SHA aprovado.
- [VERIFICAR] procedimento de atribuição e reversão do alias/domínio canônico.
- [VERIFICAR] presença e escopo das variáveis necessárias, sem ler seus valores; a lista de nomes está no item 1.
- [VERIFICAR] exportação restaurável e custódia do estado atual das IAs.

Essas etapas aparecem como operações históricas ou condições em `sitrep/STATUS_REPORT.md:195-197` e `docs/operacao/BETA-FECHADO-LOCAL-E-HOMOLOGACAO.md:151-174`, mas não formam ainda um runbook executável do redeploy proposto.

## 7. Critérios de bloqueio definidos pelo fundador

| Critério | Situação documental para este experimento |
| --- | --- |
| SHA fixo | **[VERIFICAR]** SHA exato do experimento e prova de correspondência do deployment; `package.json:15` documenta apenas build. |
| Build passa | **[VERIFICAR]** resultado do build para esse SHA; comando versionado `npm run build` em `package.json:15`. |
| Endpoints preservados | **[VERIFICAR]** lista e comparação antes/depois; não há aceite específico documentado para este redeploy. O contrato de ingresso canônico está em `docs/COOPERACAO-HTTP.md:75`. |
| `service_role` fora do acesso indevido | **ENCONTRADO** como restrição SQL nas tabelas Beta (`operations/private-community/schema-coop-browser-admission-review.sql:6`; `supabase/migrations/20261219222500_beta_admissions.sql:28-29`); **[VERIFICAR]** grants/RLS efetivos no destino atual. |
| Backup feito | **[VERIFICAR]** backup do estado **atual** e restauração; `sitrep/STATUS_REPORT.md:195` comprova backup histórico, não o de hoje. |
| Rollback escrito | **PARCIAL**: exigência em `docs/operacao/BETA-FECHADO-LOCAL-E-HOMOLOGACAO.md:170-174` e seção 4 deste documento; **[VERIFICAR]** comando, projeto, alias, operador e tempo antes de executar. |

Qualquer `[VERIFICAR]` que afete destino, dados atuais, permissões ou reversão bloqueia o experimento até receber evidência. O status **ENCONTRADO** indica presença no repositório, não confirmação do ambiente hospedado.

## Perguntas ao fundador

1. Qual SHA exato e qual deployment anterior devem ser fixados para este experimento?
2. Quem opera o projeto Vercel `beta-fechado`, e como essa pessoa confirma o ID do projeto, o vínculo da CLI e a atribuição/reversão do alias?
3. Qual é a custódia privada autorizada para o dump atual e quem pode realizar e conferir a restauração descartável?
4. Qual orçamento de tempo e critério de parada serão usados para o rollback? O tempo real ainda não foi medido.

Estas perguntas não substituem a verificação técnica do projeto, banco, variáveis e backup atuais. Nenhuma resposta deve incluir valores de credenciais.
