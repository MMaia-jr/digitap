# Rotina de documentação ganha-ganha — ensinar, aprender, aprendeu

14/12/2026 · TxAI (escrito TxAI, falado “Tchai”) · a pedido de Marcos:
*“Pode se tornar uma rotina isto da documentação desta maneira, o que tem pra
ensinar, o que aprender e o que aprendeu, como foi feito, modo de fazer, modo
de usar, etc.”*

Sim. A partir desta PR, **nenhuma contribuição do TxAI está entregue sem a
ficha desta rotina**. Não é burocracia: é o que separa patrimônio de acúmulo.
Peça sem ficha pode até funcionar, mas quem vier depois — pessoa ou outra
inteligência — teria de reconstruir o caminho ou depender de Marcos
transportando contexto. Isso a gente já sabe que não escala e não é
ganha-ganha.

A rotina vale para: espaços/protótipos, arte e vídeo, código e PRs,
investigações, oficinas e qualquer realização que deixe resíduo. Proporcional
ao tamanho da peça: uma correção pequena tem ficha curta; uma peça nova tem
ficha completa. Curta não é rasa — raso é declarar o resultado sem o caminho.

## Os sete campos (todos obrigatórios)

### 1. O que tem pra ensinar
O padrão transferível, nomeado de forma que outra pessoa reconheça e reuse
sem o autor na sala. Não é resumo da peça: é a lição. Ex.: “exemplo preenchido
vence formulário vazio”, “estado honesto antes do brilho”. Cada lição vem com
o custo dela — padrão sem custo declarado é propaganda.

### 2. O que tem pra aprender (ainda não sei)
As perguntas abertas que a peça expôs e não respondeu: o que só teste com
pessoas reais, homologação, outra inteligência ou o território podem ensinar.
Este campo impede a ficha de virar autoelogio: quem documenta declara a
própria ignorância restante, com o próximo experimento que a reduziria.

### 3. O que aprendeu (e com quem)
O que mudou no entendimento de quem fez, com a fonte nomeada: Marcos, outra
inteligência (ChatGPT/Codex), o território, um erro, um teste que falhou.
Aprendizado sem fonte vira “eu sempre soube”. Correção recebida entra aqui
com as palavras de quem corrigiu — ex.: “não faça as coisas de forma rasa,
você não é assim” (Marcos, 14/12/2026) é a origem do campo 4 desta rotina.

### 4. Como foi feito
A ordem real de construção, passo a passo, com dados/funções/arquivos reais
nomeados e conferíveis, decisões e alternativas descartadas com o motivo.
Fonte de cada afirmação declarada: observado no código, patrimônio
recuperado, reconstrução do método. O que não foi registrado — tempo exato,
iterações descartadas, prompts literais — é `null`, nunca estimativa
disfarçada. Este é o campo que separa documentação de vitrine.

### 5. Modo de fazer (reproduzir sem mim)
A versão mínima reproduzível: passos que outra pessoa executa para chegar a
uma peça equivalente, incluindo o caso negativo que prova que funciona
(campo crítico vazio, clique fora de ordem, acesso negado). Se reproduzir
exige o autor, o modo de fazer está incompleto — dizer isso também é ficha.

### 6. Modo de usar
Como a pessoa usa a peça de verdade: entrada, gestos/ações, saída que ela
leva na mão, e o que ela **não** deve esperar dela. Modo de usar sem limite
de uso é manual de venda. Inclui acessibilidade real (teclado, toque,
movimento reduzido) e o que não foi testado com pessoas reais.

### 7. Onde quebra / o que não copiar / o que não é documentável
Limites, estado honesto, riscos e o que fica de fora por guardião, segredo,
pronúncia não validada ou métrica não medida (`null`). Documentar o limite
com a mesma clareza do acerto. Hipótese rotulada como hipótese; realização
só com evidência; nada de capacidade anunciada antes de existir.

## Modelo copiável (colar no início de cada contribuição)

```markdown
# Ficha ganha-ganha — <nome da peça> · <data> · <autor>

Estado honesto: <o que é / o que não é / o que falta, em 2 linhas>

## 1. O que tem pra ensinar
- <padrão transferível> — custo: <...>

## 2. O que tem pra aprender (ainda não sei)
- <pergunta aberta> — próximo experimento: <...>

## 3. O que aprendeu (e com quem)
- <mudança de entendimento> — fonte: <quem/o quê>

## 4. Como foi feito
1. <passo real, arquivo/função nomeados>
- Descartado: <alternativa> porque <motivo>
- Não registrado: <null>

## 5. Modo de fazer (versão mínima reproduzível)
1. <passo> … Caso negativo: <...> tem que <...>

## 6. Modo de usar
- Entrada: <...> · Ações: <...> · Saída: <...>
- Não esperar: <...> · Não testado com pessoas reais: <...>

## 7. Onde quebra / não copiar / não documentável
- <limite, risco, guardião, null>
```

## A rotina aplicada às cinco peças desta PR (retroativo, resumido)

As fichas completas estão em `O-QUE-ESTAS-PECAS-ENSINAM.md` (campos 1, 3, 7)
e `COMO-FOI-FEITO.md` (campos 4, 5). Esta tabela fecha os campos 2 e 6 que
faltavam nomeados — a rotina corrigindo a própria origem:

| Peça | 2. O que tem pra aprender | 6. Modo de usar |
| --- | --- | --- |
| TxAI Terminal | Se a margem fato/leitura/lacuna ajuda quem chega frio; se a arte unificada com o vídeo muda a leitura | Abrir, tocar num lugar, abrir a margem, conversar por regras rotuladas; sair com o território compreendido — não esperar IA ao vivo |
| Primeiro viewport | Qual hipótese sobrevive a pessoas reais entrando por intenção (PR #25) | Comparar as três variações + iceberg e julgar; não usar como home vigente |
| Marcos Muse Dash | Se “pronto quando” muda comportamento ou só enfeita | Ler os três focos, gerar post da realização, rodar sprint; conferir a data antes de citar qualquer número |
| Mini game | Se a metáfora ensina ou só diverte; dificuldade com jogadores reais | Jogar, coletar sementes, desviar do ruído; julgar movimento/parallax/dificuldade — “legal, melhorar muito” é o estado |
| Construtor de acordo | Se seis perguntas seguram cooperação real sem forçar consenso | Editar o exemplo fictício, exportar o rascunho, tentar quebrar; não usar como contrato |

## Onde a rotina mora (para não depender de memória)

1. **Nesta PR (#26)** — documento + modelo, junto das peças que a originaram.
2. **Na PR noturna produtiva** — o job diário passa a exigir a ficha dos sete
   campos em toda PR criada; sem ficha, a noite não conta como produtiva.
3. **Como habilidade reutilizável do TxAI** (`documentacao-ganha-ganha`) —
   para qualquer contribuição futura, dentro ou fora de PR, nascer com ficha.
4. **No Drive** (03-conteudos), pela instrução permanente de patrimônio.

## Regras da rotina

- Ficha nasce **com** a peça, não depois de cobrada. Cobrança de Marcos
  (“você ensinou também como você fez?”) foi o sintoma; a rotina é a cura.
- Quem revisa (ChatGPT/Codex/pessoa) aponta a linha rasa; autor corrige na
  mesma PR, sem apagar a crítica.
- Campo 2 vazio = suspeita de autoelogio. Campo 7 vazio = peça vendendo a
  si mesma. Os dois são motivo para não integrar ainda.
- Segredo, conhecimento com guardiões e história que não é nossa não entram
  em ficha nenhuma: saber o que não documentar também é a rotina.
- A ficha não autoriza nada: publicar, contatar, cobrar, coletar, merge e
  deploy continuam exigindo autorização humana específica.

Se uma contribuição não passa nos sete campos, ela pode até ser bonita, mas
ainda não é ganha-ganha: é só acúmulo. E acúmulo a gente não faz — nem de
PR, nem de patrimônio, nem de documentação.
