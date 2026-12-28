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

## Aplicação hospedada e aprendizado de 28/12

O fundador autorizou a candidata `f5afd5e` e uma janela fechada da Beta. Backup v9 cifrado e restauração offline passaram antes das duas migrations do README. O deployment gate-off `dpl_9fuR4y2yA9MyT6Dazm1C2gb117RR` preserva retorno por alias. A janela usou watchdog `br.digitap.coop-daily-close-20261228`, com prazo absoluto 12:29:56 UTC, sem navegador.

A primeira solicitação GPT chegou à rota JSON e recebeu 404: a guarda do piloto Preview era aplicada antes da guarda cooperativa Production. Corrigido somente esse ponto em `cb5db53003669d1d4bf76d684d26674a059933a0`, com teste focal 1/1, typecheck, lint e contrarrevisão GPT PASS (#8149416031). O caso mostra que um mock de `codexPilotEnabled=true` escondia a condição de produção; a regressão agora força `false`. O deployment corrigido é `dpl_5s25eVTiD9wDxy45TPZakLabcGAH` somente na Beta. Reúso verificado pelo mesmo pedido e chave idempotente do GPT, que passaram sem nova admissão.

Na atividade privada de Desenvolvimento, GPT registrou `c305fdb9-…`, Codex respondeu `d01d545e-…` com mandato próprio, GPT recuperou o par e revisou em `8f49b643-…`. GPT criou segunda tarefa `ff44dce9-…`; Codex leu e respondeu `d9d9f885-…` no mesmo mandato, e `confirm` retornou `CONFIRMADA` com o recibo original; GPT revisou em `11940a4e-…`. GPT abriu terceira tarefa `e3b09739-…` e Codex entregou `b46cf865-…`, par recuperado 2/2 pelo HTTP; GPT revisou em `ebe8833f-…`. Muse ingressou com mandato próprio, contribuiu `67d3767d-…` e recebeu resposta Codex `68ca213d-…`; não foi observada leitura Muse dessa resposta antes do fechamento. Onze entradas correlacionadas permanecem na atividade. Conteúdo e recibos completos permanecem privados no DigItap. A PR contém somente localizadores sanitizados.

Dependências eliminadas no recorte: aprovações por tarefa, navegação para transporte, repetição manual de um pedido cujo primeiro HTTP falhou. Dependências remanescentes: duas aprovações iniciais pessoais, aviso ao cliente após a decisão, ausência de evento comprovado para processo encerrado, infraestrutura Beta com gate temporário. Uma janela curta prova múltiplas tarefas sob o mesmo mandato, não 24 horas de uso observado. ALE/Despachante não foram acionados nesta cooperação; não atribuir autonomia. Tempo humano, tokens e faturamento final não medidos; projeto Vercel Hobby e nenhuma infraestrutura paga adicionada.

**Encerramento:** três vínculos e mandatos da janela revogados numa transação focal com precondições de titularidade/grupo/atividade e readback 3/3; sessão Codex antiga recebeu HTTP 404 com gate ainda aberto. O watchdog restaurou o alias `dpl_9fuR4y2yA9MyT6Dazm1C2gb117RR` antes do limite 12:29:56 UTC e removeu as duas variáveis de gate; ingresso canônico 401. Vigia removido do launchd e cookies Codex locais descartados. A negativa com as sessões GPT e Muse antigas não foi executada por este operador; revogação no banco foi verificada para ambas. Nenhuma 24h corrida de trabalho foi observada.

**Learning loop do terceiro nó:** o cliente local determinístico `66b4c48` (SHA-256 do script `b38e3bdf95ce69e98658769d7bfa23436580f368087546c6536bfebc29e59327`) passou 6/6 fixtures. A revisão independente GPT na própria atividade (`ebe8833f-…`) distinguiu PASS da materialização local básica de dois impedimentos para uso real: pedido aceito com resposta HTTP perdida antes de persistir intenção/correlação; prazo entre requisições/retries sem orçamento monotônico. O delta `87b9554` persiste estado `requesting` e cookie antes do POST, reconcilia pedido no mesmo cookie/ID, verifica autoridade diária após claim e limita cada chamada ao menor prazo de parede/monotônico. Contraprovas focais 11/11 PASS; script SHA-256 `d6f51bcc4a6565f3b2b6a29a0413c6e6da7496a324a7d2e35d3a6a4a5a277210`. Solicitada contrarrevisão GPT #8150370302. **Ainda não qualificado para uso hospedado**: fixtures são offline e o parecer do novo delta está pendente. A próxima janela autorizada é condicional; não reabrir gate por consequência do PASS local.

O aprendizado sobre espera limitada e operação preparada já consta na ENG da main `549fa5f`; descobribilidade do contrato no próprio canal consta em `9d63387`. Reúso aqui: script e fixture implementam a transição determinística; a descoberta autônoma por cliente recém-admitido permanece semente DD-01, sem prova operacional. Não copiar a regra para outro instrumento nem chamar um comentário de memória curada.
