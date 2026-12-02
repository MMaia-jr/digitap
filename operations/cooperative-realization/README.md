# Inteligência cooperativa em realização produtiva — IC-RP-01

Candidata funcional sobre main `787832d218410f1578898b11d4adc76ee95838fa`, branch `feat/inteligencia-produtiva-20261202`. CONS-01 está encerrada. Esta operação registra software, contratos e limites; direção e precedência continuam no Project Plan.

## Percurso implementado e reutilização

Memórias/fontes versionadas e curadoria existentes → consulta explícita em Ideias → trecho literal com natureza/fontes/versão/limites → texto privado → interpretação opcional pelo contrato E4/G5 existente → revisão humana/decisões → conversão idempotente → atividade privada com fotografia da origem → planejamento, realização declarada e evidências textuais existentes → recarga/nova sessão. Não há motor novo de busca, memória, autorização ou IA.

A consulta documental usa GET `/api/e4?action=subjects`, `/api/memorias?presenca=…` e a releitura autorizada do histórico. Não baixa fontes externas nem interpreta automaticamente. A pessoa escolhe um trecho literal; a fotografia bibliográfica exclui os campos estruturados de IDs internos, conta e escopos. Conteúdo livre e autoria continuam sujeitos à revisão; não há certificação automática de anonimização ou verdade. A incorporação invalida a preparação/prévia anterior. O limite de interpretação de 2.000 caracteres e a confirmação dos dados exatos permanecem; o rascunho manual aceita até 20.000.

A conversão guarda o título/texto revisado no evento privado existente. O acompanhamento recupera essa fotografia somente com autorização da atividade, conta autora e ideia ainda própria. Não modifica a descrição pública. Revisar a ideia não reescreve a fotografia; excluir a ideia remove a fotografia e preserva metadados de retry/auditoria. O purge da aplicação é complementado pela migration focal `20261202233000_idea_origin_erasure.sql`, necessária para consumidores DELETE diretos. A migration está preparada e NÃO aplicada. Sem ensaio PostgreSQL real, o aceite físico desse contrato permanece BLOCKED. Legado sem fotografia retorna ausência, sem inventar fonte.

## Procedimento de utilização concentrada — somente após ambiente qualificado

1. Entrar em conta de exercício própria, em ambiente local isolado, abrir sua presença e revisar/importar `public-source-batch.json` pelo importador existente. O componente preenche o subjectId da presença escolhida; não inserir UUID de outra pessoa. O lote usa exclusivamente uma síntese de documento público fixado por SHA, classificada como inferência do agente, não pesquisa de mercado ou decisão humana.
2. Em `/meu-espaco/ideia`, registrar a necessidade concreta: delimitar uma oferta candidata com as competências existentes, sem pressupor cliente, preço ou disposição a pagar. Usar **Consultar memórias documentais**, escolher a presença e a fonte, ler contexto/limites, selecionar um trecho pertinente e acrescentá-lo explicitamente à proposta. Ajustar o texto total para até2.000 caracteres se houver interpretação.
3. Conferir os dados exatos e o destinatário antes de confirmar uma única operação real autorizada. Contexto E4 é opcional e exige autorização própria. Não incluir dados privados: a autorização recebida nesta missão cobre uma síntese pública e uma operação de até2.000 caracteres/6.000 tokens de saída com saldo existente, condicionada às políticas vigentes. Não habilitar política de provedor por simples preenchimento de variável. Se a operação falhar, não repetir a chamada paga automaticamente.
4. Revisar/corrigir/rejeitar a interpretação. Registrar a decisão humana separadamente, incluindo incertezas e alternativas; salvar a ideia privada. Uma hipótese não vira demanda ou contrato.
5. Criar a atividade pela conversão existente, conferir título/descrição, data verdadeira e próxima ação. Retomar o acompanhamento e conferir a origem e as decisões. Executar uma ação empresarial delimitada — por exemplo, decidir inclusões/exclusões de uma oferta candidata a partir das fontes — sem contato comercial, representação ou compromisso externo.
6. Registrar o que realmente foi feito, o resultado/limites e uma evidência textual que sustente somente a afirmação indicada. Recarregar, sair/entrar novamente e recuperar fonte, decisão, ação e resultado. Conferir também que outra conta não tem acesso. Anexos binários não são condição para esse recorte; Storage não está qualificado na scratch.
7. Observar dificuldades, ajuda, correções/retrabalho e nova capacidade de ação. Comparar com o método habitual apenas se observável; desconhecidos ficam null. Preservar resultado negativo/inconclusivo. A sessão do fundador não aprova G6/G7 integralmente nem substitui QA independente desktop/mobile.

## Estado dos quatro aceites

| Dimensão | Estado e evidência disponível |
|---|---|
| Técnico | Candidata implementada; RED/GREEN, regressões, tipos/lint/build disponíveis. Persistência física/retomada no navegador ainda BLOCKED por ambiente. Fetch/SQL simulados não são prova de DB real. |
| Segurança/privacidade | Revisão independente e contraexemplos corrigidos; titularidade e controles existentes preservados. Trigger preparado, ainda sem ensaio físico/RLS/concorrência. Sem aceite integral. |
| Inteligência | Percurso admite revisão e proveniência; uma operação real especificamente autorizada, ainda NÃO executada. Simulação/engenharia não homologam interpretação real. |
| Utilidade | Sessão concentrada preparada, NÃO realizada. Nenhuma oferta foi aprovada pelo fundador, cliente contatado ou benefício observado. |

## Impedimento material atual e autorizações

A scratch existente reprovou a precondição de isolamento: publicação IPv6 wildcard observada pelo verificador, antes de qualquer SQL. O fundador autorizou somente o lote SQL local exato (SHA256253065f6b662127e441f6673948f4a05f83444a7e4fd741ced93c31835da7863), condicionado aos gates; o gate abortou e nada foi aplicado. A primeira qualificação do executor havia confundido wildcard com loopback; erro corrigido, sem esconder a tentativa. Recibos detalhados/topologia/chaves ficam locais, fora do Git.

Resolver bindings/recriar containers/alterar infraestrutura não está autorizado e não foi feito. Não utilizar a stack original para contornar o bloqueio, reabrir ENG-02/DOG-E02 ou iniciar serviço novo. O uso independente da candidata aguarda ambiente adequado e consentimentos pertinentes; a operação de IA autorizada permanece não consumida. Não houve deploy/release, contato comercial ou transmissão a provedor.

## Engenharia e evidências

Reutilizados TDD, seleção/revisão proporcional, delegação delimitada e instrumentos determinísticos ENG existentes, sem reiniciar ENG01–12 ou construir orquestrador. Registros RED e revisões preservados localmente; o recibo público agregado `evidence.json` e `artifacts.json` vinculam somente arquivos compartilháveis. O build não comprova segurança, inteligência ou utilidade.

Dados privados, topologia, credenciais, logs de sessão e materiais restritos não acompanham esta operação. Métricas de modelo/tokens/custo/duração/intervenção desconhecidas ficam null; não inferir economia pelo paralelismo. Próximas oportunidades de produto pelo uso humano ainda não foram observadas.
