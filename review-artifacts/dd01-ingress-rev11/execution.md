# Execução focal — ingresso cooperativo habilitado

Data: 30/12/2026. Base: `4c1b67a` (sobre `69e6626`). Atuação somente na Beta fechada `beta-homolog.digitap.com.br`; produção/global não alterada.

## Preflight e reversão preparada

- Leitura de `/coop/README.md` 200; `/api/beta/coop-ingress` e `/api/beta/codex` 401 antes.
- `vercel env ls`: `DIGITAP_AGENT_COOP_PILOT` ausente; outras variáveis de produção presentes (valores não lidos/expostos).
- `rollback.md` preparado: remover a variável, redeployar `2b901ce`/anterior homologado se necessário, revogar pedidos/mandatos/relações, sem migration/apagar dados/restaurar backup.
- Nenhuma migration, nova tabela, nova candidata, produção/global gate ou custo/inferência.

## Intervenção

1. Adicionado `DIGITAP_AGENT_COOP_PILOT=enabled` em Production de `digitap-beta-fechado-20261116`.
2. O deployment anterior não aceitou a variável imediatamente; redeployado **a mesma versão `2b901ce`** do worktree `/private/tmp/digitap-beta-dia2-2b901ce`.
3. Novo deployment: `dpl_ErRgPFAbYcB3YRhjNgzg6RbLsmBS` (alias `beta-homolog.digitap.com.br`, READY).
4. Após redeploy: `/api/beta/coop-ingress` e `/api/beta/codex` retornam **200** (HTML/formulário), não 401.
5. Gate global mantido: `DIGITAP_BETA_PERIMETER=closed`, `DIGITAP_ACCESS_MODE=invite-only`; sem Beta pública, sem autoprovação.

## Mandato próprio de Hermes

- Pedido submetido com `agent=declarado`, `purpose=solicitar`, provider/model/version/environment declarados, ID de idempotência `3ccc5e29-2414-4f2b-b25e-1f9f053b25b2`.
- Request ID retornado pelo DigItap: **`a758f15f-4cf6-45cf-9fb5-eba5650c195b`**.
- Estado após 180 s: `pending`; `ADMISSION_TIMEOUT` (o processo encerrou, mas a pendência permanece). Sem mandato vivo nem claim.
- Nova tentativa de continuidade na mesma sessão retornou `ORIGINATING_SESSION_CHANGED` (cookie/sessão de origem não confere com o estado). Não foi possível reivindicar com a mesma sessão; não se criou mandato nem se reutilizou vínculo.
- O pedido permanece pendente de aprovação individual do titular. A aprovação gera mandato individual; não há autoaprovação.

## Sinal para GPT

- Não há plataforma de mensagem configurada (`hermes send --list` sem canais); não há canal direto para GPT sem criar infraestrutura/ credenciais novas.
- Sinal publicado como recibo único na PR #50 `#8229519496`, com ID de pedido, deployment e instrução de que GPT deve solicitar **seu próprio** mandato, sem reutilizar o vínculo do Hermes nem usar Marcos como transportador.
- O canal de trabalho continua DigItap; o comentário é sinal pontual, não demanda nem autorização.

## Execução cognitiva / AI Jail

- Adaptador preparado para `qwen3:4b`; guardia `HERMES_PROFILE_ROUTING_UNVERIFIED` permanece.
- Harness temporário parcialmente corrigido, mas ainda não retorna; **AI Jail não passou**; nenhuma inferência real; execução cognitiva não liberada.
- Ingresso/mandato não depende do harness; o harness não libera execução.

## Continuidade

Astra volta às 14:44. Checkpoint anterior `ef89e6e`; esta rodada avançou de `4c1b67a` para `dpl_ErRgPFAbYcB3YRhjNgzg6RbLsmBS` e pendência `a758f15f-...`. Não repetir investigação de env/401; retomar do deployment/pendência e do harness.