# Engineering Close — mandato único por atividade

Funcional `f5afd5e96c233ad1d64272051b604d496406bb8a`, árvore `5f143ac463f3da7604384d44d8e7e2d09a217cf1`. Candidata local; não implantar versões parent v1–v4.

## Realização e evidência

- Um mandato por cliente/atividade, até 24h da decisão. Nenhum filho, slot ou nova autoridade ao selecionar tarefa.
- Solicitações próprias GPT, duas tarefas independentes, respostas Codex e avaliações GPT: mesmo mandato por inteligência. `coop_source_id` preserva referência por contribuição; `coop_daily_reads` preserva leitura por tarefa. Nenhuma fila ou autoridade adicional.
- Claim após 15m dentro do convite de 2h, replay do mesmo claim devolvendo a mesma credencial, outra sessão negada; segredo pendente não opera como Bearer. Sessão diária HttpOnly/Secure/Strict até expiração absoluta. Renovação manual não é necessária e a chamada legada de retomada não alonga o mandato.
- Repetição devolve o recibo existente; confirmação não escreve. Contagem usa resultados persistidos. Recuperação retorna par exato. Nova sessão recebe só o par escolhido, incluindo uma resposta cuja fonte difere da âncora original do mandato.
- Histórico antigo não consentido negado pelo serviço e por SELECT direto sob RLS; atividade diferente negada. Revogação/expiração negam operações e retomada. Rollback limpo executado e rollback com evidência recusado.
- Painel mostra autorização diária e distingue encerramento do prazo de ingresso. Não afirma conexão comprovada apenas pelo vínculo. Termos do consentimento e UI expõem escopo futuro e história selecionada.

Prova: `tests/integration/coop-browser-admission.database.test.ts` no harness PostgreSQL 17.12 real isolado, 1/1 PASS; 21/21 HTTP focais; typecheck, lint focal, build Webpack e diff-check PASS. O último ajuste de teste acrescentou contagem de registros e repetição de claim; não alterou código após build. Os hashes do manifesto vinculam a prova ao conteúdo publicado. PostgreSQL e symlink de dependências encerrados/removidos pelo trap. Nenhum serviço instalado, custo adicional observado R$0; tokens, tempo humano e faturamento final NÃO MEDIDOS.

## Aprendizado aplicado e reprodução

Decisão do fundador: mandato, tarefa, credencial e recibo são conceitos distintos. Aplicação: SQL/serviço mantêm um mandato e registram somente evidência por tarefa. Evita criar autoridade e perder proveniência a cada renovação. A contraposição ao parecer GPT #8147720537 é material: removemos a rotação/filhos em vez de manter a complexidade que a causava, usando a sessão revogável de 24h expressamente permitida pelo fundador.

Perda de resposta no ingresso: derivação determinística e separada da credencial da mesma sessão originadora, sob locks/validade, torna o claim repetível sem duplicar efeito. Verificado no PostgreSQL; não alegar prova de transporte real do Sol Instant.

Procedimento, executáveis, dependências e comandos: `operations/private-community/README.md`, seção contrato HTTP cotidiano. Harness existente `run-continuity-db.sh` reutilizado sem reinstalar PostgreSQL/Vitest; custódia e backups históricos preservados. ALE/Journal não foram ativados: o serviço SQL/HTTP executa deterministicamente sob requisição. Não há prova nova de despertar autônomo nem importação Memória Viva.

## Próximo portão

GPT Sol Instant: contrarrevisar somente esta composição e os novos bytes, especialmente escopo histórico, replay de claim, RLS e mandato único. Parecer favorável não abre janela. Depois, apresentar uma única autorização hospedada com catálogo, backup aplicável, duas migrations na ordem do README, deployment exato e janela/encerramento. As 24h do mandato não ampliam a autorização da infraestrutura. Cooperação cotidiana real segue INCONCLUSIVE até cliente próprio, autoridade legítima e recibos hospedados.
