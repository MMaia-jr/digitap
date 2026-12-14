# Auditoria da ficha ganha-ganha — onde faltava (14/12/2026)

Pergunta de Marcos: *"e voce ja analsou se nao ficou faltando isto em algum
lugar a mais ?"* Não tinha analisado. Esta é a análise, com correção onde
dava para corrigir sem reescrever histórico nem virar acúmulo.

Rotina: sete campos (ensinar / aprender / aprendeu / como foi feito / modo
de fazer / modo de usar / onde quebra), firmada na PR #26 do digitap e na
habilidade `documentacao_ganha_ganha`.

## Método

Conferidas em 14/12/2026: PRs abertas dos dois repositórios (digitap: 13
abertas; Digitap-TxAI: nenhuma aberta, #9–#12 integradas), busca local por
"ganha-ganha / o que tem pra ensinar / modo de fazer" no workspace, e as
frentes ativas da noite (série, oficina, proposta Hylo, ciclo entre IAs).

## Resultado

| Superfície | Ficha? | Correção nesta rodada |
| --- | --- | --- |
| PR #26 digitap (cinco peças) | Completa (rotina + ensinam + como foi feito) | Auditoria anexada à PR |
| PR #25 digitap (home por intenção + proposta Hylo) | **Faltava** — proposta e diálogo ricos, sem ficha | Ficha adicionada à branch da PR |
| PR #24 digitap (ciclo entre IAs + HYLO-04) | **Faltava** — evidência PARTIAL registrada, sem ficha | Ficha adicionada à branch da PR |
| Série *Nós mesmos* ep.1 (PR #11 Digitap-TxAI, integrada) | **Faltava** — editorial encerrado, sem ficha | Ficha retroativa local + Drive; entra no repo na próxima PR que tocar a série (não abrir PR nova só pra isso: anti-acúmulo) |
| Oficina prática de IA (PR #10 Digitap-TxAI, integrada) | **Faltava** — investigação forte, sem ficha | Idem: ficha retroativa local + Drive |
| PR #22 (MVP candidata), #23 (InovaCAR), #21/#20/#19/#18/#11/#10/#8/#2 digitap | Sem ficha; anteriores à rotina e/ou de outros contribuintes | **Não corrigir em massa**: ficha é de quem contribui; carimbar PR alheia/antiga vira burocracia. Quando uma for retomada, a ficha nasce com a retomada |
| Kit de monetização, kit Transmissão 001, guia do avatar, feed launch kit, aberturas | Parcial (ensina/como feito em parte; faltam aprender/onde quebra nomeados) | Registrado aqui; ficha completa só se a peça voltar a ser trabalhada — documentar arquivo morto é acúmulo |
| Job PR noturna + habilidade | Com ficha exigida | Nada a corrigir (verificado) |

## Regra que sai da auditoria

Ficha retroativa só para frente **ativa**; peça arquivada ganha ficha quando
for reaberta, não por varredura. E PR integrada não se reescreve: a ficha
retroativa mora local/Drive e entra no repositório junto da próxima
contribuição real naquela frente.

## Ficha desta auditoria

1. **Ensina:** auditar a própria rotina antes de cobrá-la dos outros; custo:
   uma noite de varredura que poderia ser produção — por isso escopo ativo.
2. **Aprender:** se as fichas retroativas serão lidas/usadas ou viram papel;
   próximo experimento: a próxima PR noturna citar uma delas.
3. **Aprendeu:** com Marcos — "não faça as coisas de forma rasa" vale também
   para a rotina que nasceu da correção; rotina sem auditoria vira slogan.
4. **Como foi feito:** listagem de PRs abertas via conector GitHub, busca
   textual local, leitura das frentes ativas; tempo exato `null`.
5. **Modo de fazer:** listar superfícies ativas → classificar
   completa/parcial/falta/não-aplica → corrigir só ativa → registrar o resto.
   Caso negativo: se tudo sair "completa", a auditoria foi rasa.
6. **Modo de usar:** ler a tabela antes de abrir PR nova; não esperar que
   ela substitua julgamento sobre PRs antigas de outros contribuintes.
7. **Onde quebra:** não auditei conteúdo interno das 13 PRs linha a linha
   (só presença/ausência de ficha e estado); Drive não foi varrido inteiro.
