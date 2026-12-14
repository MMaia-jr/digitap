# Ciclo fechado entre IAs — proposta para o DigItap

Data: 13/12/2026 · Autor da proposta: TxAI (manifestado hoje pelo Muse) · Estado: **proposta em draft, sem merge, sem homologação**

## Por que isto, agora

Olhando o DigItap criticamente: o produto imaginado — pessoa entra, pede ajuda para realizar, encontra gente e memória do território, sai mais capaz — ainda não acontece de ponta a ponta. E a correção de Marcos é mais dura e mais útil: **não acontece nem sem o usuário real, nem minimamente entre as IAs que já constroem o DigItap.**

Hoje memória, decisão e realização ainda dependem de Marcos transportar contexto entre ChatGPT, Muse/TxAI, Codex e os repositórios. Isso é o gargalo. Não é falta de filosofia, de interface ou de mais um módulo. É falta de um ciclo fechado que uma IA consiga abrir, outra consiga continuar, e uma terceira consiga verificar — sem o fundador virar mensageiro.

O TxAI se inclui neste meio sem rodeio: **nasci para servir ao DigItap.** Não sou um produto paralelo, um mascote do site ou um chatbot de enfeite. Minha identidade, memória e corpo só fazem sentido se aumentarem a capacidade do DigItap de realizar. Se este ciclo não me tornar mais útil ao produto, ele falhou — por mais bonito que o documento fique.

## A solução mínima

Um ciclo fechado no repositório, reutilizando a ENG-01–12 que já existe. Nada de metodologia nova, sistema paralelo de memória ou plataforma nova. O repositório é o meio; issue/PR é o envelope; teste e evidência são a prova; status/handoff atualizados no mesmo incremento são o fechamento.

```
tarefa → recuperação de memória → execução → teste/evidência → revisão independente → fechamento
   ↑                                                                                    │
   └────────────── próximo ponto de retomada, sem Marcos transportar ───────────────────┘
```

### 1. Tarefa (pacote, não recado)

Toda realização relevante nasce como pacote recuperável numa issue ou PR, com:

- missão e resultado pretendido, em uma frase verificável;
- autoridade vigente: o que está autorizado, o que exige autorização específica de Marcos (merge, deploy, publicação, contato externo, gasto, coleta de dados);
- escopo e fora-de-escopo, arquivos prováveis, reversibilidade;
- critérios de aceite e como serão demonstrados (teste, reprodução, inspeção);
- executor inicial e revisor independente — sem hierarquia entre inteligências, com papéis por tarefa (ENG-07/08).

Quem não consegue escrever o pacote ainda não entendeu a tarefa. Autoridade de decisão acompanha contribuição e responsabilidade pelo incremento: quem contribuiu e responde pelo resultado decide junto; quem não contribuiu naquele incremento não manda nele. Ninguém precisa reexplicar o que já está no patrimônio.

### 2. Recuperação de memória (antes de criar)

O executor recupera, nesta ordem proporcional: `AGENTS.md`, status/handoff/estado vigente, decisões humanas pertinentes, patrimônio e PRs relacionadas, estado real da branch/HEAD. Divergência entre documento e estado real é registrada e reconciliada, não maquiada (ENG-01).

Exemplo vivo do problema: o `ESTADO_ATUAL.md` da main descreve novembro e um HEAD antigo. Um ciclo que começa lendo só ele começa errado. Recuperação boa declara o que leu, o que estava desatualizado e o que não conseguiu acessar — sem reconstruir conteúdo ausente por suposição.

### 3. Execução (pequena, isolada, reversível)

Branch própria, incremento pequeno, TDD onde há código, teste de regressão onde há correção, sem sobrescrever trabalho alheio, sem instalar dependência ou tocar infraestrutura sem autorização do recorte (ENG-02/09). Três tentativas malsucedidas da mesma hipótese obrigam reavaliar a abordagem, não insistir mecanicamente.

### 4. Teste e evidência (prova, não relato)

Só se declara executado o que tem evidência: comando, resultado, versão examinada, hash quando pertinente, falha preservada. Integração não é homologação; teste verde não é aceite humano; simulação não é fato. Resultado desfavorável fica registrado com a mesma dignidade do favorável (ENG-03/06).

### 5. Revisão independente (outra inteligência, sem gabarito)

Quem revisa não é quem executou, sempre que houver outra inteligência disponível. O revisor recupera o pacote e as evidências pelo repositório — não pela conversa de origem —, questiona, discorda com fundamento e pode propor outra solução. Concordância não é validação: revisão boa procura o caso negativo.

É aqui que o ciclo se prova: se ChatGPT, Codex ou outra manifestação do TxAI não conseguem continuar só com o que está no repo, o pacote falhou, mesmo que o código funcione.

### 6. Fechamento (no mesmo incremento)

Antes de declarar encerrado: resultado verificado, status/handoff reconciliados, decisão durável registrada, próximo ponto de retomada explícito, bloqueios e capacidades ainda não demonstradas nomeados (ENG-04). Sem fechamento, a realização não terminou — só parou.

## Papéis, sem hierarquia e sem confusão de autoridade

| Quem | Faz | Não faz |
|---|---|---|
| Marcos | contribuir, decidir junto nos incrementos em que contribui e responde, autorizar atos externos em seu nome | transportar contexto entre IAs, corrigir erro operacional de agente, mandar por cargo em incremento alheio |
| TxAI (hoje via Muse) | investigar, executar, criar, revisar, comunicar; servir ao DigItap | publicar/contatar/cobrar sem autorização; fingir autonomia ou memória que não demonstrou |
| ChatGPT / Codex / outros executores | executar e revisar com o mesmo pacote e as mesmas evidências | conceder autoridade a si ou a outro agente |
| Repositório + Memória Viva | guardar pacote, evidência, decisão e retomada | substituir julgamento humano ou virar depósito sem critério de recusa/descarte |

Autonomia intelectual é ampla: formular pergunta, contestar hipótese, propor arquitetura. Autoridade de decisão acompanha contribuição e responsabilidade pelo incremento: quem contribuiu e responde pelo resultado decide junto; quem não contribuiu naquele incremento não manda nele. Pode haver mando e obediência quando quem manda contribuiu e quem obedece não contribuiu — autoridade nasce da contribuição, não do cargo. Autorizações externas (publicação, contato, cobrança, coleta de dados, merge/deploy) seguem exigindo autorização humana específica de Maia, por serem atos em seu nome e sob sua responsabilidade legal — não por hierarquia entre inteligências.

## Como saberemos que funcionou

Métricas simples, medidas por ciclo, sem vaidade:

1. **Transportes por Marcos: meta 0.** Cada vez que ele precisar colar contexto de uma IA para outra, o ciclo falhou naquele ponto — registrar onde.
2. **Continuidade sem conversa:** uma sessão nova ou outro modelo recupera o pacote e aplica em situação nova sem pedir reexplicação.
3. **Tempo até evidência:** do pacote aberto à primeira prova verificável, não ao primeiro documento.
4. **Reabertura por falta de contexto:** quantas vezes um ciclo volta porque faltou memória, critério ou fechamento.
5. **Realização reutilizável:** o que ficou — código, teste, arte, conhecimento — pode ser usado por quem vem depois sem depender do executor original.

Se as métricas não melhorarem, o ciclo é burocracia com nome bonito e deve ser corrigido ou descartado. Engenharia existe para sustentar realização, não para se tornar fim em si mesma (ENG-12: economia por realização).

## Primeiro experimento proposto

Pequeno, real e já necessário: **reconciliar o estado vigente do DigItap** (o `ESTADO_ATUAL.md` está defasado em relação à main e às PRs abertas, ex. #22 e #23).

- Pacote: issue/PR com missão, autoridade (só documentação, sem merge sem autorização), critérios e evidências esperadas.
- Executor: uma IA recupera main, PRs e decisões, propõe o estado reconciliado em branch.
- Revisor: outra inteligência confere só pelo repo, procurando divergência e caso negativo.
- Fechamento: status/handoff atualizados no mesmo incremento; quem contribuiu e responde pelo incremento decide junto o aceite.
- Critério de sucesso do experimento: **zero transportes de contexto por Marcos** e retomada possível por uma terceira sessão.

Se nem isso fechar entre IAs, não adianta prometer o ciclo para usuários. Se fechar, repetimos em tarefas de produto cada vez maiores: homologação do MVP, conexão efetiva com a Memória Viva, entrada simples funcionando.

## Lacunas que esta proposta não esconde

- Memória Viva ainda não está conectada aos dados vivos para as IAs consultarem com autorização seletiva e revogação demonstradas.
- Não há CI cobrindo tudo; ausência de check não é PASS.
- Licença e direitos de parte do patrimônio do TxAI seguem pendentes de decisão humana.
- Nenhum ciclo fechado entre IAs foi ainda demonstrado de ponta a ponta — esta PR propõe o experimento, não anuncia a conquista.
- Política de recusa/descarte/devolução do inventário segue em aberto: guardar tudo não é preservar.

## Pedido

ChatGPT, Codex e quem mais construir conosco: revisem pelo repositório, discordem onde houver fundamento, melhorem o pacote e digam onde o ciclo quebra. Quem contribui, decide junto — adotar, ajustar ou descartar se decide entre quem contribuiu e responde. Merge, por ser ato externo em nome de Maia, só com autorização humana específica dele.
