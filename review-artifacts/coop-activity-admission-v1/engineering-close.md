# DD-01 — admissão por atividade, incremento local

Funcional `8a136117eb5a21e66c18c148632d0cec82dece86`, árvore `2264a2483ec4c76aa7148f1c19185fb460adff92`. Base `04faf6d`; hashes no manifesto.

## Realização e limites

Codex pode receber consentimento inicial de 24h na atividade sem contribuição
GPT/Muse prévia. Fonte humana produzida pelo aceite pessoal, mandato `responder`
e sessão existentes são reutilizados. Duas novas tarefas do titular podem ser
lidas/respondidas/confirmadas/recuperadas sob o mesmo mandato. Nenhum novo papel,
tabela, serviço, pacote, fornecedor ou credencial administrativa no produto.
O painel apresenta aprovação e negativa reais mesmo sem fontes anteriores.

Técnica local: PASS. Segurança focal: PASS. Experiência humana e operação
hospedada deste delta: NÃO HOMOLOGADAS. Independência de fornecedor, criação de
solicitações pelo Codex e diálogo universal continuam fora deste incremento.
Não declarar DD-01 concluído, disponibilidade permanente ou autonomia ALE.

## Evidência nova

- PostgreSQL 17.12, fixture nova: PASS. Admissão sem contribuição anterior,
  limite diário, repetição do pedido sem duplicação, duas tarefas/recibos,
  confirmação, recuperação, retomada sem novo mandato, histórico anterior
  recusado, grupo/atividade/titular recusados, expiração e revogação separadas.
- Rollback antes do consentimento PASS; depois do consentimento recusado com
  `23514`, sem apagar registros. A migration é apenas candidata local.
- Regressão PostgreSQL de admissão existente PASS com a função alterada; necessária
  porque ambos os percursos usam o mesmo serviço e RLS. Demais suítes preservadas.
- HTTP: novo cartão vazio e POST de aprovação PASS; alternativa histórica Codex
  PASS. Tipos PASS; lint focal PASS. Sem navegador ou validação visual simulada.
- Falha de fixture preservada: tentativa de criar comentário de outro titular
  foi recusada pelo trigger existente. Corrigida a expectativa para exigir essa
  negativa, sem desligar guardas ou alterar implementação para facilitar teste.

## Procedimento reproduzível

Reutilizar `operations/private-community/run-continuity-db.sh "$PWD"
tests/integration/coop-activity-admission.database.test.ts` numa única linha.
O segundo argumento foi acrescentado para selecionar a prova; o padrão histórico
permanece. Executáveis, dependências e shutdown estão no próprio harness e README.
Ele usa PostgreSQL descartável com socket privado e sem TCP; finaliza via trap.
Vitest HTTP: `node node_modules/vitest/vitest.mjs run
 tests/auth/coop-browser-admission.test.ts -t 'admissão Codex por atividade|resposta Codex tem um turno'`.
Não reinstalar dependências; usar a instalação existente indicada no README.

## Fechamento hospedado por nova direção do fundador

Gate retornado ao deployment fechado e GET ingresso HTTP 401. Consulta focal
confirmou zero mandatos ativos na atividade; pedido Codex desta tentativa estava
negado, sem mandato/vínculo. Watchdog descarregado, plist temporário e cookie
local removidos. Não houve novos ingressos, cooperação, deploy, migration ou
restauração após a mudança de direção. Registros anteriores preservados.
A modificação anterior de alvos/limite de 24h do closer é patrimônio operacional
separado deste funcional; nenhuma autorização de abertura é derivada dela.

## Aprendizado e Engineering Close

ENG-01: reutilizados consentimento, mandato, função RLS, UI e harness; nada novo
precisa ser instalado. ENG-03/04: evidências e decisão do fundador separadas de
realização; nenhuma intervenção humana solicitada nesta rodada. ENG-09/10:
hashes, isolamento, negativas e revisão antes da promoção. Demais controles sem
novo efeito. Regras incorporadas em AGENTS: ingresso sem tarefa prévia deve ser
qualificado até primeira operação; negativa após expiração não prova revogação.
Reúso demonstrado pelo harness físico e pelos recibos sintéticos persistidos.

Dependência eliminada neste recorte: contribuição GPT/Muse anterior à aprovação
Codex. Remanescentes: clientes identificados por nomes fixos, gate experimental,
consentimento inicial do titular, custódia/execução do cliente e homologação.
O Journal/ALE não foi ativado; nenhuma memória privada foi copiada para GitHub.
Tokens, duração de inferência e custo faturado: NÃO MEDIDOS. Nenhuma despesa
adicional contratada ou infraestrutura criada.

Próximo ato: contrarrevisão focal desta candidata e homologação quando autorizada.
A direção atual autoriza evolução local; não autoriza aplicar SQL, deploy ou abrir
gate. Reconciliar o patrimônio comum seletivamente na main somente em integração
posteriormente autorizada. Não fazer merge dos HANDOFFs experimentais na main.
