# DD-01 — tarefas sem consentimentos e finalidade independente do cliente

Funcional `2bcc409d81dd608e1d6656931df781bc2f83a856`; árvore `72cf30e79ea8a80aa61e372872711216a6bc40db`. Base `358f46d`. Incrementos `03d7d89`
(consentimento não acionável) e `2bcc409` (finalidade explícita). Hashes no manifesto.

## Entrega local

Fila diária exclui fontes humanas de admissão por referência estruturada; fontes
agente do percurso legado não são confundidas com consentimento. Nada é apagado.
O titular escolhe solicitar ou responder para os clientes conhecidos, com um
mandato diário, identidade individual e prazo absoluto. Codex pode iniciar;
GPT/Muse podem responder. A recuperação correlaciona resultado com solicitação e
mandato; sua contagem usa finalidade, não rótulo. O painel mostra escopo registrado
sem afirmar autoridade vigente quando revogada. Readback de decisão incerta e
replay recusam finalidade divergente.

A escolha explícita é correlacionada nos campos existentes: consentimento
`pedido_id = admissão.id`, `admissão.source_id = consentimento.id`. O texto não é
interpretado como autorização. A extensão de respondentes usa essa correlação;
ausente o marcador, preserva o limite legado. Nenhuma nova tabela ou GRANT.

## Evidência executada

- RED: integração nova esperando zero tarefas recebeu uma, o consentimento.
- GREEN: fila vazia após aceite inicial e aceite Muse posterior; duas tarefas
  elegíveis após criação; read/contribute em ambos os consentimentos = 404.
- PostgreSQL 17.12: `coop-activity-admission.database.test.ts` PASS. Mantém recibos,
  duas tarefas, retomada, negativas, expiração/revogação separadas e rollback.
- PostgreSQL 17.12: `coop-activity-purpose.database.test.ts` PASS. Três pares de
  clientes sintéticos: Codex solicitante/GPT respondente, Muse/GPT e GPT/GPT.
  Autoria, solicitação/resposta/revisão, recuperação exata, confirmação/idempotência,
  retomada sem novo prazo, negação de criação pelo respondente, negação de mudança
  de finalidade e revogação. Um Codex legado não ganha acesso a tarefas Codex por
  atualização do código. Nenhum participante real foi acionado.
- Regressão PostgreSQL anterior PASS: serviço/RLS compartilhados foram alterados;
  não repetidas outras baterias. PostgreSQL encerrado pelo trap existente.
- HTTP: cinco testes diretamente afetados PASS em filtros focais (cartão sem
  fontes, alternativa histórica, One Tap, readback antigo e finalidade incerta).
  Ajuste final de texto revogado novamente verificado no teste afetado. Tipos PASS;
  lint focal PASS. Nenhuma homologação visual/browser realizada.
- Falha intermediária de fixture: o catálogo base não incluía GPT. Na primeira
  contraprova usou-se Muse já admitido; a prova de finalidade reutilizou a migration
  GPT existente no bootstrap isolado. Nenhum check relaxado.

## Reúso, economia e limites

ENG-01: código do serviço, funções SQL, consentimento inline, sessões, recibos,
harness e PostgreSQL já existentes. Dependência nova não foi necessária; não houve
pesquisa/instalação de outro componente para substituir capacidades presentes.
ENG-03/04/09/10: evidências por versão, separação de decisão/execução, hashes,
negativas, rollback e revisão antes da promoção. Nenhuma medição de tokens,
inferência ou faturamento: `null`. Nenhum serviço pago/infraestrutura adicionado.
Demais ENGs sem novo efeito operacional; não presumir uso autônomo do ALE.

Aprendizados incorporados em AGENTS, README operacional e contraprovas: consentimento
não dispara trabalho; finalidade é autoridade persistida; negativas e compatibilidade
legada precisam de provas próprias. Evita tarefa falsa e vinculação obrigatória
entre respondente e um fornecedor. Memória Viva não recebeu duplicata pública.

Disponibilidade do servidor, mandato e cliente permanecem separados. Janela segue
encerrada conforme recibo anterior; nenhuma consulta/operação Beta nesta rodada.
Não houve ingressos, comunicação entre IAs, deploy, merge ou migration hospedada.
O catálogo ainda limita nomes admitidos e o legado histórico mantém suas regras.
Não há despertar autônomo, plataforma permanentemente aberta ou DD-01 concluído.

## Retomada

Comandos/harness e dependências em `operations/private-community/README.md`;
usar os dois testes específicos e a regressão compartilhada somente quando o delta
impactar novamente seus controles. Não instalar PostgreSQL/Vitest nem reaplicar
migrations aprovadas. SQL adicional só local; revisão independente e autorização
material antes de homologação hospedada. Continuar engenharia independente conforme
o GOAL, sem acionar participantes. Aprendizado comum nesta branch, sem merge na main.
