# Cooperação HTTP v3 — revisão independente de bytes

Esta pasta contém uma cópia sanitizada e legível das fontes diretamente envolvidas no endpoint cooperativo, suas dependências de código/contrato e verificações focais. Os arquivos sob `source/` preservam o caminho relativo original do repositório, sem arquivos de ambiente, credenciais, dados reais ou tokens. IDs e credenciais dos testes são gerados sinteticamente em execução.

## Diferenças materiais do v2 e resposta aos oito apontamentos Muse

| # | Apontamento | Classificação | Resposta nesta candidata | Evidência focal |
|---|---|---|---|---|
| 1 | Pacote anterior não continha dependências suficientes para revisar a rota | Lacuna de evidência | Este pacote inclui a rota HTTP e módulos locais diretamente relevantes, os contratos SQL e testes legíveis por arquivo. | Índice e hashes em `manifest.json` |
| 2 | Autorização de reemissão não vinculava o par e a fonte exatos | Defeito confirmado no caminho v2 | A reemissão Muse-first exige `requestOperationId`, IDs de mandato, vínculo, contribuição Codex, digest e expiração correspondentes à mesma reserva; o SQL do insert confirma titular, grupo/projeto, fonte e vínculo. A reemissão pós-revogação ainda exige histórico revogado e autorização focal exata. | `source/src/lib/discussions/coop-admission.server.ts`; `source/src/lib/discussions/coop-web.server.ts`; SQL fixture |
| 3 | Seleção de slot/idempotência em Muse-first podia escolher vínculo incorreto ou reutilizado | Defeito confirmado | Slot selecionado pela chave idempotente `requestOperationId`; replays idênticos retornam; mesma fonte com chave divergente e reserva já consumida são recusadas; advisory transaction lock serializa admissão. | `coop-admission.server.ts`; `tests/auth/coop-muse-first.test.ts`; integração PostgreSQL |
| 4 | Gate de produção não vinculava host canônico e faltava pilot de grupo | Defeito confirmado | A configuração exige `DIGITAP_CODEX_GROUP_PILOT`; formulário confere origin, URL, `Host`, `X-Forwarded-Host` e protocolo canônicos. | `codex-config.ts`; `coop-web.server.ts`; testes de gate/host |
| 5 | Unicidade de credencial/contribuição ausente no pacote revisável | Lacuna de evidência, não ausência no schema local | O schema existente contém `credencial_sha256 UNIQUE` e `comentarios_grupo_privado.mandato_codex_id UNIQUE`; fixture valida duplicatas rejeitadas. | `schema-codex-review.sql`; `schema-coop-review.sql`; integração PostgreSQL |
| 6 | Expiração/revogação podia mudar entre autorização e escrita | Defeito confirmado | Mandato e vínculo são bloqueados durante a transação; o insert da contribuição condiciona `revogado_em IS NULL` e `expira_em > clock_timestamp()` no próprio limite de escrita. | `codex.server.ts`; teste unitário e contraprova PostgreSQL de expiração entre leitura e insert |
| 7 | Recuperação histórica após expiração/revogação de parceiro não definida | Lacuna contratual/documental | Regra explícita: membro do par cuja própria concessão continua ativa pode recuperar entradas imutáveis daquele par exato; isso não reativa nem permite chamadas do parceiro expirado/revogado. RLS e vínculo de fonte/titular continuam aplicados. | comentário/regra e query `authorized_pair` em `codex.server.ts` |
| 8 | Contraprovas PostgreSQL não apresentadas para extensão do contrato | Lacuna de evidência | Teste focal novo executado sobre PostgreSQL 17.12 descartável já existente localmente: replay, duas reservas sucessivas/concorrentes, colisão de chave/fonte, constraints de unicidade, reemissão sem autorização e reemissão exata após cadeia histórica de revogação, e expiração entre leitura e insert. | `tests/integration/coop-http-v2.database.test.ts` |

## Verificações desta candidata

- `npm test -- --run tests/auth/coop-web.test.ts tests/auth/coop-muse-first.test.ts tests/auth/cooperation-config.test.ts`: **27/27 PASS**.
- `tests/integration/coop-http-v2.database.test.ts` em PostgreSQL 17.12 descartável, loopback e socket Unix privados: **1/1 PASS**. O teste reutiliza somente o binário já existente; banco e cluster foram descartados após a execução.
- `npm run typecheck`: **PASS**.
- `git diff --check`: **PASS**.
- Os quatro testes PostgreSQL e sete testes React anteriores não foram repetidos.

## Limites

Isto é candidata local para revisão, não homologação externa nem autorização de operação. Não foram emitidos mandatos reais, configurados segredos, habilitado gate, alterado banco remoto ou feito deploy. A ativação ainda depende de revisão dos bytes e decisão focal aplicável. A autenticação humana/recuperação de senha permanece separada; as rotas locais de recuperação existentes não comprovam SMTP/redirect hospedados.

O arquivo `manifest.json` lista SHA-256 de cada fonte e teste. O manifesto não inclui seu próprio hash para evitar autorreferência.
