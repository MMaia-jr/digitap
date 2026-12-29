# Fio da Meada — kit de retomada

Status: estudo/artefato local, aprovado pelo fundador para uso como protocolo de retomada. Não é sistema novo, segundo Journal, segunda fonte de verdade ou gate obrigatório.

## Para que serve

Ajudar Marcos e outras IAs a retomar um trabalho sem transporte manual de contexto, sem inventar estado e sem repetir o que já foi provado. O kit não substitui Status/Handoff, Project Plan, PRODUCT_STATUS, Journal, ALE/Despachante, Memória Viva ou a decisão humana. Ele organiza a leitura e a próxima ação a partir dessas fontes.

## Hierarquia de fontes

1. Decisão humana e registro de autoridade: quem decidiu, sob qual mandato/escopo/prazo.
2. Estado operacional: Journal/ALE/Despachante, quando houver operação; Status/Handoff/Project Plan/PRODUCT_STATUS para produto/diretriz.
3. Patrimônio/documentos: engenharia, histórico, referências e provas válidas.
4. Este kit: view/prompt de retomada, não fonte nova.

Se houver conflito, a fonte mais próxima da autoridade/operação vence. O kit não converte relato, síntese ou histórico em decisão. Se não houver acesso a uma fonte decisiva, escreva `NÃO VERIFICADO`; não presuma que o GitHub reflete a worktree nem que ausência local significa inexistência.

## Campos obrigatórios

- **Identidade/escopo:** missão, branch/HEAD, ambiente, worktree/PR/Issue relevantes, data e autor da leitura.
- **Objetivo:** o que deve acontecer nesta retomada; efeito desejado; critério observável de conclusão.
- **Estado vigente:** o que é fato, o que é hipótese, o que é decisão humana e o que é realização parcial. Separe real/simulado/fixture/representação.
- **Decisões:** o que foi decidido, por quem, quando, com qual escopo/prazo; o que ficou pendente e quem decide.
- **Evidência:** arquivos/comandos/SHA/hashes, ambiente e limites; o que foi executado, o que foi relatado e o que não foi verificado.
- **Perguntas abertas:** o que falta saber, quem pode responder e o que bloqueia.
- **Próxima ação:** uma ação nominal, responsável por papel (não posse/autoria), destinatário e condição/mecanismo legítimo de retomada.
- **Limites/custo:** autorização vigente, ambientes proibidos, R$0 adicional, tempo/tokens/faturamento desconhecidos ficam `null`.
- **O que não fazer:** riscos, proibições, “não prometer”, “não simular”, “não criar segunda fonte”.
- **Aprendizado:** erro/descoberta, condição que a reproduz, prevenção, o que evitar repetir, próxima verificação.
- **Prompt de retomada:** bloco curto para colar no início da próxima sessão.
- **Validação:** como saber se a retomada funcionou; não basta a existência do handoff.

## Regras de uso

- Atualize apenas por avanço material. Não empilhe relatórios repetidos nem registre cada hipótese.
- Não crie cartão, tela, tabela, tarefa, fila, relatório ou métrica paralela por rotina.
- Não mova cookie, CSRF, token, senha ou credencial por chat/Git/Journal/Memória Viva. Custódia própria autorizada e renovação/revogação nativas.
- Não use dados pessoais/reais/credenciais em exemplo público; use placeholders.
- Não transforme este kit em gate obrigatório nem em fila nova. Ele é uma ferramenta de leitura/retomada.
- Não prometa autonomia, despertar automático ou utilidade humana sem prova própria.
- Não repita prova aprovada sem pergunta nova.
- Se a próxima ação exigir código, infraestrutura, custo, permissão ou ambiente novo, pare e proponha; não execute por conta própria.
- Se o kit não ajudar na retomada, corrija ou descarte; não institucionalize por cerimônia.

## Como usar em cinco minutos

1. Conferir Git/HEAD e o par vigente de Status/Handoff, sem inventar estado.
2. Preencher só o que é conhecido; marcar `NÃO VERIFICADO`, `NÃO MEDIDO` ou `NULL` onde faltar.
3. Escolher uma próxima ação e um responsável por papel.
4. Colar o prompt de retomada na próxima sessão.
5. Ao retomar, conferir se a próxima ação foi feita e registrar o resultado novo, sem repetir o passado.
6. Validar pela retomada efetiva por outra mão, não pela existência do documento.
