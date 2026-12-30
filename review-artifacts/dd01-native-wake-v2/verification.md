# Verificação — DD-01 rev9

Data: 30/12/2026.

## Comandos e resultados

- `git merge 985cc1d 40d8d3c` em `hermes/reconcile-rev9`: merge `d00a0dc`, sem conflito; `--no-verify` não foi usado.
- `node --check` nos arquivos alterados: SYNTAX_OK.
- `node --test tests/auth/dd01-cognitive-prepare.test.mjs`: 4/4 PASS (inclui guardia Hermes sem rota e extração final).
- `npm run typecheck`: PASS (sem erro).
- `node --test tests/auth/coop-daily-port-real-provenance.test.mjs`: 1/1 PASS, 14,269 s; prova de CLI real/leitura/recover antes do trabalho, sem escrita.
- `git diff --check`: PASS.
- `npm run lint`: há 27 erros e 28 avisos **fora dos arquivos alterados** (ex.: integrações `coop-http-v3`, `coop-browser-admission-declarado`, testes de banco); não é regressão deste delta. ESLint focal dos arquivos alterados: sem erro no diff.
- Execução cognitiva real: NÃO realizada; guardia e falta de mandato/config mantêm falha fechada.

## Artefatos

- `adapter.patch`: diff do adaptador, testes e manual; SHA-256 `5db032f774e3d976202258a86a57b4f0c4709474faab6c7392c01b9a874868a4` no momento da geração.
- `eligibility-map.md`: E1–E10 mapeados aos validadores existentes; sem segundo motor.
- `trigger-status.md`: caminho nativo exato e motivo de não estar armado.
- `proof-blocked.md`: etapas 1–8 com status e impedimento.
- `focal-request.md`: pedido único após preflight; não aplica nada.

## Não declarado

Ciclo cognitivo real, despertar bidirecional, contribuição, recuperação hospedada ou operação cotidiana. A guarda `HERMES_PROFILE_ROUTING_UNVERIFIED` permanece válida.