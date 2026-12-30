# Prova operacional DD-01 rev9 — resultado por etapa

Data: 30/12/2026. Frente `hermes/reconcile-rev9`; candidata `ef89e6e`; merge `d00a0dc` (`985cc1d`, `40d8d3c`).

## Etapas

1. **Sessão cognitiva inicialmente encerrada.** NÃO COMPROVADO nesta retomada. Não há daemon/SIGTERM de sessão Hermes a ser encerrado observável; a sessão desta conversa não é um processo de background do executor. A guardia impede iniciar nova execução até a prova de roteamento.
2. **Demanda legítima registrada no DigItap.** NÃO HÁ. Não foi encontrada/emprestada atividade, mandato ou tarefa real; nenhum mandato sintético foi criado.
3. **Detecção automática pelo vigia.** NÃO ARMADA. O caminho nativo existe (`--tick` → `client.list()`), mas sem config/mandato ativo; o vigia está `closed=true` e o cron não tem jobs. O cron não pode ser usado como demanda.
4. **Elegibilidade E1–E10.** MAPEADA. E6 tem configuração qualificada (`qwen3:4b`, perfil explícito, extração final); E7/E9 mantêm `HERMES_PROFILE_ROUTING_UNVERIFIED`; E1–E5/E8/E10 mapeados sem demanda/mandato/orçamento vivo. Nenhum portão foi declarado PASS real além do caminho local de testes.
5. **Reserva atômica e início automático.** NÃO OCORRIDO. `store.lease()`/claim/recovery existem e foram testados localmente; não houve reserva nem início. O tick revalida orçamento antes do preparador.
6. **Contribuição registrada na atividade original.** NÃO HÁ. Não houve inferência nem contribuição.
7. **Recuperação e utilização por outro cliente autorizado.** NÃO DEMONSTRADO real. Testes locais de recuperação/claim colisionam com o fixture determinístico; não são demanda real nem cliente hospedado.
8. **Retorno ao repouso, sem duplicação.** NÃO OBSERVADO. Não houve ciclo; o desenho de claim/idempotência/repouso existe e foi testado em fixture.

## Trabalho autorizado e executável avançado

- Adaptador cognitivo atualizado para `qwen3:4b`, perfil explícito, `--reasoning none` e extração da última mensagem final; a guardia `HERMES_PROFILE_ROUTING_UNVERIFIED` permanece.
- Teste novo de extração sem inferência; 4/4 focais PASS.
- `npm run typecheck` PASS.
- Prova focal de proveniência/CLI real (`coop-daily-port-real-provenance`) 1/1 PASS (14,269 s), sem escrever trabalho.
- Documentação de E1–E10, gatilho, bloqueio e pedido focal; sem segundo motor, fila, UI ou infraestrutura nova.
- Nenhum deploy, merge, migration, gate, Beta, produção, inferência paga ou despesa.

## Impedimento concreto

Falta autorização reservada: um mandato legítimo para um destinatário individual Hermes na atividade Cuidar de Nós, um orçamento com R$ 0 incremental, prova efetiva de isolamento/roteamento Hermes (AI Jail/custódia) e um cron/vigia armado com config nativa. Sem isso, não há trabalho autorizado e executável para o ciclo cognitivo; só há preparação e falha fechada. O pedido único com preflight está em `focal-request.md`.