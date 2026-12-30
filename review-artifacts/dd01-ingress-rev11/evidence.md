# Evidência — DD-01 revisão 11 (somente leitura)

- `GET https://beta-homolog.digitap.com.br/coop/README.md` → 200, `text/markdown`, 11.441 bytes.
- `GET .../api/beta/coop-ingress` → 401, `application/json`, `{"message":"Autenticação necessária."}`.
- `GET .../api/beta/codex` → 401, mesmo JSON.
- `vercel env ls --project digitap-beta-fechado-20261116` → lista nomes; `DIGITAP_AGENT_COOP_PILOT` ausente; `DIGITAP_COOP_BROWSER_SCOPE`, `DIGITAP_CODEX_GROUP_PILOT`, `DIGITAP_BETA_PROJECT_DISCUSSION`, `DIGITAP_PRIVATE_COMMUNITY`, `DIGITAP_BETA_PERIMETER`, `DIGITAP_ACCESS_MODE`, `DIGITAP_BETA_ADMISSIONS`, `DIGITAP_BETA_OWNER_ID` presentes. Valores não lidos.
- `src/proxy.ts`: `/api/beta/coop-ingress` só passa quando `cooperationMcpEnabled()`; senão, auth fechada → 401 JSON.
- `src/lib/discussions/codex-config.ts`: `cooperationMcpEnabled()` exige `DIGITAP_AGENT_COOP_PILOT === 'enabled'` e condições de produção fechada.
- `git show 2b901ce:src/app/api/beta/coop-ingress/route.ts` → rota/contracto existente; `git diff 2b901ce..HEAD` mostra `cooperar`/client como delta posterior, não necessário para `solicitar/responder` inicial.
- `git log 2b901ce..HEAD` → documentação/operações e delta de `cooperar`; nenhum deploy/migration executado.
- Harness: dependências Python instaladas; `/private/tmp/dd01-hermes-jail.mjs` com `--query-file`, SSE e `--safe-mode`; ainda não retorna. Não há PASS de AI Jail; não libera execução.
- Sem alteração de Beta/produção, sem deploy, migration, gate, custo, inferência ou repetição de testes aprovados.