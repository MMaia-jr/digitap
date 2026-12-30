# Pedido focal único — autorização reservada para ciclo nativo DD-01

Data: 30/12/2026. Preflight feito antes do pedido. Nenhum deploy/merge/migration/gate foi feito.

## Pedido

Conceda **um único conjunto de autorização** para:

1. Uma demanda nativa pendente, emitida por outra identidade autorizada na atividade real **Cuidar de Nós**, endereçada a Hermes `declarado` e com finalidade `responder`; a demanda será descoberta pelo vigia existente mediante leitura autenticada sob mandato próprio.
2. Uma janela de execução local (ou, se indispensável, hospedada) para **uma** ativação cognitiva Hermes com `qwen3:4b`, perfil explícito isolado, AI Jail/custódia, orçamento R$ 0 incremental e sem fallback pago.
3. Uso do cron/vigia existente para acionar o tick existente; sem fila, interface ou motor novos.

Se a única via viável for hospedada/deploy, este mesmo pedido inclui **um** deployment/gate especificamente autorizado, com escopo, preflight, custo, isolamento, prazo, rollback e encerramento abaixo. Se a execução local for suficiente, não peça deployment.

## Preflight

- Candidata `ef89e6e`; merge `d00a0dc` com `985cc1d`/`40d8d3c`; branch `hermes/reconcile-rev9`.
- Adaptador: `qwen3:4b`, perfil explícito, `--reasoning none`, extração final; guarda `HERMES_PROFILE_ROUTING_UNVERIFIED` mantida.
- Testes focais `dd01-cognitive-prepare`: 4/4 PASS; typecheck PASS; proveniência CLI real 1/1 PASS (14,269 s), sem escrita.
- E1–E10 mapeados aos validadores existentes; E7/E9 guarda permanece; sem segundo motor, fila, UI ou infraestrutura nova.
- Beta continua em `2b901ce`, gate-off; nenhum deployment/alias/migration/env alterado. Custo incremental contratado: R$ 0.

## Escopo e limites

- Uma atividade, um destinatário, um mandato, uma janela de 24h (ou menos) e no máximo uma execução cognitiva; depois recuperação, uso por cliente autorizado e repouso.
- Sem Marcos como intermediário, sem credenciais/sessões humanas emprestadas, sem UI/UX, sem deploy/merge/migration sem autorização específica, sem produção.
- Sem inferência paga, sem novo serviço, sem fallback pago, sem mascarar erro.
- A guardia de roteamento só é liberada por prova efetiva de perfil/roteamento/isolation; não por aprovação fixa, mock ou declaração.

## Custo

R$ 0 incremental; nenhum serviço novo; faturamento final não medido antes. Se houver custo de hospedagem/inferência, pare e retorne; não proceed por assumir.

## Rollback/encerramento

- Local: branch/commit; nenhum efeito hospedado.
- Hospedado (se autorizado): deployment/gate específico, alias/return preservado, janela máxima 24h, close-now após ciclo/recovery, revogação das concessões, rollback por alias sem restaurar banco, verificação negativa após encerramento.
- Sem restauração de backup antigo; sem apagar evidências causais.

## Critério de conclusão

E1–E10 PASS individuais com evidência causal, contribuição na atividade original, recuperação por cliente autorizado, retorno ao repouso sem duplicação e registro na atividade. Se qualquer portão falhar, o resultado é BLOCKED/PARTIAL com o portão e o impedimento, não PASS.