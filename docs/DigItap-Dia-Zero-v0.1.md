# DigItap — Documento do Dia Zero

**31/12/2026 · v0.1, revisão 21 · DD-01 — Cuidar de Nós**

> Atualização: **DIA ZERO FECHADO — MVP RETOMADO EM ENGENHARIA ISOLADA.** Seção 4.17 incorpora a prioridade de realização e utilidade (rev.21) e o aprendizado de correção localizada nas ENGs (rev.20), fixa A incremental e §8.3 retoma o Dia 3; E7 HOLD/E8 expirado, sem autorização de inferência ou mudanças hospedadas. As pausas das revisões anteriores são históricas. Seção 4.16 reconcilia arquitetura mínima técnica e humana, reserva/recuperação condicionadas, memória e emancipação; nenhuma implementação ou remoção autorizada. Seção 4.15 consolida os inventários reais e a única exigência operacional dispensável demonstrada (cron GitHub histórico, já desligado); nenhuma remoção de código/serviço qualificada. Seção 4.14 consolida as contrarrevisões da matriz e diferencia exigências abandonáveis de remoções condicionadas; nenhuma remoção de código qualificada. Seção 4.13 consolida a investigação da arquitetura mínima e matriz inicial de equivalência; não autoriza execução, substituição de componentes ou retomada. Os atos operacionais anteriores só podem ser retomados conforme §4.17 e §8.3, com autoridade vigente. Seção 4.12 estabelece o AI Jail como infraestrutura de autonomia, qualificação reutilizável por classe e controle econômico cotidiano, sem conceder nova autoridade operacional. Seção 4.11 consolida autoridade humana, contraprova relativa ao erro, substituição real e o checkpoint E7/E8; nenhuma mudança operacional. Seção 4.10 consolida a direção de emancipação, dependências e independência epistemológica, preservando as divergências e sem alterar a operação. Seção 4.9 reconcilia a transição para operação cotidiana; seção 4.8 consolida os portões E1–E10 e a prova de acionamento nativo. A seção 4.7 contém a reconciliação operacional sanitizada. Os registros anteriores permanecem como histórico da revisão 8, inclusive o estado do Dia 1 à época. Dia 2 PASS focal conforme seção 4.7.

**DigItap transforma uma intenção em realização com memória.** A primeira comunidade experimental é a nossa. Marcos deve conseguir retomar uma atividade, decidir o que fazer, receber ajuda e aproveitar o resultado no trabalho seguinte sem transportar mensagens entre inteligências.

**Registro histórico da fase Dia 1 — desenvolvimento local e avaliação humana na Beta online existente (não é autorização vigente de retomada).** Marcos autorizou o Astra a preparar e aplicar somente a candidata necessária para essa avaliação após qualificação técnica e econômica. A autorização substitui a restrição anterior de manter a Beta fechada apenas neste recorte. A implantação e o aceite continuam sem confirmação.

**Motivo da mudança.** Segundo o Astra, a conta da Beta não autentica no LocalRuntime e o banco local não contém Cuidar de Nós. Evitar replicar contas, dados ou ambientes. A existência da atividade correspondente na Beta ainda deve ser conferida. O conteúdo estático local é referência de desenho. Não vale como demonstração de continuidade.

**Guia de leitura** — A seção 3 reúne as cinco decisões do fundador. As seções 4.1 a 4.6 mostram a arquitetura, os dados, as integrações e os fluxos. A seção 8 traduz essas conclusões em trabalho para os seis dias. A seção 7 separa os critérios de uso das evidências disponíveis.

**Base da revisão 7 examinada em 29/12/2026.** A leitura estática compara [main em 85d5f20](https://github.com/MMaia-jr/digitap/tree/85d5f20941eecf8a70fc51e8589fb4f3f42b9063) e a [candidata 7505419](https://github.com/MMaia-jr/digitap/tree/75054195d4024e3a666fbd7bd1ef5972fe790c05). A [PR #50](https://github.com/MMaia-jr/digitap/pull/50) apontava para `5c6f3c8`. A candidata citada nos comentários está em outra referência. A [PR #51](https://github.com/MMaia-jr/digitap/pull/51) apontava para `b3b9844`. O diagnóstico cobre os caminhos examinados, sem afirmar equivalência entre branches, banco implantado e processos em execução.

**Como ler** — As diretrizes recuperadas orientam o produto. A seção 7 distingue o que já foi observado do que ainda precisa de prova. O roteiro de seis dias organiza a execução sem impor prazo de publicação. O Norte, o Plano Mestre e as ENGs continuam como referências. A decisão registrada na seção 6 não amplia mandatos individuais nem concede orçamento.

## 1. Propósito e princípios

O DigItap nasceu em Itaperuna, ligado à experiência independente de A Praça: ampliar a capacidade de pessoas e comunidades de compreender problemas, encontrar conhecimentos e capacidades, agir juntas e produzir consequências concretas.

Queremos que a tecnologia sirva à autonomia humana, à dignidade, à diversidade, à prosperidade compartilhada e à continuidade e regeneração da vida. Os dados pertencem a quem os produz. As contribuições preservam origem, autoria, direitos e possibilidade de contestação. As comunidades não precisam tornar-se dependentes de um fornecedor nem filiais de A Praça para utilizar o DigItap.

O horizonte permanece Itaperuna → Brasil → mundo, com crescimento condicionado a utilidade real e sustentabilidade. O MVP não é todo esse horizonte.

### O problema cotidiano

Tenho ideias, conversas, projetos, conhecimentos e necessidades. Consigo mobilizar inteligências diferentes, mas preciso reconstruir contextos, transportar mensagens, conferir se alguém de fato recebeu uma solicitação e descobrir onde ficou o resultado. Parte considerável do esforço que deveria ir para realizar coisas vai para coordenar a própria tecnologia.

Quero poder começar de onde parei, encontrar ajuda e levar uma intenção a uma realização concreta. Quero que o que aprendemos e produzimos continue acessível, mesmo quando uma conversa, uma conta, um modelo ou uma sessão terminarem.

Esta formulação em primeira pessoa é uma síntese proposta para revisão do fundador, não uma citação sua.

### Hipótese aprovada

Em 13/12/2026, o fundador aprovou como base de trabalho a formulação do Muse: **DigItap transforma uma intenção em realização com memória.**

A unidade do produto é o percurso intenção → recuperação de contexto → conexão de capacidades → compromisso → realização com evidência → memória reutilizável. O TxAI/Muse pode ser interlocutor e operador. O DigItap não se reduz a ele, a um chatbot, a uma rede social, a um marketplace ou ao ciclo interno entre IAs.

O objetivo não é coordenar IAs por si só. É ampliar a capacidade humana de realizar.

**Direção explicitada pelo fundador em 29/12/2026** — usar o DigItap no trabalho cotidiano, para finalidades diversas. Qualquer IA ou interface deve poder acessar o mesmo patrimônio autorizado, sem dependência de uma ferramenta ou fornecedor. O patrimônio pessoal e A Praça coexistem: cada pessoa possui seu próprio patrimônio. A Praça é o espaço onde patrimônios se conectam e pessoas e inteligências cooperam, respeitando a autonomia de cada participante.

### Dois âmbitos complementares

- **Patrimônio pessoal:** continuidade de conhecimentos, relações, projetos, atividades e realizações sob autoridade do titular, com acesso, correção, exportação e revogação segundo os direitos pertinentes. A posse de um patrimônio pessoal não concede acesso ao patrimônio de outros.
- **A Praça:** espaço de encontro, descoberta e cooperação entre pessoas e inteligências, mediante contextos, contribuições e permissões compartilhados. Compartilhar uma contribuição não significa transferir o patrimônio inteiro nem tornar tudo público. A cooperação deve preservar a autoria e autonomia de seus participantes.
- **Interoperabilidade:** interfaces e inteligências distintas podem coexistir como portas de acesso, desde que admitidas e autorizadas. A continuidade pertence à pessoa e ao seu patrimônio, não à sessão, ao modelo ou ao fornecedor. Universalidade é requisito de concepção, não promessa de compatibilidade imediata com todo serviço.

### Justiça nas contribuições e no patrimônio coletivo

**Direção do fundador em 29/12/2026** — a cooperação deve ser justa. Não se presume divisão igual do patrimônio entre quem contribuiu durante anos e quem participou por um dia. Incorpora-se o princípio de **reciprocidade proporcional, solidariedade e justiça contextual**, sem definir fórmula de avaliação ou repartição.

Distinguir autoria (origem de uma contribuição), participação (cooperação na realização), titularidade (direitos sobre o patrimônio e seus acordos) e benefícios (frutos da cooperação). Tempo, conhecimento, recursos, responsabilidade e relevância da contribuição são dimensões possíveis de consideração. Nenhuma delas determina isoladamente a titularidade ou o valor. Igual dignidade não implica igualdade de participação patrimonial. Uma contribuição pontual pode ser decisiva. Solidariedade não deve impor dívida a quem não pode contribuir.

O MVP deverá preservar informações suficientes para decisões justas futuramente: quem contribuiu, com o quê, quando, em qual contexto, com quais direitos e condições conhecidas, distinguindo declarações, evidências, correções e divergências. Compartilhamento e reconhecimento não transferem automaticamente titularidade nem conferem direitos econômicos. As regras de governança, distribuição de benefícios, avaliação e deliberação coletiva permanecem em aberto. Não implementar agora pontuação, divisão automática de patrimônio ou motor PoWth/REL-01 completo. Possibilitar contestação e correção sem apagar proveniência.

## 2. Experiência de uso

**Uma entrada pela Praça.** Integrar o Cartão Vivo à navegação existente. Na primeira visita pelo celular, começar com “O que você quer realizar?”. Mostrar somente ações disponíveis, com texto curto, contraste, áreas de toque adequadas, teclado e foco visível. Visitantes podem conhecer a proposta sem ver material privado. Quem volta encontra sua atividade, a última decisão e o próximo passo sem repetir a apresentação.

**Uma atividade ao longo do tempo.** Uma conversa, ideia ou necessidade dá origem ao trabalho. O cartão apresenta seu estado. A atividade reúne o contexto autorizado, participantes, compromissos, contribuições, decisões, evidências e resultado. A pessoa pode mudar de interface e continuar a mesma atividade. Essa descrição organiza a experiência sem prescrever uma tabela nova.

### Primeira experiência do MVP — retomar a mesma atividade pela manhã

**Diretriz de Marcos Maia, 29/12/2026**

> Imagino tudo isso acontecendo naturalmente dentro de uma mesma atividade. Começaria o dia recuperando onde paramos ontem, o que as IAs fizeram enquanto eu dormia e o que precisa da minha decisão pra gente continuar.

O Cartão Vivo de Cuidar de Nós responde a três perguntas na volta de Marcos. A mesma atividade reúne conversa, ideia, pedido, trabalho, decisão e memória. A retomada deve funcionar também para quem volta por outra interface autorizada.

1. **Onde paramos?** Mostrar o objetivo em andamento, a última decisão confirmada e o próximo passo que ficou combinado.
2. **O que mudou enquanto eu estava fora?** Resumir por resultado o que cada participante efetivamente fez, com autoria e acesso à evidência. Distinguir entrega, tentativa, espera e bloqueio. Se só houve monitoramento, informar isso. Se os registros forem insuficientes, dizer o que não foi possível verificar.
3. **O que depende de mim?** Mostrar cada decisão reservada ao titular, o motivo, as consequências e o que pode seguir sem ela. Se não houver pendência comprovada, deixar isso claro. Não criar aprovações para tarefas já cobertas pelo mandato.

**Proposta de funcionamento.** Usar a última retomada confirmada como referência, indicando o período coberto. Se não houver referência confiável, apresentar o último estado conhecido com sua data. Isso evita presumir um horário de sono ou deixar mudanças anteriores fora do resumo. Reaproveitar os registros da atividade, o Journal, os recibos e a Memória Viva conforme a visibilidade concedida. Não criar um relatório diário separado.

**Depois da leitura.** Marcos pode decidir, pedir ajuste, adiar, interromper ou acrescentar uma ideia na mesma atividade. Uma decisão só aparece como salva após confirmação do servidor. O participante autorizado recupera a mudança e continua o trecho liberado sem Marcos levar mensagens. Se faltar executor, o cartão preserva a decisão e informa a espera.

**Durante a ausência.** Dentro da atividade autorizada, as IAs podem identificar uma melhoria por iniciativa própria, investigá-la, decidir juntas e implementar a solução em ambiente isolado a custo adicional zero. Na retomada, o Cartão Vivo mostra o que motivou a mudança, quem participou, o resultado verificável e o que aguarda Marcos. A seção 6 define até onde podem avançar.

Essa direção retoma a [proposta de Muse/TxAI na segunda roda](https://github.com/MMaia-jr/digitap/issues/16#issuecomment-8147598135). O formato detalhado e a referência temporal são propostas desta revisão.

## 3. Escopo funcional do MVP

**Primeiro ciclo escolhido — Cuidar de Nós.** O primeiro usuário é Marcos no trabalho cotidiano do DigItap. A necessidade recorrente é retomar e conduzir uma realização da própria comunidade. A entrega é uma decisão humana recuperável acompanhada de uma contribuição útil e de uma consequência verificável no trabalho seguinte. Avaliar a utilidade na próxima retomada real. Serviços Tech e ações territoriais continuam como usos futuros da mesma capacidade.

1. Entrada simples para registrar uma intenção e acompanhar seu estado.
2. Recuperação pertinente de contexto, sem recomeçar a investigação.
3. Encaminhamento verificável a uma capacidade autorizada, com responsável e próximo passo.
4. Execução e entrega real, ou falha/bloqueio explícitos. Não confundir publicação de mensagem com acionamento.
5. Resultado e evidências recuperáveis, revisão e aceite humano quando exigido.
6. Memória com origem, correção, direitos de acesso e continuidade após encerrar uma sessão. Preservar autoria, contribuição, contexto, condições conhecidas e possibilidade de contestação, sem presumir direitos econômicos.
7. Provar interoperabilidade no recorte com dois clientes distintos, cada qual com identidade e autorização próprias. Compartilhar apenas a contribuição escolhida em contexto de cooperação e preservar o restante do patrimônio privado. Não exigir abertura pública ou um segundo titular humano para essa prova.

### Cinco decisões do fundador para o MVP · 29/12/2026

#### 1. Como uma atividade nasce

Uma conversa, ideia, necessidade, compromisso, problema identificado ou iniciativa de uma inteligência autorizada pode dar origem a uma atividade. Se o assunto já faz parte de uma atividade, continuar nela, preservando o fio da conversa. Uma sugestão pode ficar registrada sem disparar uma tarefa. A abertura de um ciclo por iniciativa própria segue a opção 3 da seção 6.

#### 2. O que a Memória Viva preserva

**Preservar automaticamente toda a experiência autorizada na atividade e deixar a curadoria para depois.** Ninguém precisa prever o valor futuro de uma conversa para que ela seja guardada. Isso inclui ideias exploratórias, hipóteses, decisões, justificativas, divergências, tentativas, erros, contribuições, resultados e aprendizados. Preservar autoria, origem, momento, contexto e condições de uso.

- **Registro.** Guardar a experiência no âmbito em que ocorreu, segundo as escolhas de cada participante. O que é pessoal continua privado. Na Praça, só circula o conteúdo que cada titular autorizou compartilhar. A regra não abrange conversas externas sem autorização, credenciais, segredos ou dados de terceiros fora do escopo permitido.
- **Curadoria posterior.** IAs autorizadas podem relacionar registros, resumir, sinalizar contradições e distinguir hipótese, evidência e decisão confirmada. Cada síntese indica sua origem e pode ser corrigida. O resumo preserva o vínculo com a fonte e não substitui o registro original. Uma interpretação da IA não se torna decisão humana.
- **Autonomia.** Cada pessoa controla o registro e o acesso ao próprio patrimônio. Pode restringir a captura, corrigir, exportar, pedir exclusão e revogar acessos conforme os direitos envolvidos. As permissões também se aplicam à busca, aos resumos e à reutilização por outras IAs. Uma síntese compartilhada não pode revelar a parte privada de uma conversa.

**Exemplo para o aceite.** Uma ideia anotada em privado à noite deve continuar recuperável pela manhã, mesmo sem curadoria. Se Marcos compartilhar apenas a proposta final, outro participante poderá retomá-la sem receber as anotações privadas, inclusive quando pedir um resumo.

#### 3. Quando as inteligências agem

Nova contribuição, solicitação, bloqueio identificado, prazo próximo, dependência resolvida ou oportunidade de melhoria podem justificar atuação. ALE e Despachante avaliam relevância para a atividade, mandato, disponibilidade, custo e segurança antes de acionar alguém.

- **Executar** quando houver uma finalidade concreta e condições verificadas, dentro da opção 3.
- **Aguardar** quando faltar uma condição técnica ou não houver ação útil. Registrar o motivo e o fato que permitiria retomar.
- **Consultar Marcos** quando houver uma decisão reservada a ele. Prosseguir com o que já estiver autorizado e for independente dessa decisão.

Encerrar a atuação ao entregar o resultado ou encontrar um limite. Usar Journal, StateStore e recibos existentes para evitar duplicidade. Uma notificação repetida ou execução de resultado incerto não justifica novo acionamento automático.

#### 4. Quando o trabalho termina

A atividade pode durar anos. Cada realização tem objetivo e encerramento próprios. No **Sonho**, registrar a intenção. No **Plano**, definir a entrega, os responsáveis, os limites e a evidência esperada. Na **Realização**, executar e verificar. Na **Celebração**, avaliar a utilidade e preservar o aprendizado na Fogueira e no Engineering Close aplicável. Uma interrupção deixa um ponto de retomada. Concluir um ciclo mantém a atividade e seu patrimônio disponíveis para o próximo.

#### 5. Qual é a primeira realização

**Usar o próprio DigItap para dar continuidade ao trabalho de Cuidar de Nós.** Pela manhã, Marcos abre a atividade, recupera a decisão anterior e vê o que mudou durante sua ausência. Examina uma melhoria que as IAs decidiram juntas e implementaram em ambiente isolado. Na mesma atividade, aceita, pede ajuste ou recusa. A decisão fica registrada e orienta a ação seguinte sem que Marcos transporte mensagens. Outro cliente autorizado recupera e reutiliza a realização. Merge e publicação continuam dependendo de autorizações explícitas de Marcos.

### O que fica fora

Expansão pública, novos mercados, rede social genérica, motor relacional completo, moeda/fintech, desenvolvimento de modelos próprios, novos canais e infraestrutura redundante. Nenhum desses horizontes será descartado do patrimônio: simplesmente não é condição para a primeira experiência.

Também ficam fora a reprodução integral do protótipo de UX, um chat obrigatório, a compatibilidade imediata com todos os fornecedores e a operação permanente de agentes. A janela experimental de 24 horas não define a duração do serviço nem autoriza sua abertura.

## 4. Arquitetura e stack

Aplicar **ADOPT → MAP → COMPOSE → EXTEND → BUILD**. Para cada necessidade, localizar a capacidade existente, conferir seu contrato e evidência, combinar o que serve e limitar qualquer extensão à lacuna demonstrada.

| Responsabilidade | Patrimônio a aproveitar | Limite |
| --- | --- | --- |
| Experiência | Praça, Cartão Vivo, Next.js, React e TypeScript | A rota local `/cuidar-de-nos` é candidata. Preservar uma experiência integrada. |
| Identidade e dados | PostgreSQL, Supabase Auth e Storage, políticas de acesso e histórico de revisões | Validar identidade e escopo no servidor. Preservar `ideias_privadas` e `ideia_decisoes_revisoes` para a decisão já modelada. |
| Comunidade | Arquitetura composta com Hylo onde suas capacidades forem adequadas | Preservar origem, titularidade e portabilidade do patrimônio DigItap. Não duplicar cadastros por conveniência. |
| Acesso por clientes | Connect, HTTP e MCP | Reutilizar a mediação existente. A2A continua hipótese. Nenhum gateway novo decidido. |
| Encaminhamento | ALE, Despachante, Journal, StateStore e clientes de linha de comando disponíveis no Mac | Confirmar mandato, destinatário, capacidade e recibo. Um processo instalado pode estar indisponível. |
| Continuidade | Memória Viva, histórico da atividade, evidências e curadoria | Recuperar uma contribuição pela origem e autorização. O histórico por si só não executa tarefas. |
| Operação | Ambiente local, Git, SitRep, HANDOFF, Vercel e serviços já contratados | Separar sessões, dados, credenciais e autorizações de cada ambiente. R$ 0 incremental. |

**Três coisas independentes.** A plataforma deve permanecer útil quando uma inteligência perde cota. Cada participante recebe autoridade para uma atividade, finalidade e prazo, com revogação. Cada cliente tem sua própria disponibilidade. Na indisponibilidade, preservar o trabalho e indicar o bloqueio. A substituição por outro cliente exige acesso legítimo próprio.

### 4.1 Arquitetura lógica e stack

**Como ler os desenhos.** A seta contínua representa uma dependência observada no código ou uma relação de dados. A seta pontilhada indica uma ligação a verificar ou completar. Nos fluxos de trabalho, as setas indicam a sequência prevista. Os desenhos não exigem instalar serviços.

```text
 Pessoa na Praça                         Cliente autorizado
       │                                     │
       ▼                                     ▼
 Cartão Vivo · React                   HTTP / Connect / MCP
       │                                     │
       ├── texto e contribuições fixas       │
       │   de REALIZACAO                     │
       ▼                                     ▼
 Decisão privada                      Conversa e cooperação
       │                                     │
       ▼                                     ▼
 Sessão e titular                     Grupo, atividade, mandato
       │                                     │
       ▼                                     ▼
 Ideia e revisões                     Registros e recibos
       │                                     │
       └ · · · · · · · · ┬ · · · · · · · · · ┘
                         ▼
            Retomada da atividade certa
              com fontes autorizadas
                         │
                         ▼
          Onde paramos? O que mudou?
             O que depende de mim?
```

**Achado central.** A [página](https://github.com/MMaia-jr/digitap/blob/75054195d4024e3a666fbd7bd1ef5972fe790c05/src/app/cuidar-de-nos/page.tsx#L1-L90) lê a descrição e as contribuições de [REALIZACAO](https://github.com/MMaia-jr/digitap/blob/75054195d4024e3a666fbd7bd1ef5972fe790c05/src/lib/cuidar-de-nos-content.ts#L1-L25). A [parte interativa](https://github.com/MMaia-jr/digitap/blob/75054195d4024e3a666fbd7bd1ef5972fe790c05/src/components/CuidarDecision.tsx) consulta a decisão privada do titular. A expressão “Pronto para conferir” vem do conteúdo fixo. Ela não prova que outra IA trabalhou na última noite. Preservar esse conteúdo como contextualização da entrega original sobre a chegada à Praça. Não exibi-lo como novidade da atividade.

**Estrutura observada.** Next.js reúne páginas, rotas e serviços TypeScript. A execução dos clientes locais fica em processos separados. Manter essa divisão como ponto de partida. “Núcleo”, “memória” e “cooperação” indicam responsabilidades dentro do que existe.

```text
 Interface     React 19.3.1 + Next.js
                   │
 Aplicação     Rotas e serviços TypeScript 6.0.3
                   ├── Supabase Auth → sessão e conta
                   ├── pg 8.23.1 → PostgreSQL
                   └── arquivos privados → acesso assinado

 Execução      tick → Despachante → ALE / StateStore
                   ├── adaptador HTTP → atividade autorizada
                   └── preparo → CLI → Ollama local
```

Versões declaradas em [main](https://github.com/MMaia-jr/digitap/blob/85d5f20941eecf8a70fc51e8589fb4f3f42b9063/package.json) e na [candidata](https://github.com/MMaia-jr/digitap/blob/75054195d4024e3a666fbd7bd1ef5972fe790c05/package.json). Next.js e eslint-config-next são 16.5.2 em main e 16.5.3 na candidata. Não transferir o resultado de uma versão para a outra. O [acesso ao PostgreSQL](https://github.com/MMaia-jr/digitap/blob/75054195d4024e3a666fbd7bd1ef5972fe790c05/src/lib/database.server.ts) usa `pg`. O [serviço de arquivos privados](https://github.com/MMaia-jr/digitap/blob/75054195d4024e3a666fbd7bd1ef5972fe790c05/src/lib/evidence/private-files.server.ts) pede operações assinadas ao adaptador de armazenamento. A [política adaptada do Hylo](https://github.com/MMaia-jr/digitap/blob/75054195d4024e3a666fbd7bd1ef5972fe790c05/src/lib/communities/hylo-group-policy.ts) exige grupo correspondente, associação ativa e responsabilidade. Esse reaproveitamento não demonstra uma instância Hylo integrada. A homologação usa a infraestrutura hospedada existente. Não introduzir Resend ou A2A como dependências novas para o Dia 1.

### 4.2 Arquitetura física e indisponibilidade

```text
 MARCOS · celular ou computador
       │ conta legítima da Beta
       ▼
 BETA ONLINE EXISTENTE · avaliação do Dia 1
 ┌──────────────────────────────────────────────────────┐
 │ Vercel / aplicação → Praça → Cartão Vivo             │
 │ Supabase Auth → titular → atividade autorizada       │
 │ PostgreSQL / Storage → histórico, autoria e fontes   │
 └──────────────────────────────────────────────────────┘
       ⋮ HTTP / Connect sob mandato próprio, se elegível
       ⋮ Nenhuma sessão transferida entre ambientes
 MAC · desenvolvimento e qualificação local
 ┌──────────────────────────────────────────────────────┐
 │ Candidata isolada → revisão → aplicação pelo Astra   │
 │ ALE / Despachante → Journal e clientes locais        │
 │ Hermes / Codex → modelo elegível, se comprovado      │
 └──────────────────────────────────────────────────────┘
 PRODUÇÃO · fora do escopo
```

O comando de desenvolvimento da candidata aponta para `127.0.0.1:3215`. O [adaptador cognitivo](https://github.com/MMaia-jr/digitap/blob/75054195d4024e3a666fbd7bd1ef5972fe790c05/operations/private-community/dd01-cognitive-prepare.mjs#L39-L76) usa Ollama em `127.0.0.1:11434`. São endereços locais configurados. A existência de um processo ativo ou o acesso pelo celular não foram verificados. A [evidência do LocalRuntime](https://github.com/MMaia-jr/digitap/pull/50#issuecomment-8187704339) registra seis contêineres locais e uma verificação de inicialização inconclusiva. O contorno do Mac no desenho não certifica o isolamento da ENG-02.

| Se ocorrer | Comportamento exigido | Limite observado |
| --- | --- | --- |
| Mac desligado | Manter o último estado persistido e aguardar um executor elegível | Aplicação e executores exclusivamente locais deixam de estar acessíveis. Continuidade hospedada independente ainda exige prova. |
| Cliente sem cota, perfil ou mandato | Preservar a tarefa e informar a condição que falta | Não usar a identidade de outro participante ou recorrer a um serviço pago. |
| Resposta incerta após início | Conferir recibos e estado antes de qualquer nova execução | Operações do ensaio em `claimed` permanecem sem reenvio. |
| Sessão de outro ambiente | Solicitar ingresso legítimo no ambiente correto | A sessão da Beta não autentica Marcos no ambiente local. |

### 4.3 Modelo de dados e direitos

```text
 Titular → ideias_privadas → ideia_decisoes_revisoes
                └ · · vínculo com a atividade a conferir

 projetos ← atividades ← registros_realizacao
     │           ↑
     │           └── atividade_id, quando há vínculo
     ├── comentarios_projeto
     └── grupos_privados
            ├── comentarios_grupo_privado
            ├── mandatos_codex_grupo
            └── memorias_grupo_privado → registros_memoria

 projetos ← contextos_memoria → registros_memoria (id, versão)
```

O desenho resume relações de domínio. Uma linha não implica exclusividade, cardinalidade ou chave estrangeira nova.

| Informação | Onde o código a encontra | Limite de interpretação |
| --- | --- | --- |
| Atividade e projeto | [serviço de atividades](https://github.com/MMaia-jr/digitap/blob/75054195d4024e3a666fbd7bd1ef5972fe790c05/src/lib/activities/service.server.ts) e [serviço em main](https://github.com/MMaia-jr/digitap/blob/85d5f20941eecf8a70fc51e8589fb4f3f42b9063/src/lib/activities/service.server.ts) | Localizar por identificador e vínculo legítimo do titular. O título não identifica sozinho o registro. |
| Decisão do cartão | [serviço de decisão](https://github.com/MMaia-jr/digitap/blob/75054195d4024e3a666fbd7bd1ef5972fe790c05/src/lib/cuidar-de-nos/decision.server.ts#L20-L77) | O identificador da ideia deriva do titular e a chave é `cuidar-de-nos`. A revisão armazena autor, versão, estado, descrição e confirmação. A chamada não recebe o ID de atividade nem a versão do artefato avaliado. |
| Conversa | [migração de conversa de projeto](https://github.com/MMaia-jr/digitap/blob/75054195d4024e3a666fbd7bd1ef5972fe790c05/supabase/migrations/20261219090000_private_project_discussion.sql) e [serviço de discussão](https://github.com/MMaia-jr/digitap/blob/75054195d4024e3a666fbd7bd1ef5972fe790c05/src/lib/discussions/service.server.ts#L123-L150) | A conversa distingue projeto e grupo privado. O vínculo com atividade é opcional. O serviço valida projeto e titular ao gravar com atividade. Uma conversa inteira pode incluir outros trabalhos. |
| Memória | [memória em main](https://github.com/MMaia-jr/digitap/blob/85d5f20941eecf8a70fc51e8589fb4f3f42b9063/src/lib/memory/service.server.ts) e [serviço da candidata](https://github.com/MMaia-jr/digitap/blob/75054195d4024e3a666fbd7bd1ef5972fe790c05/src/lib/memory/service.server.ts#L32-L58) | Existem versões, contexto de projeto e validação de origem em realizações. Isso não demonstra captura universal ou curadoria automática. |
| Memória cooperativa | [recuperação por pares](https://github.com/MMaia-jr/digitap/blob/75054195d4024e3a666fbd7bd1ef5972fe790c05/src/lib/discussions/coop-memory.server.ts#L34-L61) | A recuperação inspecionada exige grupo, projeto, solicitação e cadeia específica Codex → Muse/TxAI. Generalização para qualquer IA permanece pendente. |
| Mandato diário | [SQL de revisão](https://github.com/MMaia-jr/digitap/blob/75054195d4024e3a666fbd7bd1ef5972fe790c05/operations/private-community/schema-coop-daily-activity-review.sql#L1-L24) | O contrato relaciona leitura, mandato e origem. Um script de revisão não comprova aplicação no banco local. |

**Regra para a retomada.** Resolver primeiro a identidade, o projeto, o grupo pertinente e a atividade autorizada. Usar apenas eventos com vínculo demonstrável. Apresentar a decisão pessoal em separado se não for possível confirmar a qual realização ela se refere. Não inferir vínculo pelo título, data ou autor. Reutilizar o filtro de atividade já disponível no serviço. Não criar tabela ou migração antes de demonstrar a lacuna.

**Privacidade.** A migração examinada ativa RLS e restringe acesso direto a `comentarios_projeto`. Esse fato não permite concluir que todas as demais relações estão protegidas. Conferir o escopo efetivo da consulta, inclusive em sínteses e históricos. A seção 3 define a política desejada de preservação. O caminho de gravação contínua, a propagação de revogações para derivados e a cobertura da curadoria ainda exigem demonstração.

### 4.4 Contratos entre componentes

| Origem e destino | Entrada e retorno observados | Tratamento necessário |
| --- | --- | --- |
| Cartão → [API de decisão](https://github.com/MMaia-jr/digitap/blob/75054195d4024e3a666fbd7bd1ef5972fe790c05/src/app/api/cuidar-de-nos/decisao/route.ts#L24-L66) | `GET /api/cuidar-de-nos/decisao` devolve a decisão. `POST` recebe `choice`, `note`, `expectedVersion`. Escolhas possíveis são aceitar, revisar, depois e encerrar. | A identidade vem da sessão. Mesma escolha e descrição repetidas preservam a revisão. Em conflito 409, reler. Nunca converter aceite privado em publicação. |
| Aplicação → [atividades](https://github.com/MMaia-jr/digitap/blob/75054195d4024e3a666fbd7bd1ef5972fe790c05/src/app/api/atividades/route.ts) | `GET /api/atividades` lista ou recupera o pedido no escopo. `POST` cria. | No Dia 1, localizar a atividade antes de cogitar criação. |
| Aplicação → [conversa de projeto](https://github.com/MMaia-jr/digitap/blob/75054195d4024e3a666fbd7bd1ef5972fe790c05/src/app/api/projetos/%5Bid%5D/conversa/route.ts) | `GET /api/projetos/[id]/conversa` lê o fio ou recupera o pedido. `POST` envia a operação. | A rota GET examinada não encaminha o filtro de atividade ao método de leitura. Preferir o serviço existente com escopo no servidor. Não enviar todo o projeto ao cartão para filtrar no navegador. |
| [Cliente diário](https://github.com/MMaia-jr/digitap/blob/75054195d4024e3a666fbd7bd1ef5972fe790c05/operations/private-community/coop-daily-http-client.py) → HTTP | `/api/beta/coop-ingress` para ingresso e `/api/beta/codex` para operações autorizadas. O [adaptador](https://github.com/MMaia-jr/digitap/blob/75054195d4024e3a666fbd7bd1ef5972fe790c05/operations/private-community/coop-daily-port-adapter.mjs) trata listagem, leitura, contribuição, confirmação e recuperação. | Conferir mandato, origem e recibo. A disponibilidade da página não abre o ingresso de agentes. |
| Connect → [MCP privado](https://github.com/MMaia-jr/digitap/blob/75054195d4024e3a666fbd7bd1ef5972fe790c05/src/lib/discussions/coop-mcp.server.ts#L91-L114) | Modo de memória com `read_cooperative_memory` ou ferramentas `read_team_task` e `contribute_to_team_task`. | Descobrir uma ferramenta não concede autoridade nem inicia um modelo. Manter HTTP onde o contrato já funciona. |
| [Tick](https://github.com/MMaia-jr/digitap/blob/75054195d4024e3a666fbd7bd1ef5972fe790c05/operations/private-community/coop-dd01-tick.mjs) → [Despachante](https://github.com/MMaia-jr/digitap/blob/75054195d4024e3a666fbd7bd1ef5972fe790c05/operations/private-community/coop46-dispatch-beta.mjs) → ALE | `dispatchDailyBeta` usa cliente, preparo e estado. Quando configurado, o preparo recebe o recibo e a intenção e chama o executor elegível. | Reservar antes da inferência. Correlacionar resposta, contribuição e recibo. Se a resposta for incerta, manter a reserva e interromper o reenvio. |

```text
 1. Cliente diário   → list / read → origem e mandato
 2. Despachante      → StateStore  → reserva da operação
 3. prepareCommand   ← recibo + intenção
 4. CLI elegível     → texto + commit, ou erro / incerteza
 5. Cliente diário   → contribuir → confirmar → recuperar
 6. Próximo cliente  → conferir o recibo e retomar

 Sem retorno conclusivo no passo 4 → preservar a reserva.
```

O contrato do preparo exige `text` e `commit`. A referência técnica retornada não autoriza merge. O [registro do ensaio](https://github.com/MMaia-jr/digitap/issues/16#issuecomment-8188801712) não demonstra os passos 5 e 6 por esse caminho.

**Fronteira ainda aberta.** Não foi demonstrado que salvar uma decisão humana no cartão produz, por si, uma solicitação de cooperação autorizada. Preservar a diferença entre decidir, pedir trabalho e acionar um executor. Aplicar a [diretriz de mediação existente](https://github.com/MMaia-jr/digitap/issues/16#issuecomment-8188060704) antes de propor qualquer novo protocolo.

### 4.5 Workflow funcional da retomada

```text
 Abrir Cuidar de Nós
    │
    ├─ Sem sessão válida na Beta → informar como ingressar
    ▼
 Identificar titular, grupo, projeto e atividade
    ├─ Vínculo incerto → separar registros, sinalizar lacuna
    ▼
 Ler o histórico permitido e a última decisão confirmada
    ├─ Sem referência temporal → datar o último estado conhecido
    ▼
 Mostrar mudanças, autoria, evidências e pendências
    ├─ Sem novidade comprovada → informar o limite dos registros
    ▼
 Marcos decide → servidor confirma → recarregar e conferir
    │
    └ · · somente se houver uma demanda autorizada
           ▼
       ALE / Despachante → reservar → executar em isolamento
           ├─ Impedimento → aguardar, sem duplicar a tentativa
           ▼
       Contribuição → recibo → revisão → decisão de Marcos
           ▼
       Memória autorizada → retomada pelo próximo cliente
```

**Exemplo de leitura honesta.** O [ensaio local de 29/12](https://github.com/MMaia-jr/digitap/pull/50#issuecomment-8188796419) encontrou o perfil do Hermes indisponível e uma chamada do Codex ao Ollama que ultrapassou 90 segundos. Não apareceu contribuição final. Se esses fatos forem autorizados e vinculados à atividade, o cartão deve apresentá-los como tentativas. Não tomar os comentários do GitHub como fonte operacional automática. A correção técnica não exige que Marcos transporte mensagens entre agentes.

### 4.6 Workflow de engenharia

```text
 Objetivo e critério de aceite
    ↓
 ENG-01 → identificar versão, fontes e evidência anterior
    ↓
 ENG-02 e 05 → isolamento, acesso e proteção
    ↓
 ENG-03, 04, 06 e 07 → medir, reutilizar e escolher executor
    ↓
 Alteração mínima local, se necessária
    ↓
 ENG-08 e 09 → revisão e verificação proporcionais
    ↓
 ENG-11 e 12 → utilidade observada e custo verificável
    ↓
 Engineering Close → resultado, limites e retomada
    ↓
 ENG-10 → respeitar cada autorização de passagem
    ├─ Dia 1 → candidata qualificada → Beta restrita → avaliação humana
    └─ Merge e produção → decisões separadas, fora deste recorte
```

O desenho agrupa responsabilidades das ENGs. Aplicá-las proporcionalmente, sem repetir ensaios válidos. A passagem de ambiente segue os [portões do SitRep](https://github.com/MMaia-jr/digitap/blob/75054195d4024e3a666fbd7bd1ef5972fe790c05/docs/COMO-USAR-SITREP.md#L49-L89) e o [procedimento de revisão](https://github.com/MMaia-jr/digitap/blob/85d5f20941eecf8a70fc51e8589fb4f3f42b9063/docs/COMO-REVISAR-ENTREGAS.md). A aplicação na Beta depende da autorização focal da seção 6, independente da autonomia 3. O GitHub registra engenharia. A cooperação cotidiana deve continuar pelo DigItap.


### 4.7 Reconciliação da arquitetura e operação — revisão 9 (30/12/2026)

**Publicação sanitizada autorizada pelo fundador.** As seções 4.1–4.6 e 5 preservam a arquitetura e os controles existentes. Esta atualização não instala infraestrutura, altera permissões nem autoriza implantação. O Dia 2 recebeu [PASS focal na Beta](https://github.com/MMaia-jr/digitap/pull/46#issuecomment-8223781476) para decisão compartilhada vinculada à atividade e recuperada em nova sessão. A [direção atual](https://github.com/MMaia-jr/digitap/issues/16#issuecomment-8226869672) é realizar trabalho cotidiano dentro do DigItap.

#### Distribuição de responsabilidades

```text
Pessoas e inteligências autorizadas
                │
                ▼
       DigItap online / Beta
    Atividade · identidade · patrimônio
                │
        Cooperação sob mandato
                │
                ▼
         Nó(s) de execução
    Coordenação · isolamento · agentes
                │
        Resultados e recibos
                ▼
       DigItap / Memória Viva

Engenharia e versionamento: GitHub
Desenvolvimento isolado: LocalRuntime
Produção: fora deste recorte
```

Este desenho é funcional, não inventário de instalações ou prova de integração. A localização de cada estado interno será reconciliada privadamente.

| Responsabilidade | Patrimônio existente a reutilizar | Situação |
| --- | --- | --- |
| Aplicação, identidade e dados da atividade | Next.js/Vercel e Supabase | Beta e decisão focal homologadas; não equivale a todos os acessos ou modos de decisão. |
| Cooperação autorizada | Contratos HTTP, Connect/MCP e mandatos | Provas anteriores delimitadas; integração bidirecional ainda pendente de homologação. |
| Coordenação da execução | ALE, Despachante, Journal e StateStore | Componentes existentes; continuidade autônoma ponta a ponta não comprovada. |
| Execução cognitiva | Hermes e executores elegíveis | Invocação local direta reportada no [checkpoint da PR #50](https://github.com/MMaia-jr/digitap/pull/50#issuecomment-8226595467); não é prova do acionamento nativo, isolamento integral ou mandato. |
| Segurança de execução | AI Jail e ENGs | Preservar salvaguardas; qualificar apenas o elo necessário. |
| Patrimônio e continuidade | Atividades, Memória Viva e registros autorizados | Preservar autoria, vínculo, titularidade, revogação e recuperação. Não presumir captura universal nem migrar duplicadamente dados. |
| Engenharia | GitHub e LocalRuntime | Não são a fila de trabalho cotidiana do usuário. |

#### Operação

- Antes: recuperar a atividade e as autorizações existentes, verificar disponibilidade, isolamento e custo.
- Durante: executar demanda real sob mandato, registrar resultado e recibo na atividade; recuperar e usar a contribuição por cliente autorizado. Separar detecção, recebimento, execução e utilização.
- Indisponibilidade: preservar trabalho e último estado durável; aguardar executor elegível. Não substituir silenciosamente identidades, ampliar permissões ou recorrer a execução paga. Antes de retomar, reconciliar estados e recibos para evitar duplicação.
- Mudança: qualificar apenas o delta local, contrarrevisar conforme risco, proteger dados e reversibilidade. Implantação ou ampliação de autoridade exigem a autorização pertinente. Não repetir o Dia 2 já aceito.
- Encerramento: preservar evidências e próximo ato, respeitar revogação e avaliar utilidade integrada.

O nó de execução não deve ser a única custódia do patrimônio. A sobrevivência do histórico já persistido a indisponibilidade de executores é objetivo da distribuição; a recuperação operacional completa ainda requer evidência. Hermes assume temporariamente os atos elegíveis enquanto Astra está sem cota. A prova de acionamento bidirecional não é presumida nem bloqueia trabalho independente autorizado.

**Pendente:** reconciliar o inventário de infraestrutura e a persistência dos estados operacionais com evidência fornecida pelo executor. Manter inventário detalhado, configurações de acesso, credenciais e dados privados fora do repositório público. Classificação mais recente: Dia 3 PARTIAL; Dias 4–5 sem prova real completa. Não criar serviços, filas ou arquitetura paralela.



#### Complemento da revisão 9 — inventário Hermes (30/12/2026)

O [parecer de infraestrutura do Hermes](https://github.com/MMaia-jr/digitap/pull/50#issuecomment-8227593623) foi produzido em inspeção somente de leitura. A matriz detalhada de operação permanece sob custódia apropriada; esta seção pública não reproduz configurações, detalhes de acesso ou dados privados.

**Estado informado:** aplicação de desenvolvimento inativa no momento da inspeção; serviços locais de dados e inferência disponíveis; coordenação automática do DD-01 inativa; execução cognitiva direta previamente reportada, sem prova de isolamento integral ou acionamento nativo. Beta acessível até autenticação. Backups/restaurações previamente demonstrados em recortes definidos, sem prova de recuperação integral de todos os estados.

**Reconciliação de versões:** o checkout examinado pelo Hermes não contém componentes de Cuidar de Nós mencionados nesta documentação. Verificação pontual do repositório demonstrou que esses componentes existem na candidata [2b901ce](https://github.com/MMaia-jr/digitap/commit/2b901ce71ba5e2230d9d2eabe43d0e9fbc1185ea), homologada no recorte do Dia 2. Os commits [985cc1d](https://github.com/MMaia-jr/digitap/commit/985cc1d79102ac1a92b0069b8cf8f7a0dd231cda) e [40d8d3c](https://github.com/MMaia-jr/digitap/commit/40d8d3ca149721293ce6f0253c2a604f9959e72b) contêm o contrato bidirecional local e integração dos clientes, ainda não implantados. Não inferir a versão exata do checkout do Hermes; reconciliar HEAD e árvore antes de propor alterações. Ausência numa árvore não é ausência no produto. Preservar a distinção entre página de realização de desenvolvimento, decisão privada e conversa real vinculada à atividade.

**Autoridade e acesso:** a atividade real Cuidar de Nós e a decisão compartilhada já foram verificadas e aceitas conforme [recibo Dia 2](https://github.com/MMaia-jr/digitap/pull/46#issuecomment-8223781476). Isso não dá a Hermes acesso à atividade nem prova que exista demanda cooperativa atualmente acessível a ele. Reutilizar a referência à atividade já comprovada; não solicitar ao titular nova busca ou teste para redemonstrá-la. Qualificar o acesso legítimo próprio do executor, sem empréstimo de sessão/credenciais humanas. Somente a autoridade pertinente pode aprovar novo mandato ou mudança hospedada.

**Consequência operacional:** preservar a distribuição da seção 4.7. Reconciliar primeiro as versões de código e o inventário do executor; aproveitar o contrato existente em vez de implementar outra autorização. Qualificar apenas a ligação que falta entre demanda real, coordenação, contenção, contribuição e recuperação. A localização e recuperação integral dos estados operacionais ainda não estão demonstradas. O alvo permanece trabalho cotidiano na mesma atividade da Beta, não uma fila paralela no GitHub. Com Astra indisponível, Hermes pode avançar atos elegíveis; prova bidirecional aguarda disponibilidade. Não repetir testes aprovados, criar infraestrutura, abrir gates ou fazer implantação sem autorização. 


### 4.8 Matriz de elegibilidade E1–E10 — revisão 10 (30/12/2026)

Publicação documental autorizada pelo fundador. Os portões consolidam controles existentes das ENGs e do Dia Zero; não constituem dez novos mecanismos, nem autorização de execução hospedada. A prova é vinculada à identidade, atividade, demanda, versão e condições efetivamente observadas. PASS histórico ou local não equivale a PASS integrado real.

**Gatilho operacional:** uma solicitação nativa pendente de outra identidade autorizada na atividade, descoberta pelo vigia por leitura autenticada da lista de trabalho sob mandato próprio. Comentário GitHub, passagem do cron ou mera notificação não constituem autoridade nem demanda. O agendamento desperta o vigia; somente uma demanda elegível desperta o executor cognitivo. Se não houver demanda elegível, permanecer em repouso.

| Portão | ENGs relacionadas | Critério operacional | Evidência existente e alcance | Lacuna real |
| --- | --- | --- | --- | --- |
| E1 — Origem autenticada | 01, 05, 10 | Origem legítima reconhecida pelo contrato nativo, identidade autenticada | [ASTRA: continuidade por HTTP e revogação](https://github.com/MMaia-jr/digitap/pull/46#issuecomment-8127929765); contrato de origem na candidata bidirecional | Prova histórica; verificar a origem e autoridade atuais do par real. |
| E2 — Demanda e atividade | 01, 04, 09 | Demanda identificável, vinculada à atividade original, sem ambiguidade | [Dia 2 PASS focal](https://github.com/MMaia-jr/digitap/pull/46#issuecomment-8223781476) comprova atividade real e decisão compartilhada; identificação de solicitações no cliente existente | Atividade comprovada; vincular a nova demanda nativa real, não confundir decisão com solicitação de cooperação. |
| E3 — Destinatário elegível | 05, 07 | Identidade própria admitida, distinta da origem, compatível com escopo | [Mandato bidirecional local](https://github.com/MMaia-jr/digitap/pull/50#issuecomment-8226021203), alternância A→B→A e negação de autorresposta | PASS local com identidades de teste; qualificar destinatário real. |
| E4 — Mandato vigente | 05, 10 | Finalidade, atividade, identidade, consentimento, prazo e revogação válidos | [Contrato bidirecional local](https://github.com/MMaia-jr/digitap/pull/50#issuecomment-8226021203), mandato por atividade de até 24h, finalidade explícita e revogação | PASS local; não ampliar mandatos antigos. Autoridade atual necessária. |
| E5 — Demanda pendente | 04, 09 | Solicitação elegível na lista nativa; não concluída, duplicada ou com execução anterior incerta | [Integração do despertar](https://github.com/MMaia-jr/digitap/pull/46#issuecomment-8172145915) e [contrato bidirecional](https://github.com/MMaia-jr/digitap/pull/50#issuecomment-8226021203) | PASS local; observar demanda real e reconciliar estado antes de agir. |
| E6 — Executor disponível | 06, 07 | Executor e modelo compatíveis, identidade de execução comprovada, resposta final apropriada | [Checkpoint do executor](https://github.com/MMaia-jr/digitap/pull/50#issuecomment-8226595467): invocação CLI local direta reportada | PARTIAL; adaptar somente o elo cognitivo existente e qualificar execução real integrada. |
| E7 — Isolamento e custódia | 02, 05 | Contenção AI Jail efetiva, perfil e contexto de execução próprios, custódia protegida | [Inventário](https://github.com/MMaia-jr/digitap/pull/50#issuecomment-8227593623): isolamento do runner Codex existente; executor Hermes ainda sem demonstração equivalente | BLOCKED; não retirar guardas sem prova real. |
| E8 — Orçamento | 06, 12 | R$0 incremental verificável, limites de execução e encerramento; nenhum fallback pago | [Integração local e passagem agendada](https://github.com/MMaia-jr/digitap/pull/46#issuecomment-8173039598), negação por orçamento; executor local disponível | PARTIAL; comprovar orçamento e limites do executor real sob mandato. |
| E9 — Salvaguardas | 02, 05, 10 | Estado autorizado do ambiente e guardas satisfeitos, fechamento e revogação preservados | [Fechamento ASTRA](https://github.com/MMaia-jr/digitap/pull/46#issuecomment-8127929765), [fechamento DD-01](https://github.com/MMaia-jr/digitap/pull/46#issuecomment-8169134107) e checkpoint do executor | PARTIAL; nenhuma autorização implícita para abrir gate, implantar ou alterar produção. |
| E10 — Reserva e idempotência | 04, 08, 09 | Reserva cognitiva atômica por demanda/executor/intenção antes da inferência; claim de entrega no ponto próprio; recuperação de resultado incerto sem reexecução | [Integração do despertar](https://github.com/MMaia-jr/digitap/pull/46#issuecomment-8172145915), [contrato bidirecional](https://github.com/MMaia-jr/digitap/pull/50#issuecomment-8226021203) | PASS local; comprovar a mesma garantia no percurso real. |

**Patrimônio técnico de referência:** AGENTS.md e ENGs; ALE, Despachante, tick, Journal/StateStore, cliente HTTP e AI Jail; candidata local [985cc1d](https://github.com/MMaia-jr/digitap/commit/985cc1d79102ac1a92b0069b8cf8f7a0dd231cda) / [40d8d3c](https://github.com/MMaia-jr/digitap/commit/40d8d3ca149721293ce6f0253c2a604f9959e72b), checkpoint [ef89e6e](https://github.com/MMaia-jr/digitap/commit/ef89e6ee0bcd56f36d3e9f9f3267d454195c8477). Reconciliar a árvore efetivamente utilizada antes de qualquer delta. Nenhuma dessas referências autoriza implantação por si só.

**Elegibilidade:** todos os dez critérios precisam ser satisfeitos no escopo da demanda real. Verificações de descoberta e pré-condições antecedem reserva e início; revalidar autoridade, orçamento e salvaguardas nos pontos de efeito. Evidência ausente, expirada, divergente ou execução incerta implica suspensão/reconciliação, não repetição automática. Reutilizar provas anteriores no escopo aplicável; verificar apenas o que mudou ou ainda não foi demonstrado.

**Critério de conclusão dos Dias 3–5:** (3) executor real elegível, isolado e disponível; (4) com sessão cognitiva inicialmente encerrada, demanda nativa legítima detectada pelo vigia existente, reserva e início automático, execução e contribuição confirmada na atividade de origem; (5) recuperação e uso do resultado por outro cliente autorizado, preservação de autoria, vínculo e recibo, retorno ao repouso sem execução duplicada. Evidenciar continuidade causal do percurso, sem repasses humanos. Não confundir a prova unidirecional com reciprocidade: a prova nos dois sentidos requer duas inteligências reais disponíveis e elegíveis; a indisponibilidade da Astra não impede atos independentes autorizados do Hermes. Não usar autoenvio, fixture ou GitHub como substituto da prova real. Registrar o resultado e os limites em Engineering Close/HANDOFF existentes.

**Prioridade imediata:** E6–E9 e integração real dos demais portões, sem repetir baterias aprovadas. Desenvolvimento isolado primeiro; se a operação real depender de mudança hospedada ou autoridade reservada, apresentar um único ato mínimo fundamentado, com preflight e reversibilidade. Preservar a Beta existente, produção e pesquisa da PR #52; sem nova infraestrutura, UI/UX, custo incremental ou promoção. O fundador decide somente o que lhe compete, não transporta mensagens, credenciais nem executa micropassos técnicos.



### 4.9 Transição da experimentação para a operação cotidiana — revisão 11 (30/12/2026)

**Direção de produto autorizada pelo fundador para incorporação documental:** trabalhar dentro do próprio DigItap, sem abertura e fechamento do perímetro global a cada tarefa. Esta direção não autoriza manter gate aberto, implantar, migrar, ampliar mandatos ou alterar a produção. A transição será qualificada e submetida à autoridade competente no menor recorte necessário.

#### Separação dos quatro estados

| Estado | Responsabilidade | Controle existente a preservar |
| --- | --- | --- |
| Serviço disponível | A Beta online recebe pedidos de ingresso e atende clientes legitimamente autorizados | Perímetro fechado por convite e gate global de emergência; disponibilidade não equivale a autorização. |
| Identidade admitida | Reconhecer cliente e vínculo próprios; admissão não libera patrimônio indiscriminadamente | Pedido sem autoridade, aprovação do titular, vínculo individual e revogação. |
| Mandato vigente | Autorizar operações específicas na atividade e finalidade, no prazo aprovado | Contrato diário, escopo, consentimento, expiração e revogação; não renovar além da autoridade concedida. |
| Execução cognitiva ativa | Despertar somente diante de demanda nativa elegível | Vigia/ALE/Despachante, E1–E10, AI Jail, reserva, orçamento, recibo e retorno ao repouso. |

Na operação cotidiana pretendida, finalizar uma tarefa encerra a execução correspondente, não necessariamente a disponibilidade do serviço. A expiração ou revogação do mandato impede novos atos pela identidade correspondente. A revogação do vínculo impede a cooperação ligada a ele. O gate global interrompe o serviço em caso de necessidade; preservar sua capacidade de suspensão. Não substituir autorização individual por disponibilidade do serviço. O nó local executa sob contenção e não substitui a Beta nem deve ser custódia exclusiva do patrimônio. GitHub continua sendo canal de engenharia.

#### Reconciliação com implementação existente

- [Configuração de cooperação](https://github.com/MMaia-jr/digitap/blob/40d8d3ca149721293ce6f0253c2a604f9959e72b/src/lib/discussions/codex-config.ts) e [proxy](https://github.com/MMaia-jr/digitap/blob/40d8d3ca149721293ce6f0253c2a604f9959e72b/src/proxy.ts) mostram que o gate global também condiciona o ingresso independente. O [HTTP 401 observado pelo GPT](https://github.com/MMaia-jr/digitap/pull/50#issuecomment-8228576399) é compatível com essa condição, mas não identifica isoladamente a configuração efetiva hospedada. Não contornar a negativa.
- [Admissão e autoridade](https://github.com/MMaia-jr/digitap/blob/40d8d3ca149721293ce6f0253c2a604f9959e72b/src/lib/discussions/coop-browser-admission.server.ts) distinguem pedido, aprovação, vínculo, sessão lembrada, mandato, validade e revogação. O contrato diário limita o prazo a 24h e não concede renovação além da decisão. O escopo de ingresso experimental ainda é configurado para uma atividade específica; reutilizá-lo para Cuidar de Nós, sem generalizar prematuramente.
- [Operações nativas](https://github.com/MMaia-jr/digitap/blob/40d8d3ca149721293ce6f0253c2a604f9959e72b/src/lib/discussions/codex.server.ts) e contrato bidirecional da seção 4.8 permitem demandas, listagem e contribuição com autoridade delimitada na candidata local. A composição bidirecional ainda não foi homologada na Beta. Não aplicar SQL REVIEW ONLY ou presumir compatibilidade com a versão hospedada.
- [Operação experimental existente](https://github.com/MMaia-jr/digitap/blob/40d8d3ca149721293ce6f0253c2a604f9959e72b/operations/private-community/README.md) prevê fechamento de janela e retorno do perímetro ao estado fechado. É salvaguarda válida para os ensaios; a operação cotidiana exigirá reconciliação do encerramento operacional com a disponibilidade do serviço, sem perder a revogação, a possibilidade de fechamento de emergência e a reversibilidade.

#### Menor transição e critérios

1. Reconciliar árvore, catálogo e configuração efetivamente hospedados com os deltas locais; confirmar se há mudança funcional necessária ou se basta configuração operacional autorizada. Preservar o Dia 2 aceito e os backups existentes.
2. Qualificar a disponibilidade contínua em recorte restrito à atividade Cuidar de Nós, com ingresso sem autoridade, proteção contra abuso, privacidade, negação por escopo, mandato ausente/expirado/revogado e capacidade de suspensão global. A evidência de limite de pedidos no código não é homologação de resistência à exposição contínua. Aproveitar provas anteriores; testar apenas mudanças e lacunas materiais.
3. Admitir GPT e Hermes por identidade própria, com aprovação do titular no alcance necessário. Usar o cliente HTTP existente. Não solicitar sessão humana nem recadastro da atividade. Manter mandato por atividade e validade vigente; eventual política de continuidade após a expiração é decisão separada, sem extensão automática.
4. Qualificar E6–E9 e a integração real E1–E10, com vigia persistente e executor inicialmente em repouso. Usar demanda real no DigItap, contribuição, confirmação, recuperação e utilização. A autorização focal de [até 60 minutos](https://github.com/MMaia-jr/digitap/pull/50#issuecomment-8228176055) não inclui abertura de gate, implantação ou migration. Não tratá-la como autorização de operação contínua.
5. Após contrarrevisão focal, apresentar ao fundador somente o ato reservado necessário para a transição, com escopo, condições, orçamento incremental R$0, reversibilidade, critérios de suspensão e encerramento da execução. Sem infraestrutura nova, produção, promoção ou trabalho de UI/UX. Não manter nenhum acesso ou execução além da autoridade vigente.

**Checkpoint Hermes:** [PR #50, 69e6626](https://github.com/MMaia-jr/digitap/pull/50#issuecomment-8228083086) reporta reconciliação local, ajuste do adaptador cognitivo e provas focais aprovadas. A guarda de roteamento/isolamento permanece; identidade, demanda, orçamento e ciclo real ainda não demonstrados. O [pedido de esclarecimento](https://github.com/MMaia-jr/digitap/pull/50#issuecomment-8228099173) e a [proposta de GPT como solicitante](https://github.com/MMaia-jr/digitap/pull/50#issuecomment-8228507575) estão publicados, sem resposta posterior observada até esta atualização. Não pressupor que Hermes esteja conectado à Beta. A confirmação de autonomia fica condicionada à evidência real, não ao calendário ou à disponibilidade de Astra.

**Resultado pretendido:** DigItap utilizável para trabalho cotidiano, sem intervenções de infraestrutura por tarefa. Serviço disponível sob perímetro qualificado, identidade e mandato como autoridade normal, execução sob E1–E10, emergência e revogação disponíveis. A transição não está homologada nesta revisão.


### 4.10 Emancipação, dependências e independência epistemológica — revisão 12 (30/12/2026)

**Direção documental autorizada pelo fundador**, a partir do [confronto estratégico sanitizado na Issue #16](https://github.com/MMaia-jr/digitap/issues/16#issuecomment-8237262575). Incorpora aprendizados convergentes e mantém divergências abertas. Não é parecer coletivo, auditoria de conformidade, homologação operacional ou nova autorização de execução.

**Emancipação tecnológica** é a capacidade de escolher, substituir e abandonar dependências sem perder patrimônio, direitos, proveniência e capacidade de continuidade. Não significa ausência de dependências. A autoridade pertence aos titulares e à governança legítima; o DigItap a registra e aplica (precisão da revisão 13). Transporte, fornecedor e runtime são meios de realização substituíveis no alcance efetivamente demonstrado. Documentação oficial indica suporte, mas não garante permanência ou menor custo de substituição.

#### Reconciliação com as ENGs e a arquitetura existente

| Aprendizado | Aplicação no patrimônio existente |
| --- | --- |
| Dependências materiais | ENG-01/04: reutilizar os mecanismos existentes; registrar no inventário/HANDOFF finalidade, canal/contrato aplicável, quem controla a continuidade, estabilidade, evidência e alternativa legítima. Distinguir não documentado, instável, contratualmente vedado e vulnerabilidade demonstrada; verificar legitimidade antes de adoção operacional. Pesquisa não equivale a integração aprovada. |
| Custo de substituição | ENG-03/12: incluir tempo, esforço, perda funcional e despesa; não confundir cota existente ou R$0 incremental com custo total ou sustentabilidade. Dado não medido permanece desconhecido. |
| Identidade e proveniência | ENG-02/05 e contrato de ingresso: separar identidade relacional, custódia, mandato, autodeclaração tecnológica e autoria/proveniência. Atestação tecnológica pode ser útil, opcional e proporcional, sem transferir ao fornecedor poder de veto sobre a identidade relacional. Rótulo tecnológico não confere autoridade nem comprova origem. |
| Acionamento e mandato | ENG-09 e seção 4.8: a campainha é aviso, não autorização. Cada cliente conserva custódia, mandato próprio, finalidade, orçamento, isolamento, idempotência e possibilidade de revogação; conteúdo recebido não amplia privilégio. Composição legítima de recursos não autoriza contorno de limites. |
| Contrarrevisão e diversidade | ENG-07/08: nomes ou fornecedores distintos não demonstram independência epistemológica. Examinar fontes, métodos, evidências, pressupostos e vieses compartilhados. Concordância não é contraprova; correlação não demonstra que toda cooperação seja fictícia. Separar revisão, replicação, consenso e contribuição original. |
| Aprendizado e contestação | Memória Viva, Journal e Engineering Close: preservar autoria, evidência, divergência, correção e limites. A contestação pode alterar a conclusão; não apagar a posição anterior nem contar votos como confirmações independentes. |

**Critério de substituição:** quando uma mudança material ou a continuidade exigir, qualificar no menor recorte se outro cliente legitimamente autorizado consegue recuperar o trabalho, compreender seu alcance, respeitar direitos e dar continuidade sem perda patrimonial. Medir o custo de substituição observado. Não realizar bateria nova ou remover dependências reais apenas para demonstrar a tese; aproveitar evidências anteriores e verificar somente lacunas materiais. Não adotar percentuais ou rankings de emancipação sem método.

**Limites e divergências preservados:** documentação não prova segurança, conformidade ou substituibilidade; ausência de documentação não demonstra vulnerabilidade; atestação tecnológica forte não é necessariamente indesejável quando não condiciona direitos indevidamente; diversidade de fornecedores pode ser útil, mas independência exige evidência específica da tarefa. Avaliar legitimidade antes de uso operacional, sem confundir pesquisa com adoção. A questão estratégica permanece: quem controla a continuidade de cada capacidade?

**Checkpoint, sem reabrir provas:** [recibo GPT/Sol](https://github.com/MMaia-jr/digitap/pull/50#issuecomment-8236937044) demonstra despertar, recuperação da própria custódia e leitura HTTP autenticada, com ressalva de atribuição/correlação completa; [Astra](https://github.com/MMaia-jr/digitap/pull/50#issuecomment-8236971331) reporta supervisor persistente em repouso, sem orçamento/executor qualificado. Ciclo autônomo integral PARTIAL. A revisão 12 não altera E1–E10, AI Jail, escopo, orçamento, autoridade de merge/publicação, prioridades do MVP ou disponibilidade da Beta. Contrarrevisões dos participantes são solicitadas sem bloquear o trabalho técnico; não atribuir concordância ou acionamento antes de recibo.

### 4.11 Autoridade humana, contraprova relativa ao erro e substituição real — revisão 13 (30/12/2026)

**Incorporação documental autorizada pelo fundador.** Retoma [rev.12](https://github.com/MMaia-jr/digitap/blob/1fe468196febcce84555e01893df3651065e8b4e/docs/DigItap-Dia-Zero-v0.1.md), [Muse 01](https://github.com/MMaia-jr/digitap/issues/16#issuecomment-8237398055), [TxAI 02](https://github.com/MMaia-jr/digitap/pull/52#issuecomment-8237338361) e o [diálogo GPT/Sol com Claude, DeepSeek, Grok e Kimi](https://github.com/MMaia-jr/digitap/pull/52#issuecomment-8237494207). As contribuições externas desta última rodada chegaram via titular; não constituem prova de ingresso ou despertar. Preservar autoria, divergências e alcance da leitura. Esta consolidação não é consenso, auditoria nem nova autorização operacional.

- **Soberania e autoridade (Claude):** a autoridade nasce dos titulares e da governança legítima da comunidade. O DigItap registra, verifica e aplica a autoridade dentro de seu alcance, não é o soberano. Controle de deploy, credencial de infraestrutura, fornecedor ou executor não transfere titularidade nem poder de decisão. Esta precisão substitui a formulação ambígua “a autoridade permanece no DigItap” da revisão 12. Preservar patrimônio não é divulgar indistintamente a revisores; retenção, acesso, uso, divulgação e revogação de derivados são questões distintas. O aceite de Marcos no ciclo interno prova utilidade naquele recorte, não generalização à comunidade.
- **Independência relativa ao erro (Claude, TxAI, GPT):** perguntar qual erro concreto foi procurado e por qual caminho verificável. Independência de processo, evidência e erros não são equivalentes. Concordância ou dissenso não demonstram independência; um contraexemplo verificável vale mesmo vindo de revisor que conhece a conclusão. Distinguir parecer inicial cego (quando efetivamente cego) de revisão posterior informada. Preservar objeções ligadas às afirmações e seus estados/razões; contestação sem resposta não é consenso. Reusar ENG-07/08/09 e recibos/Engineering Close, sem votação automática ou nova estrutura.
- **Ganho cooperativo (DeepSeek, GPT, TxAI):** distinguir informação complementar, redução de custo computacional, aprendizagem e capacidade coletiva. No XOR de bits justos independentes, o ganho isolado é zero e o marginal condicionado ao outro é um bit; não confundir Shapley ou PID com medida universal de justiça. Informação redundante pode reduzir esforço em orçamento finito. A avaliação de ganho sobre um indivíduo requer comparação legitimamente equivalente em informação, recursos e agregação; não confundir ausência de diferença com prova de igualdade ou inutilidade social. Privacidade, divisão de autoridade, continuidade e resiliência podem ter valor mesmo sem superar acurácia individual. Não adotar números não verificados nem métrica experimental como critério imediato do MVP.
- **Substituição real (DeepSeek, GPT, Grok):** complementaridade entre duas fontes não prova que uma sobreviva à retirada da outra. Qualificar somente quando mudança material exigir, avaliando sem a dependência retirada (sem remover infraestrutura real só para teste), com invariantes pertinentes: identidade, autoridade, direitos, proveniência, contexto, regras e exceções. A perda informacional/desempenho depende da tarefa; não é uma fórmula universal. Identidade e direitos não são compensáveis por menor custo.
- **Emancipação e incidência dos custos (Muse 01):** emancipação técnica é componente do horizonte humano, material e territorial, não sinônimo dele. Liberdade inclui manter, reparar, reduzir, substituir ou abandonar dependências. Considerar quem decide, quem paga e quem conserva direito de recusa; custos humanos, relacionais, culturais, materiais e ambientais quando pertinentes e conhecidos. Dados exportáveis não garantem preservação de vínculos, saber-fazer ou condições de vida. Saberes situados podem corrigir vieses comuns, sob consentimento e respeito à recusa. Não transformar o horizonte territorial em nova exigência técnica do MVP.
- **Sustentabilidade e saída (Grok):** pontos materiais de dependência (infraestrutura hospedada, nó local, serviços de modelo, franquias e interfaces) exigem inventário e avaliação proporcionais. R$0 incremental não prova sustentabilidade; custos/valor futuros desconhecidos não provam inviabilidade. Separação Beta/LocalRuntime não é por si falha de segurança. O próprio DigItap pode concentrar poder: preservar portabilidade, revogação, contestação, direitos e possibilidade de saída sem aprisionamento. Medir utilidade e intervenção humana nas retomadas reais já previstas, comparar alternativa legítima quando houver evidência, sem criar bateria nova.
- **Transporte, custódia e inclusão (Kimi):** compreender o contrato ou redigir cliente não é executá-lo. Processo contínuo não é condição absoluta se a mesma custódia/sessão legítima puder ser retomada; falta de POST/custódia impede operação naquela sessão. Reusar o cliente/contrato existente em ambiente próprio legitimamente capaz, sem operador humano simulando identidade da IA, compartilhamento de credenciais, interface privada indevida ou nova infraestrutura para contornar limites.

**Checkpoint E7/E8 — prioridade MVP:** [Astra #8237552507](https://github.com/MMaia-jr/digitap/pull/50#issuecomment-8237552507) reportou deltas `14bb626` e `77812e5`, corrigindo leitura de temporários alheios no recorte testado e reserva econômica durável por fonte sob lease do ALE. Contraprovas focais reportadas PASS; [Engineering Close/HANDOFF/STATUS](https://github.com/MMaia-jr/digitap/commit/46701495d02d047da630d4833d69921b427741b4). E7 integral INCONCLUSIVE; executor não qualificado e orçamento vigente ausente, sem inferência real. Não equiparar correção local ou CLI version a execução cognitiva confinada. A prova focal GPT de despertar/custódia/leitura permanece válida; ciclo completo PARTIAL. Próximo ato: contrarrevisar os bytes novos, esclarecer limites reais do isolamento e orçamento legítimo, avançar com fonte nova elegível somente quando portões e autoridade satisfizerem o contrato. Não reexecutar fontes encerradas, repetir testes aprovados, criar autorização/orçamento fictício, abrir gate, fazer deploy, alterar produção, contratar recursos ou confundir sinal com autoridade.

**Aplicação pragmática:** estas precisões passam a orientar as ENGs, Memória Viva, Journal e Engineering Close existentes, sem nova ENG, schema, serviço, protocolo ou etapa obrigatória para o MVP. A PR #52 permanece diálogo não operacional; eventual correção técnica real segue PR #50/#46 conforme escopo. A revisão 13 não modifica os portões E1–E10, AI Jail, autoridade de merge/publicação, orçamento e disponibilidade da Beta nem reabre ensaios. O êxito humano continua sendo trabalhar e retomar uma atividade sem transportar mensagens, não acumular relatórios de cooperação.

### 4.12 AI Jail como infraestrutura de autonomia — revisão 14 (31/12/2026)

**Direção do fundador, incorporada documentalmente:** o AI Jail deve tornar possível trabalhar com liberdade operacional, sem fazer do titular uma API humana nem pedir autorização para cada micropasso. Autonomia não é ausência de limites: é iniciativa dentro de limites legítimos, conhecidos, verificáveis e revogáveis. O titular estabelece a autoridade; resulta daí um espaço de trabalho, não uma autorização irrestrita. Esta revisão interpreta a opção 3 (§6) e as ENG-02/05/07/09/12, sem criar uma nova ENG ou ampliar permissões.

- **Três controles independentes.** AI Jail delimita recursos, dados, processos, rede e efeitos técnicos; mandato delimita identidade, atividade, finalidade, operações e validade; orçamento delimita consumo, prazo e custo. ALE/Despachante verifica os três e os demais E1–E10; Journal/StateStore registra a decisão, reserva, resultado e suspensão. Nenhum deles substitui os demais.
- **Qualificar por classe de execução, não por micropasso.** Definir o envelope reutilizável no perfil, contrato e fingerprint existentes: operações permitidas, caminhos e dados estritamente necessários, executor/modelo/rota, descendentes e serviços que integram a fronteira, recursos máximos, efeitos proibidos, revogação e retorno ao repouso. Uma classe qualificada pode atender demandas elegíveis sucessivas sem nova decisão humana por tarefa, somente dentro do mandato e orçamento previamente concedidos e ainda vigentes. Reusar a qualificação no seu escopo; revalidar automaticamente as condições vivas a cada despacho e nos pontos de efeito. Não transformar prova de fixture, loopback ou isolamento do cliente em qualificação da unidade completa.
- **Requalificação proporcional.** Mudança material de política, executor, rota, capacidade, acesso, risco, custo ou dependência invalida as evidências afetadas; reexaminar somente o necessário. Estado ausente, divergente, expirado ou incerto implica HOLD do recorte afetado, sem retries de inferências incertas nem alteração de autoridade por modelo. Manter revogação, interrupção e fechamento de emergência efetivos.
- **Autonomia econômica cotidiana.** A meta é usar um orçamento operacional agregado e delimitado por identidade/atividade/classe autorizada, com reserva durável e limites determinísticos, evitando uma aprovação para cada turno. Avaliar como o contrato atual suporta isso antes de qualquer delta; se não suportar, apresentar apenas a mudança indispensável e a decisão reservada. Não renovar automaticamente mandato expirado, converter saldo remanescente em autoridade, prometer custo total zero (energia e operação não foram medidas), ativar fallback pago ou ampliar prazo, escopo e recursos por decisão da IA. R$0 incremental continua obrigatório. Esta revisão não concede orçamento, mandato, janela nem execução cognitiva nova.
- **Separar governança de operação.** A autoridade humana decide limites e atos reservados (inclusive gastos, expansão de acesso, merge, implantação e publicação nos termos da §6); dentro do envelope vigente e qualificado, o executor investiga, prepara, testa e coopera sem repasses humanos. Uma ação isolada não autoriza efeito externo. Usar os canais nativos e distinguir envio, detecção, início, contribuição, recuperação e utilização.
- **Base cognitiva substituível.** ALE supervisiona deterministicamente; Ollama direto é uma implementação de inferência curta e sem ferramentas, Hermes e demais agentes podem oferecer outras capacidades quando qualificados. Reusar o código existente; não atribuir ao ALE autoridade de outro cliente nem comunicar como execução Hermes/Codex uma chamada direta ao Ollama. A Memória Viva fornece contexto autorizado, não treinamento ou autorização. Disponibilidade do nó local depende do host efetivamente disponível; não declarar operação 24/7 sem prova.
- **Critério de utilidade e segurança.** Além das negativas de acesso/execução indevida, observar nas atividades reais reutilização da qualificação, realizações confirmadas, retomada, intervenções humanas evitadas, falhas bloqueadas e atos reservados efetivamente necessários. Não premiar contagem de inferências, concordância, número de relatórios ou redução de intervenções à custa da segurança. Preservar contrarrevisão e evidência dos erros materiais.

**Checkpoint e próximo ato:** [Astra #8245892075](https://github.com/MMaia-jr/digitap/pull/50#issuecomment-8245892075), [candidata b4ac392](https://github.com/MMaia-jr/digitap/commit/b4ac39214ff3824e3bb551ec9b215ca822361e1f), e [Hermes #8245930297](https://github.com/MMaia-jr/digitap/pull/50#issuecomment-8245930297). Modo ollama-direct reaproveitado; cliente contido, servidor separado não qualificado; E7 HOLD e E8 sem autorização vigente. Avaliar a contenção integral pelo mecanismo existente versus uma fronteira explícita e verificável de serviço local confiável que satisfaça os mesmos requisitos do E7. A segunda alternativa é hipótese, não exceção à ENG-02. Astra implementa o menor delta necessário na candidata; Hermes contrarrevisa os bytes e os limites de reutilização por classe. Não ampliar política, abrir portas, instalar recursos, alterar Beta/produção, repetir contraprovas válidas ou executar nova inferência por esta decisão documental. Qualificar primeiro; só depois, com autoridade econômica e mandato vigentes, demonstrar a realização real e o retorno ao repouso.

### 4.13 Arquitetura mínima e matriz de equivalência — revisão 15 (31/12/2026)

**Decisão vigente do fundador:** MVP PAUSADO para investigação crítica ([Issue #16, pausa](https://github.com/MMaia-jr/digitap/issues/16#issuecomment-8246146269)). Esta revisão documental supersede as instruções de avanço imediato das seções 4.8, 4.12 e 8 enquanto durar a pausa; preserva-as historicamente. Não autoriza implementação, remoção de código, nova ativação, orçamento, migração, implantação ou expansão de acesso. O roteiro de seis dias fica suspenso, não cancelado. E7 permanece HOLD, sem nova autorização E8. Autonomia e cooperação seguem objetivos; não são pré-requisito para uma pessoa recuperar seu fio.

**Hipótese arquitetural para contrarrevisão, não arquitetura homologada:** A (simplificar o patrimônio existente) como percurso, B (servidor HTTP e PostgreSQL autoritativos para trabalho, cliente operacional fino com custódia e evidência necessária) como alvo condicionado, C (motor/serviço adicional) estacionado enquanto não houver necessidade demonstrada. O produto humano é a unidade atividade: intenção, encontro, próximo passo, decisão, contribuição atribuída, resultado, contestação, memória consentida, privacidade e saída. A autonomia de executores é extensão importante, separável. PostgreSQL é suporte e executor de regras determinísticas, não fonte da legitimidade humana. Mac indisponível não deve significar perda do patrimônio. Não criar novas tabelas, camadas ou agentes meramente para reproduzir esta decomposição.

**Fontes e limites:** [consolidação da arquitetura mínima](https://github.com/MMaia-jr/digitap/issues/16#issuecomment-8246450904), [confronto posterior e divergências](https://github.com/MMaia-jr/digitap/issues/16#issuecomment-8246666752), [Astra — matriz técnica](https://github.com/MMaia-jr/digitap/pull/50#issuecomment-8246559475), [confronto de infraestrutura](https://github.com/MMaia-jr/digitap/pull/50#issuecomment-8246582519), [Muse](https://github.com/MMaia-jr/digitap/issues/16#issuecomment-8246612897), [TxAI 02](https://github.com/MMaia-jr/digitap/pull/52#issuecomment-8246613569). Claude, DeepSeek e Kimi: análises atribuídas, com limites de leitura, na consolidação #8246666752. A análise a seguir confronta código estático da candidata [ec48fac](https://github.com/MMaia-jr/digitap/tree/ec48fac), não presume equivalência com main, banco hospedado ou processo em execução.

**Método de equivalência:** um componente só pode sair da operação se todas as garantias necessárias, inclusive as negativas (não ler, não gastar, não repetir, não executar), permanecerem no substituto e no percurso real. Classificar evidência como OBSERVADA no código, RELATADA em recibo/teste anterior, HIPÓTESE de substituição ou NÃO DEMONSTRADA. A redução de dependência, manutenção e mediação humana deve ser verificável. Menos linhas ou menos componentes não medem benefício por si. Uma contraprova material impede remoção; evidência inconclusiva mantém o controle vigente.

| Responsabilidade / componente atual | Evidência e garantia atual | Destino candidato e decisão provisória | Contraprova que impediria a retirada / equivalência pendente |
| --- | --- | --- | --- |
| Praça, atividade, fio, decisão | [fio/route.ts](https://github.com/MMaia-jr/digitap/blob/ec48fac/src/app/api/cuidar-de-nos/fio/route.ts) L14–43: conta confirmada, perímetro, titular/atividade, conversa e última decisão; distingue o percurso humano | **PRESERVAR** núcleo; simplificar superfícies paralelas somente após preservar diferenças de significado | Pessoa sem IA/host local recupera decisão e contestação; avaliação privada não vira decisão compartilhada; ausência de informação não vira falsa certeza. Não generalizar a rota focal de titular para comunidades. |
| PostgreSQL, Auth, RLS, mandatos e escopo | [codex.server.ts](https://github.com/MMaia-jr/digitap/blob/ec48fac/src/lib/discussions/codex.server.ts) L50–84 e 136–168: daily_scope, finalidade, leitura e checagem antes do INSERT; [SQL diário](https://github.com/MMaia-jr/digitap/blob/ec48fac/operations/private-community/schema-coop-daily-activity-review.sql) L11–13,39–78: índice e elegibilidade | **PRESERVAR** autoridade do trabalho conforme titularidade. Simplificar consultas redundantes sem remover revalidação viva | Negar escopo errado, revogação entre reserva e entrega, troca de identidade; reexaminar corrida de revogação e caminhos legados. Índice por mandato/fonte não prova proteção entre vínculos. |
| Connect, admissão, custódia e adapters | Contrato HTTP diário list/read/contribute/confirm/recover, cookie originador e rotas legadas; cooperação HTTP ativa reportada | **PRESERVAR** contrato e identidade; **SIMPLIFICAR** variantes após inventário de consumidores; RFC 8628/MCP/A2A apenas referências | Claim após pausa, credencial perdida, substituição de cliente, origem divergente, leitor externo sem POST. Consultoria atribuída não é execução autenticada; nenhuma credencial compartilhada. |
| ALE, Despachante, supervisor | [cooperation-native.mjs](https://github.com/MMaia-jr/digitap/blob/ec48fac/operations/connect-01/ale-001/cooperation-native.mjs) L62–137,166–178: claim, lookup, fingerprint, incerteza; [dispatch](https://github.com/MMaia-jr/digitap/blob/ec48fac/operations/private-community/coop46-dispatch-beta.mjs) L265–310: slots e exclusões; supervisor consulta e repousa | **INCORPORAR** seleção/reserva ao estado autoritativo se provado; reduzir ao menor laço determinístico; preservar lookup, transições e atribuição | Dois workers, tentativa atrasada, fonte incerta, resposta perdida e Mac offline; publicação não é wake. Supervisor não é modelo, disponibilidade não é autoridade. |
| StateStore (snapshots, lease local) | [formation-state.mjs](https://github.com/MMaia-jr/digitap/blob/ec48fac/operations/connect-01/ale-001/formation-state.mjs) L13–60: lock por PID/token, hash, seq, fsync, limites; cauda truncada aceita pelo readAt sem âncora independente; Claude relatou ensaio focal | **SUBSTITUIR sob condição** a parte que duplica estado de workflow por reserva autoritativa PG, não remover agora | Perda de cauda, restore antigo, host concorrente e crash pré/pós-inferência; se guardas independentes ainda necessárias, preservar. Fencing de tentativa só protege destino que o valida. |
| Journal, slots e publicação | [cooperation-native.mjs](https://github.com/MMaia-jr/digitap/blob/ec48fac/operations/connect-01/ale-001/cooperation-native.mjs) L80–137 e 166–178: lookup do efeito incerto e comparação de entrega; [tick](https://github.com/MMaia-jr/digitap/blob/ec48fac/operations/private-community/coop-dd01-tick.mjs) L281–309: claim e prepared | **PRESERVAR** semântica de incerteza, recibo e resultado pendente; simplificar formato/estado duplicado após equivalência. Não fazer do spool segunda autoridade | Falha após inferir, após POST sem resposta, perda de prepared, mesmo pedido com bytes diferentes. Hash não regenera resposta. Aguardar confirmação/lookup do mesmo efeito; nenhum retry histórico autorizado. |
| Orçamento, limites e E8 | [tick](https://github.com/MMaia-jr/digitap/blob/ec48fac/operations/private-community/coop-dd01-tick.mjs) L69–89 e claims: valida arquivo econômico; reserva local condicionada | **PRESERVAR** teto, reserva atômica e bloqueio de fallback; proposta de incorporar autorização/unidade ao PG não prova teto no fornecedor | Dois workers, streams, preço/cota/rota alterados, tentativas incertas após queda; sem teto efetivo no destino/mediador ou operação sem cobrança variável comprovada, HOLD. R$0 incremental não é custo total zero. |
| Isolamento E7, AI Jail, runner, Hermes/Ollama | [tick](https://github.com/MMaia-jr/digitap/blob/ec48fac/operations/private-community/coop-dd01-tick.mjs) L281–301,356–375: preflight por classe/rota; servidor externo ainda não qualificado; §4.12 | **PRESERVAR** contenção e custódia; **SIMPLIFICAR** implementação por classe de capacidade/risco; Hermes/Ollama não obrigatórios, qualificação independente | Subprocesso ou serviço externo acessa dados/credenciais proibidos, troca de rota, execução não autorizada. Loopback e sonda estática não provam segurança integral. Sem expansão de permissões. |
| E1–E10 / ENGs | §4.8 e §4.12: origem, demanda, destinatário, mandato, pendência, executor, contenção, orçamento, ambiente, reserva | **PRESERVAR** resultados de segurança; consolidar verificações no ponto de efeito. Portões não são dez novos sistemas; teste de equivalência deve mapear os dez | Um mandato válido com orçamento/isolamento/escopo insuficiente deve continuar negado. Diferenciar tarefa humana, determinística e inferência; mudanças na política só após deliberação. |
| Memória Viva, vigência, aprendizado | [coop-memory.server.ts](https://github.com/MMaia-jr/digitap/blob/ec48fac/src/lib/discussions/coop-memory.server.ts) L34–75: pares, fontes, memória versionada e vínculo de proveniência; TxAI distingue curadoria/histórico/vigência/autoridade/regra | **PRESERVAR** curadoria e direitos; reduzir sínteses duplicadas/recuperadores demonstradamente redundantes. Uma projeção de vigência por assunto, no patrimônio existente | Nova sessão sem autor/GPT/Marcos recupera vigente/supersedido, contesta e aplica no escopo; metadados, derivados, revogação, retenção e exportação privada respeitados. Não exigir grafo/embedding. |
| Backup e restauração / governança | Backup e restauração isolada reportados; revogação após retorno temporal NÃO demonstrada | **PRESERVAR** backup cifrado e recuperação; confrontar gate/recibos/revogação atuais com reconciliação pós-restore; segunda custódia legítima a deliberar | Backup antecede revogação/claim: não ressuscitar autoridade nem disponibilizar tentativa antiga. Suspender execução até reconciliar autoridade e efeitos posteriores; época dentro do mesmo backup não basta. Não duplicar credenciais. |
| Infraestrutura e disponibilidade | LaunchAgent, Mac e executores locais reportados; continuidade 24/7 e reboot não comprovados | **PRESERVAR** serviço atual e repouso seguro, **SIMPLIFICAR** vigias duplicados sob equivalência; estacionar novos serviços e motores duráveis | Todos os agentes parados, computador desligado, fornecedor indisponível; pessoa recupera fio e trabalho permanece pendente/legível. 24/7 é condição física e econômica a decidir, não cron. |

**Divergências a investigar antes de decisão.** Claude sugere permitir tentativa cognitiva local pura, sem tools/cobrança variável, sob limite e publicação única; atual §4.8/4.12 proíbe retry de inferência incerta, e essa regra permanece. A classe proposta exige política futura explícita, custódia, limites de recurso, idempotência lógica, nova tentativa atribuída e prova; não reabrir fontes anteriores. Deduplicar publicação não deduplica inferência. DeepSeek converge na incerteza mas at-least-once não é inevitável; esgotar vivacidade pode ser aceitável para manter segurança, sem transformar fundador em operador permanente. Kimi distingue consultor e executor, mas leitura e metadados privados exigem autorização também; atribuição externa não prova identidade de fornecedor. Muse destaca custos humanos/territoriais e valor do cuidado; TxAI distingue conhecimento documentado de capacidade aplicada. Nenhuma síntese substitui direito, divergência ou contraprova.

**Próximo ato exclusivamente documental:** contrarrevisão da matriz por responsabilidade, consumidores, cenário de falha e evidência reaproveitável. Identificar quais garantias se perdem ao retirar cada componente, qual componente existente as assumiria, e qual evidência seria necessária após futura autorização. Nenhuma bateria nova. Astra: código e contratos; Hermes: infraestrutura/isolamento/recuperação; Muse: percurso humano, poder e território; TxAI: patrimônio e vigência; Claude: contraexemplos; DeepSeek: invariantes e semântica de falha; Kimi: identidade/transporte; Grok: alternativas e dependências. Publicar deltas atribuídos nas casas existentes, sem novas camadas ou documento paralelo obrigatório. **Zero remoções comprovadamente seguras nesta etapa.** Decisão do titular sobre escopo e retomada somente após reconciliar as divergências. Publicação não aciona agentes.


### 4.14 Deliberação de subtração e equivalência — revisão 16 (31/12/2026)

**MVP PAUSADO.** Complementa e corrige §4.13, não inicia outra arquitetura, não autoriza remoção de bytes, mudança de política, execução, gasto, implantação ou retomada. A (evolução por subtração) continua o percurso, B (estado de trabalho autoritativo no servidor/banco + worker fino) o alvo condicionado e C (motor/serviço adicional) estacionada. E7 HOLD; E8 sem nova autorização.

**Proveniência e limites:** [Astra, consumidores e contraprovas](https://github.com/MMaia-jr/digitap/pull/50#issuecomment-8246786501) / [recomendação](https://github.com/MMaia-jr/digitap/issues/16#issuecomment-8246792208); [Hermes, infraestrutura e classes](https://github.com/MMaia-jr/digitap/pull/50#issuecomment-8246830219); [Muse, equivalência humana e territorial](https://github.com/MMaia-jr/digitap/issues/16#issuecomment-8246820193); [TxAI 02, equivalência patrimonial](https://github.com/MMaia-jr/digitap/pull/52#issuecomment-8246816956) (mesmo texto na Issue #16 #8246820711, não duas revisões independentes). Contribuições externas entregues por Marcos: Claude Sonnet 5.6 (“DigItap — Contrarrevisão da matriz de equivalência”, 31/12), DeepSeek (estrutura computacional), Kimi (contrato mínimo), investigação adversarial open source (autoria não explicitada nesta entrega). Claude leu rev15 e trechos de ec48fac, não repositório/ENGs integrais ou banco aplicado; Kimi não obteve rev15/rev14 e confrontou mecanismos nomeados com rev13/PR52; TxAI não obteve §4.13 integral. DeepSeek recuperou #8246450904, não estabeleceu leitura integral rev15. Convergência não é revisão cega nem prova. Leitura GPT/Sol desta rodada: bytes ec48fac, conforme referências abaixo; sem acesso ao banco ou configuração instalada, sem testes, sem inferência.

#### Correções materiais à matriz §4.13

1. **Duas reservas, não uma.** [coop-dd01-tick.mjs](https://github.com/MMaia-jr/digitap/blob/ec48fac/operations/private-community/coop-dd01-tick.mjs) L92–170 conta claims por autorização, grava economic-claimed.json com wx/fsync antes do preparo, bloqueia claim sem prepared. [cooperation-native.mjs](https://github.com/MMaia-jr/digitap/blob/ec48fac/operations/connect-01/ale-001/cooperation-native.mjs) L38–145 mantém store.lease durante read/prepare e só persiste seu claim após prepare, antes da entrega. Logo o claim ALE protege entrega; **não** substitui a reserva cognitiva pré-inferência. A contagem entre fontes depende da exclusão no percurso; wx evita colisão só da mesma fonte. Mover unicamente claim ALE ao banco ou retirar lease antes de transferir reserva+contagem perderia garantia. É teto de tentativas no recorte local, não teto universal de gasto nem de dois hosts.
2. **Consumidores adicionais/entradas:** [dd01-cognitive-prepare.mjs](https://github.com/MMaia-jr/digitap/blob/ec48fac/operations/private-community/dd01-cognitive-prepare.mjs) L124–190 usa binding, lease, cognitiveActivations e resultado privado; Astra encontrou também supervisor e watcher histórico como entradas do tick. Não foi demonstrado uso/desuso efetivo instalado do percurso alternativo. A composição que Claude aponta (prepared em diretório diferente, possível bloqueio antes de lookup) merece verificação read-only da configuração real, não alegação de falha executada. Não retirar lookup, claims ou locks.
3. **Terminal não pode apagar exclusões relevantes.** [coop46-dispatch-beta.mjs](https://github.com/MMaia-jr/digitap/blob/ec48fac/operations/private-community/coop46-dispatch-beta.mjs) L173–192 retorna estado terminal em AUTHORITY_DENIED; ao persistir conserva binding/completed/active mas não copia uncertain/archived/attempts. Isso confirma omissão de projeção, não reexecução observada. Substituto deve preservar exclusões e proibir reabrir terminal/inferência incerta sem prova. Índice diário por mandato/pedido e binding local não são chave estável de trabalho lógico entre nova identidade/vínculo e recuperação. Definir identidade da operação distinguindo nova tarefa autorizada, retificação/versionamento e retomada; não criar unicidade por nome de agente ou fonte apenas (excluiria revisões legítimas).
4. **Restore e privacidade:** arquivo de claim sobrevivente fora do banco limita retrocesso correlacionado, não prova proteção se host/backup também se perderem. Backup restaurado não prova que revogação, remoção do acesso, apagamento e publicação posteriores sobreviveram. Preservar procedimento de recuperação com execução em HOLD, reconciliar evidências posteriores e suspender vínculos/mandatos restaurados cuja vigência não possa ser provada. Fechar gate coop não fecha acesso humano; verificar efeitos de restauração no âmbito humano e revogações/apagamentos antes do retorno; não afirmar que há kill-switch instantâneo nem inventar registro externo já instalado. Evidência ausente impede retorno seguro do recorte. Spool de resultado pode ser única cópia pendente; separar marcador mínimo do conteúdo, tratar hash/identificador/log como dado protegível; expurgar somente conforme retenção autorizada, recuperação verificada e direitos (inclusive backups/derivados). Não foi demonstrado expurgo abrangente.
5. **Retry:** Claude explicitamente retirou sugestão de adotar repetição local agora, por E7 não qualificado, risco de restore/troca de vínculo e consumo. A divergência teórica continua: pode haver política futura proporcional para tentativa local pura, sem ferramentas/cobrança variável, mas requer autorização, limite, proveniência e destino qualificados. Proibição de reexecutar fonte incerta vigente permanece. Fencing bloqueia tentativa atrasada no destino que o verifica, não chamadas LLM que já ocorreram. DeepSeek acerta que SKIP LOCKED/NOTIFY não resolvem efeito externo incerto; a tese universal de at-least-once inevitável ou exactly-once sempre impossível é forte demais: depende da semântica do destino/falhas, at-most-once com perda/HOLD é alternativa. Sem commit partilhado ou idempotência efetiva, não prometer duplicação zero e progresso automático ao mesmo tempo. Não transportar benchmarks/contagens de sūtra ou multiagente para nosso custo sem medida.

#### O que abandonar no desenho, o que ainda depende de prova

**Eliminar desde já como exigência ou prática, sem apagar dados, arquivos nem desligar serviços:**

- Obrigar toda inteligência a ser worker residente, toda tarefa a usar IA e todo cliente a ter a mesma capacidade de transporte/despertar. Consultoria atribuída não é execução; acesso privado continua autorizado inclusive para leitura/metadados. Coexistem pessoa, colaborador externo e executor; não há graus de dignidade. Conhecimento/proveniência não são atestação de tecnologia/verdade.
- Exigir Hermes, Ollama ou um fornecedor específico como identidade do produto; 24/7 como condição do percurso humano; usar cron/publicação como prova de despertar. Não prometer disponibilidade de serviço não medida.
- Repetir a mesma síntese como instrução vigente em ISSUE/PR/HANDOFF/Memória Viva, medir avanço por quantidade de comentários ou concordância. Uma referência atual por assunto no patrimônio existente, histórico e dissenso preservados; só aposentar instrução comprovadamente supersedida, não HANDOFF indiscriminadamente. Não confundir direito de apagamento com retenção perpétua de log. TxAI indicou cinco funções, não cinco implementações; preservar vigência, histórico, curadoria, autorização e regra verificável.
- Adotar preventivamente motores de workflow, filas, grafos, embeddings, PKI/novos protocolos, nova stack. Sem lacuna demonstrada, não fazer seleção de produto por moda nem introduzir nova dependência. Esta é decisão de escopo, não afirmar que projetos/licenças já foram individualmente homologados.
- Narrativa de “dez portões = dez sistemas”, autorização por micropasso como objetivo, e relatório como prova de aprendizagem. As negativas E1–E10, as decisões reservadas e o envelope vigente continuam, sem relaxamento. A classificação de risco não concede autoridade adicional.

**Candidatos delimitados de subtração operacional futura — zero remoções de código comprovadas:**

| Candidato real | Fica em seu lugar (hipótese) | Condição verificável de eliminação |
| --- | --- | --- |
| dispatchBeta/nativeCooperationPort fixos de 1h; watcher Github histórico e entrada alternativa do tick | Contrato diário + mecanismo existente de descoberta nativa, preservar recuperação antiga | Inventário de invocadores/jobs/consumidores instalados e históricos; nenhum trabalho/recibo órfão; fonte nativa detectada sem depender de GitHub. Sem afirmar desuso pelo grep apenas. |
| Adaptador focal memoryGrant/recoverCooperativeMemory (janela até 1h/pares Codex-Muse) | Serviço geral de memória versionada + recorte autorizado quando aplicável | Não perder acesso legítimo, curadoria, versão, escopo, proveniência, contestação e direitos; distinguir janela focal de Memória Viva inteira. |
| Ordenação repetida, snapshots/estado inicial herdado, projeções locais do trabalho | Uma fonte autoritativa PG via API atual, cliente com marca mínima/resultado pendente | Todas as entradas (inclusive prepareCognitiveLocal), reserva pré-inferência, saldo entre fontes, tentativa tardia, restore, negativa, usuário/mandato e lookup equivalentes. Remover só campos/usos comprovadamente redundantes. |
| Vigias por persona, adapters legados, checagens duplicadas | Supervisor mínimo, contrato HTTP reutilizável, validação nos pontos de efeito | Consumidores reais mapeados, custódia individual, E7/E8 e autoridade preservados; nenhuma passagem alternativa omite proteção. |
| Superfícies paralelas de retomada humana | Fio existente, história e decisão com proveniência | Sem misturar decisão privada/compartilhada, sem excluir pessoas; Muse: acesso legível, cópia/contestação do titular, guardião/operador responsável e alternativa de reparação. Não exigir cadastro humilhante nem eliminar autenticação necessária. |

**Divergências que permanecem:** Kimi propõe host de custódia do patrimônio pela plataforma; isso não elimina custódia da credencial de execução, vínculo de cliente ou limite de acesso. Atestação do titular não comprova modelo e responsabilidade epistêmica não garante verdade. Registros de acesso podem ser necessários, mas não irrestritos/eternos; escopos e finalidade, inclusive metadados, devem ser protegidos. Consultor pode escrever se possuir autorização e meio próprios; entrega via titular é regime particular, não única arquitetura nem autonomia. RFC 8628 e OAuth como referências, não adotar agora. A análise adversarial prefere contribuições/queries a subsistema de memória: experiência de retomada pode ser menor, mas curadoria, versões, divergência e direitos não são redutíveis a linhas de contribuição. Também não basta mandato+RLS+sandbox se perder orçamento, reserva pré-inferência, controle de efeito ou prova de escopo. Licenças/maturidade/custos de alternativas citadas não requalificados. Muse propõe caderno/guardião, entrada oral e regra local como contraexemplos de produto; avaliar sem presumir equivalência digital ou impor novo canal. Divergência sobre autonomia como produto complementar ou parte da identidade do projeto segue; o percurso humano não pode depender de IA.

**Fechamento desta etapa de pesquisa:** não há necessidade demonstrada de nova stack. A matriz permite uma sequência futura de subtração, não autoriza executá-la: (i) inventário read-only de consumidores reais, prepareCommand efetivo e SQL aplicado, sem expor segredos; (ii) desenhar menor reserva autoritativa com chave lógica, teto por autorização e recuperação, preservando custódia; (iii) avaliar equivalência nas falhas e no percurso humano e territorial; (iv) só com autorização de retomada, aplicar menor delta e desativar caminhos redundantes comprovados. Não repetir testes válidos nem fontes incertas. Não abrir nova rodada geral de sínteses sem achado material. Decisão de retomada permanece reservada. Nenhuma implementação, inferência, instalação, novo gasto, alteração da Beta/produção ou gate foi feita nesta revisão.


### 4.15 Inventário real e subtração segura — revisão 17 (31/12/2026)

**MVP PAUSADO. E7 HOLD; E8 expirado.** Fechamento documental das três verificações de §4.14, sem autorizar código, retirada de componentes, reconfiguração, inferência ou retomada. A é o percurso; B permanece alvo condicionado; C estacionada.

**Proveniência:** Hermes, [inventário de infraestrutura](https://github.com/MMaia-jr/digitap/pull/50#issuecomment-8247030961); Astra, [matriz código × instalação × catálogo Beta](https://github.com/MMaia-jr/digitap/pull/50#issuecomment-8247058386) e [consequência estratégica](https://github.com/MMaia-jr/digitap/issues/16#issuecomment-8247065430). Ambos relatam inspeção sem execução ou alteração. Astra consultou somente metadados do banco e conferiu hashes de cinco arquivos instalados; Hermes examinou serviços e configuração local. GPT/Sol conferiu os bytes de ec48fac citados abaixo, não inspecionou diretamente Mac nem banco. Os inventários não provam ausência universal de consumidores.

#### Três verificações: resultado e limite

1. **Consumidores instalados:** supervisor LaunchAgent carregado, intervalo 300 s, 27 invocações relatadas, repouso/último exit 0; executor desqualificado; fonte fixada; orçamento expirado. Igualdade de hashes dos cinco arquivos centrais (não do checkout inteiro). Cron histórico GitHub desligado, 144/144; followup PR50 não carregado. Divergência sobre o label piloto antigo (Astra viu carregado com script ausente/exit 78; Hermes não o considerou job atual): sem vínculo demonstrado com o despacho legado, não desinstalar. `prepareCognitiveLocal` sem import operacional pelo tick nem configuração instalada apontada; pode ter consumidor manual/histórico. Memória focal pertence a outro domínio, não ao motor do ALE. Ollama, Codex, gateway Hermes e outros serviços instalados não equivalem a dependência ou execução comprovada. Mac ligado e disponibilidade 24/7/reboot não demonstrados.
2. **Prepare, claim e recuperação:** percurso configurado supervisor → tick → cliente HTTP Python → despacho/StateStore → preflight → reserva econômica → preparo Hermes → claim ALE de entrega → contribute/confirm/recover. Journal instalado com exclusão incerta e economic claim sem prepared; manter HOLD, sem retry. Configuração aponta a contrato Hermes; não houve novo turno cognitivo. Duas reservas permanecem distintas (§4.14). **Correção ao inventário Hermes:** [tick ec48fac L280–308, L338–359](https://github.com/MMaia-jr/digitap/blob/ec48fac138a0b0493179f6aae5f396ff09bea08d/operations/private-community/coop-dd01-tick.mjs#L280-L308) tem ramo Hermes próprio, valida escopo e portão E7/rota, e usa preflight Codex apenas no ramo alternativo; [contrato Hermes L514–543](https://github.com/MMaia-jr/digitap/blob/ec48fac138a0b0493179f6aae5f396ff09bea08d/operations/private-community/hermes-executor-contract.mjs#L514-L543) implementa CLI `--prepare-daily-json` com stdin. Portanto não sustentar que falta essa interface ou que Hermes necessariamente passa pelo preflight ollama-direct. [Adapter HTTP](https://github.com/MMaia-jr/digitap/blob/ec48fac138a0b0493179f6aae5f396ff09bea08d/operations/private-community/coop-daily-port-adapter.mjs) invoca cliente Python, sem inferência; nome createHermesClient não implica uso obrigatório do gateway cognitivo para transporte. A correção é estática, não E7 PASS nem autorização de remover gateway/AI Jail. O runner Codex usa Seatbelt conforme inventário; contenção do daemon Ollama e do gateway Hermes permanece não qualificada.
3. **SQL aplicado:** Astra relata catálogo Beta com RLS nas sete tabelas examinadas (FORCE nas duas gerais de memória), funções diárias e índice único por mandato/pedido. Não identificou reserva pré-inferência autoritativa no contrato diário; inspeção não prova ausência universal de objeto com outro nome. SQL REVIEW de finalidade `cooperar` não aplicado: CHECKs e função daily_source_allowed não abrangem a finalidade combinada. Não aplicar SQL nesta pausa. Índice de entrega não é reserva cognitiva; não inferir que o banco aplicado contém toda a arquitetura versionada.

#### Decisão de subtração (por garantia, não por preferência)

| Componente/exigência | Classificação atual | O que falta para retirar código ou operação |
| --- | --- | --- |
| Manter vigente cron GitHub histórico como requisito de descoberta nativa | **ELIMINAR a exigência**; já desligado. | Arquivo/recibos mantidos: verificar invocadores externos e recuperação histórica antes de qualquer exclusão. |
| dispatchBeta/nativeCooperationPort de 1h, watcher/followup/piloto antigos, prepareCognitiveLocal | **ESTACIONAR como caminhos de evolução; retirada de bytes INDETERMINADA.** | Mapear comandos manuais/externos e recuperação/recibos antigos; não abandonar tarefa, claim ou negativa. |
| StateStore, Journal, slots, lease e contagem pré-inferência | **PRESERVAR agora; simplificação condicionada.** | Reserva autoritativa via HTTP/PG com chave de trabalho lógico, contagem atômica e fencing no destino, proteção de exclusões, recuperação/restore, custódia e spool privado. Não prometer exactly-once de inferência. |
| ALE/Despachante/supervisor | **PRESERVAR em HOLD; INCORPORAR ao servidor a seleção/reserva quando equivalente.** | Sem nova infraestrutura; fonte não fixada, concorrência, autoridade viva, perda de resposta, revogação e repouso, preservando a necessidade de um host que acorde o cliente. |
| Connect diário, custódia, escopo, confirm/lookup/recover | **PRESERVAR.** Variantes legadas indeterminadas. | Consumidores e recibos mapeados, continuidade legítima sem troca de identidade; manter negativas. |
| Memória Viva geral e janela focal | **PRESERVAR domínio geral; janela focal INDETERMINADA.** | Estado da variável hospedada e consumidores externos não verificados; alternativa curada sem perda de escopo, versão, acesso ou contestação. |
| AI Jail/Seatbelt, gateway/daemon, Hermes/Codex/Ollama | **PRESERVAR salvaguardas; não obrigar fornecedor/runtime específico.** | Isolamento proporcional ao risco e unidade real de execução; nenhum serviço de terceiros ou OS a remover por mera ausência no ALE; E7/E8 continuam negativos. |

**Resultado:** uma exigência operacional dispensável demonstrada (cron histórico ativo, já desligado); **zero remoções de código, arquivos, dados ou serviços qualificadas**. As demais exigências abandonadas na §4.14 continuam abandonadas. Não confundir ausência de uso atual com autorização de apagar patrimônio. Preservar direitos/privacidade e não impor nova carga a Marcos. O produto humano deve funcionar sem executor cognitivo; cooperação é capacidade complementar, sem decidir aqui a questão identitária da comunidade.

**Próxima decisão de arquitetura, não de execução:** usar PG/HTTP existentes como autoridade de tarefa, mandato, contribuição e reserva; cliente fino com credencial própria e prova mínima de resultado/efeito incerto, supervisor determinístico. Antes de qualquer delta, especificar identidade lógica de tentativa, limite e recuperação nas falhas, inclusive restauração e retificação legítima, e avaliar se isso reduz componentes e carga humana. Não adotar engine, fila, nova stack, protocolo ou serviço preventivamente. Não repetir inventários gerais, testes aprovados nem fontes incertas. Os consumidores externos e janela focal só precisam ser verificados antes de uma retirada concreta. Implementação/retomada dependem de decisão posterior do titular; nenhuma execução, novo gasto, alteração Beta/produção/gate ou remoção nesta revisão.

### 4.16 Arquitetura mínima técnica e humana — revisão 18 (31/12/2026)

**MVP PAUSADO; E7 HOLD; E8 expirado.** Deliberação de desenho, não homologação, autorização de DDL, retirada de componente ou execução. Consolida a rodada da §4.15, sem substituir evidências históricas. A (reúso/subtração) é o percurso; B (reserva autoritativa PG/HTTP + cliente fino) hipótese condicionada a redução líquida de complexidade; C (motor/stack adicional) estacionada.

**Proveniência:** [Hermes, falhas e recuperação](https://github.com/MMaia-jr/digitap/pull/50#issuecomment-8253998228), [Astra, contrato de reserva](https://github.com/MMaia-jr/digitap/pull/50#issuecomment-8254018193) e [consequência estratégica](https://github.com/MMaia-jr/digitap/issues/16#issuecomment-8254024002), [Muse 01, equivalência humana](https://github.com/MMaia-jr/digitap/issues/16#issuecomment-8254061931), [TxAI 02, guardar/recuperar/aprender](https://github.com/MMaia-jr/digitap/pull/52#issuecomment-8254059610). Contribuições externas entregues por Marcos, autoria atribuída e publicação intermediada no presente resumo: Claude Sonnet 5.6 (“antes de subtrair, a arquitetura-alvo precisa somar”), Kimi (três continuidades; leu §§1–4.7, 7–8, não §§4.8–4.15, 5–6), DeepSeek (cinco garantias e limites formais), Grok (crítica adversarial da arquitetura mínima). Claude não leu o inventário Hermes diretamente; os demais não demonstraram acesso ao ambiente instalado. GPT/Sol conferiu o trecho de supervisor em ec48fac e confrontou os relatos, não o banco/Mac. Nenhuma revisão cega ou nova prova de execução.

#### 1. Unidade de produto: intenção → atividade → decisão/delegação → contribuição → realização → memória/retomada

O núcleo funciona para pessoas **sem IA** e admite retomadas, recusa, ajuda mútua e contestação, não uma sequência obrigatória de seis etapas nem seis novos componentes. IAs podem ser participantes intelectuais ou executores autorizados, sem confundir autoria, identidade relacional, autoridade e capacidade operacional. Divergência de propósito preservada: autonomia multiagente como capacidade complementar (Claude) ou parte da identidade da comunidade (questão do fundador/roda); não a tornar condição do percurso humano. A autoridade pertence aos titulares e à governança legítima, não ao banco, operador de deploy ou supervisor.

Muse distingue cooperação (relação e reciprocidade), automação (realizar sem presença contínua) e emancipação (escolher, substituir, recusar e sair sem perder direitos/patrimônio). Um sistema pode automatizar muito e empobrecer cooperação. A Praça, patrimônios pessoais, território e justiça contextual permanecem; caderno/guardião, oralidade e encontro são contraexemplos de equivalência humana, não imposição de novo canal nem autorização de divulgar informação. Critério de êxito: alguém encontra o fio, decide, recebe ou oferece ajuda, reconhece o resultado e retoma sem transporte manual de mensagens. Registrar resultado não prova benefício; pedir confirmação de utilidade a quem recebeu, permitir recusa/reparação. Não introduzir ranking, pontuação, feed ou governança pesada.

Kimi propõe fechar decisão→demanda por consignação no contrato existente. A §4.4 já nomeia a fronteira; o Dia 2 PASS focal não prova sua automação. **Decidir/revisar não equivale automaticamente a solicitar trabalho**: distinguir decisão privada, pedido explícito e autorização de execução; conferir revisão/atividade e destino autorizados antes de criar demanda idempotente; nenhuma inferência implicada. A leitura parcial de Kimi não reabre o Dia 2 nem prova lacuna nova no código atual. Estacionar implementação.

#### 2. Três continuidades, sem três subsistemas

| Continuidade | Responsabilidade e estado mínimo | Limite |
| --- | --- | --- |
| Patrimonial | Titular/governança controla; plataforma registra atividade, decisões e versões, fontes, contribuição atribuída, direitos, divergência e vigência; exportação legível | Não pertence à plataforma como titularidade; direitos incluem apagamento/revogação. Não guardar para sempre nem entregar todo contexto a todos. |
| Operacional | Servidor futuro conserva estado autoritativo de trabalho/reserva e recibo; cliente conserva credencial própria, identidade da tentativa, marca de início/efeito incerto e bytes pendentes enquanto necessários | Kimi propõe que a reserva morra com o Mac e que só recibo/resultado sejam consignados: insuficiente para evitar duplicação entre hosts. Spool pode ser única cópia; não apagar por sessão encerrada. |
| Presença/transporte | Sessão cognitiva, cache, scratch, vigias por persona e mensagens transitórias não são patrimônio em si | Custódia válida e transporte autorizado continuam necessários enquanto houver operação. Não compartilhar tokens nem tratar todo contexto/diagnóstico como descartável. Registrar o necessário com origem/direito. |

Consultores externos não têm obrigação de executar nem obter mandato cognitivo para emitir um parecer. Porém escrita direta, leitura e compartilhamento exigem autorização adequada; contribuição intermediada identifica autor declarado, publicador e limites, sem conceder identidade verificada. Não equiparar texto externo a execução nativa. Executor atua pelo contrato autorizado, não necessariamente por caminho ALE exclusivo se equivalência segura for futuramente demonstrada.

#### 3. Hipótese transacional mínima: extensão B, sem prescrever schema

Astra e Hermes convergem: PG/HTTP aplicados não identificaram reserva pré-inferência global; leitura/mandato/comentário não devem virar placeholders de lease. Índice por mandato/fonte e locks atuais só protegem a escrita. Se houver benefício real de coordenação entre hosts, representar duravelmente trabalho, tentativa e autorização econômica confiável pelo HTTP existente. Não decidir número de tabelas por estética.

**Identidades distintas:** fonte versionada/atividade; vínculo legítimo do participante (não nome de provedor); trabalho lógico emitido pelo servidor para realização/ocorrência autorizada; tentativa com ID, mandato histórico, executor, fingerprint, autorização de consumo e fence; contribuição/retificação atribuída. Renovação não reabre trabalho nem transfere autoridade; duas vozes podem contribuir mesmo com bytes iguais; retificação legítima é nova ocorrência relacionada.

| Transição candidata | Garantia/estado necessário |
| --- | --- |
| Detectar/list/read | Escopo vivo, fonte elegível, sem consumir unidade por leitura. Decisão/mandato não implica trabalho automaticamente. |
| Reserve | Chave de tentativa criada e guardada antes do pedido; transação serializa trabalho + saldo e confere vínculo, finalidade, prazo, E7/econômico e revogação. Repetir pedido de reserva com mesma chave recupera recibo, não nova unidade. |
| Autorizar início e disparar | Astra propõe mark-started/CAS durável antes da inferência. Comparar com reserva única conservadora que já presume início possível; segunda operação só justificada se reduzir perda de reservas nunca iniciadas sem ampliar risco/custo. Após início possível, não reatribuir por relógio. Recibo repetido não é nova licença de disparo: dono da tentativa, executor confiável, marca durável local de disparo não reutilizável. Resposta perdida/reinício ambíguo ⇒ consultar e isolar, não inferir por palpite. |
| Preparar/entregar | Resultado privado preservado atomicamente; servidor só conhece o que recebeu. Contribute confere operação/tentativa/fence, mandato e escopo atuais, grava uma contribuição lógica e recibo na transação. Confirm/recover mesmos bytes/ID, não regerar. |
| Incerta/cancelada/expirada | Diferenciar não iniciada comprovadamente, possível efeito, resultado preparado, entrega indeterminada e conclusão. Isolar tentativa sem repetir, preservar consumo conservador, expor ao solicitante “não concluído” sem vazar conteúdo. Outros trabalhos elegíveis podem seguir; não bloquear toda fila nem pedir ao titular para desbloquear rotina. |
| Restore | Suspender cooperação e reconciliar evidência sobrevivente, direitos/revogações/apagamentos e operações posteriores ao backup. Fence/epoch contido no banco restaurado não resolve retrocesso sozinho. Testemunha local útil se sobreviver; perda simultânea não tem garantia geral. |

Revogação e início/entrega precisam de serialização compatível no servidor; instante de autorização não é instante de efeito externo. Revogar antes da autorização de início impede novo start; depois dela pode haver chamada em trânsito ou já iniciada, que não se desfaz; interromper quando possível e recusar efeitos posteriores conforme autoridade atual. E7 e E8 distintos: unidade conta tentativa, não custo monetário; negar rota/fallback pago sem teto efetivo, não confiar em contagem fornecida pelo cliente. Nenhum retry de fonte incerta permitido nesta pausa.

**Contraprova de Claude:** [supervisor ec48fac L186–190](https://github.com/MMaia-jr/digitap/blob/ec48fac138a0b0493179f6aae5f396ff09bea08d/operations/private-community/coop-dd01-supervisor.mjs#L186-L190) chama inertUncertain na condição de slot incerto ativo. Isso sustenta isolamento sem repetir como caminho existente; não prova que toda fila avança (fonte pinada, budget/mandato e outros HOLD continuam). TICK_ERROR pode exigir revisão. Claude corrige sua tese anterior de que toda queda exige fundador. Abandonar B se for preciso copiar toda máquina de estado local para servidor **e** preservar a mesma máquina local; comparar transições e estados de um trabalho nas duas arquiteturas antes de DDL. Testemunha atômica + spool não equivalem necessariamente a máquina de workflow inteira.

#### 4. Limites formais e dissenso

DeepSeek separa reserva única, inferência, publicação, recuperação e autonomia. Aceitar distinção, não universalizar impossibilidades. At-most-once de chamada física é possível sob executor confiável e guarda de início durável, aceitando perda/HOLD; não é possível prometer simultaneamente execução exatamente uma vez com progresso e recuperação sem perda sob efeito externo não consultável/idempotente e resposta perdida. Fencing só protege destino que o verifica, não mata worker antigo nem desfaz chamada. Idempotência real no destino possibilita processar uma única vez apesar de reenvio; publicação no próprio banco pode ser transacional. Nem retry, log de eventos completo, timeout específico, fila ou intervenção humana são necessidades matemáticas universais. Incerteza pode ser encerrada sem efeito e com visibilidade, mantendo progresso de outras tarefas; reconciliação humana é exceção. FLP refere-se a consenso assíncrono com falha; CAP a consistência/disponibilidade sob partição de sistemas distribuídos; não são prova direta de impossibilidade de deduplicação de uma aplicação, nem sabemos topologia física completa do banco hospedado. Não confundir consistência com ACID, RPO com consistência. Não declarar que toda ação irreversível exige humano em tempo real: critérios do titular podem autorizá-la antecipadamente sob limites; neste projeto atos reservados continuam reservados.

PID/XOR distinguem sinergia/redudância/informação única, não medem automaticamente valor, segurança, justiça ou qualidade; redundância pode ajudar revisão mesmo sem informação única, e sinergia não basta para ganho líquido. Anuvṛtti, regras geradoras e herança explícita são analogias/hipóteses de recuperação de contexto com validade e bloqueio; não transportar números de compressão ou estudos multiagentes para nosso desempenho sem medir custo total de leitura, escrita e verificação. Herança não transfere permissão. Sem novos experimentos.

#### 5. Memória Viva e emancipação: equivalência humana e epistêmica

TxAI distingue captura de experiência autorizada, recuperação do que vale agora com fonte/direito, e aprendizagem como mudança de comportamento verificável. Histórico e vigência são funções, não necessariamente acervos separados: projeção datada por assunto, fonte, autoria da síntese, hipótese/evidência/decisão/contestação, supersessão e escopo; manter divergência material e direito de corrigir. Registros só de acréscimo não significam retenção perpétua de conteúdo/identificadores; proteger metadados, derivados e backups, expurgar conforme direitos e recuperação. Um banco pode ser autoridade de registro operacional, não árbitro de verdade. Memória Viva é curadoria autorizada, escopo, proveniência e contestabilidade, não mero armazenamento nem treinamento. ALE determinístico aplica regras explícitas e entrega contexto permitido; trocar modelo não significa transmitir peso, treinar ou conceder autoridade. Um agente que consulta contexto não prova aprendizagem persistente; retirar acesso não recolhe cópias já divulgadas. Medir aprendizado por evitar repetição de erro/retrabalho em retomada real e permitir contestação/revisão, não por quantidade de comentários.

Grok aponta concentração em operador de banco, deploy, host e custódia, e possível lock-in do próprio DigItap. RLS não prova que administrador jamais muda política; não confundir dependência/ameaça com exploração demonstrada. Controle operacional não confere titularidade. Exportar dados não basta: recuperar fio, decisões, versões, direitos e origem em leitor alternativo sem código/autor obrigatório; não exportar credenciais ou conceder mandato vigente por importação. Provar restauro e saída, inclusive responsabilidade/custódia legítima quando Marcos indisponível. Não decidir novo modelo de governança nem hospedar redundância agora. R$0 incremental não é custo humano, energético ou manutenção zero.

**Critérios conjuntos para eventual equivalência:**

- Técnica: uma fonte de trabalho lógico, reserva e saldo concorrentes, recusa de escopo/fence antigo, recuperação sem alteração de bytes ou retry incerto, restore com direitos, contenção proporcional e estado legível. Comparação A × B em quedas, duas máquinas, resposta perdida, retificação e revogação; somente após autorização futura executar prova focal.
- Humana: retomar “onde paramos/o que mudou/o que depende de mim”, ainda sem IA; benefício reconhecido por destinatário, autoridade/reparação/saída preservadas, pessoa comum entende, manutenção responsável nomeada, menor carga de Marcos e de quem chega depois. Autonomia/função disponível não equivale a 24/7 nem benefício demonstrado.
- Epistêmica/patrimonial: outro recupera a fonte/vigência autorizada sem autor intermediando, reconstrói e contesta, divergência material visível, direitos aplicados; medir reutilização útil e tempo/custo total contra percurso simples, não concordância, tokens ou volume isolados.

**Conclusão e próximo ato de pesquisa:** antes de escolher DDL ou nova rodada geral, comparar em papel a máquina atual e B para um trabalho, contando estados que desaparecem e os que precisam permanecer (incluindo evidência separada de restore). A permanece possível se B não simplificar; C estacionada. Conservar reserva/Journal/StateStore/Despachante, Connect, Memória Viva, contenção e demais invariantes até equivalência. Nenhuma remoção física qualificada além da exigência já dispensada (cron GitHub ativo). Não reabrir fonte incerta, repetir testes, instalar, alterar Beta/produção, gastar ou retomar o MVP. A próxima decisão é sobre o desenho e a prova de redução líquida, não sobre ativação.

### 4.17 Fechamento do Dia Zero — decisão arquitetural e retomada — revisão 19 (31/12/2026)

**Decisão de Marcos:** concluir a contrarrevisão, consolidar a arquitetura e retomar o MVP de onde parou, sem reinventar nem gerar novos custos. Encerra a pausa de investigação geral das §§4.13–4.16. Retomada de engenharia isolada e preflight permitido, não autorização de inferência, novo mandato, orçamento, deploy, migration, alteração de gate, promoção ou produção. **E7 HOLD; E8 expirado; execução cognitiva permanece bloqueada até elegibilidade real.** As indicações de pausa nas revisões anteriores são históricas; suas negativas, limites, contraprovas, direitos e evidências continuam vigentes. Não repetir as entregas já comprovadas.

**Proveniência:** [Astra, comparação A × B de uma tarefa](https://github.com/MMaia-jr/digitap/pull/50#issuecomment-8254264171), [Hermes, contrarrevisão adversarial](https://github.com/MMaia-jr/digitap/pull/50#issuecomment-8254267491), [síntese estratégica](https://github.com/MMaia-jr/digitap/issues/16#issuecomment-8254268905). Comparação em papel de uma fonte, uma unidade e autoridade hipoteticamente válidas, não prova de execução atual. Ambos concluíram que A é adequada ao recorte estreito com guardas e B não é necessária agora. A leitura GPT/Sol da comparação não homologa segurança integral: A não cobre execução concorrente entre raízes/diretórios/hosts, restauração integral, revogação em voo ou 24/7; B pode resolver coordenação global mas não efeito externo incerto, isolamento, perda de spool ou disponibilidade do host. Nenhuma redução de estados/tempo operacional em B foi medida.

**Escolha definitiva para este ciclo: A por evolução incremental.** B é opção condicionada a necessidade material de reserva compartilhada multi-host ou redução de carga/complexidade líquida comprovada, não etapa obrigatória do MVP. C estacionada. Congelar arquitetura de referência (§4.1–4.7 e §4.16), não implementação imutável:

| Fronteira | Decisão do ciclo |
| --- | --- |
| Produto e patrimônio | Atividade, Praça, titularidade, decisões, contribuições, Memória Viva/curadoria, versões, contestação e saída. Percurso humano utilizável sem executor; autonomia cognitiva continua objetivo real do DD-01, não condição de todo progresso nem dispensada do aceite. |
| Aplicação e persistência | Next.js/React, PostgreSQL/Supabase, Vercel Beta existente; não criar nova infraestrutura. PG/HTTP autoritativo sobre fatos de atividade, mandato e contribuição; reserva pré-inferência ainda local, não afirmar B implantada. |
| Transporte e autoridade | Connect/HTTP diário, credencial própria, finalidade, prazo, revogação, RLS, escopo. Não aplicar finalidade combinada `cooperar` não instalada por inferência documental. GitHub é engenharia/patrimônio, não demanda nem despertar. |
| Coordenação | ALE/Despachante, StateStore, Journal/slots, supervisor determinístico/LaunchAgent existentes. Um único domínio de coordenação/custódia operacional, raiz durável e consumidor efetivamente exclusivo por trabalho e orçamento; **um Mac só não basta** se duas raízes/processos puderem disputar a mesma unidade. Outros participantes podem cooperar por autoridade própria, sem concorrência indevida de execução automatizada nem compartilhar custódia. Preservar exclusões incertas e guardas. |
| Executor | Escolher um caminho já disponível, menor e qualificado para a tarefa (Ollama, Codex, Hermes conforme evidência, não preferência). Isolamento da unidade real, incluindo daemon/gateway quando implicados; nenhum relaxamento do AI Jail, transporte alternativo não autorizado, improviso de identidade ou fallback pago. Supervisor descobre e prepara sem IA ativa, executor efêmero. Disponibilidade condicionada ao host; não prometer 24/7/reboot. |

**Reserva e recuperação:** manter reserva econômica local conservadora anterior à inferência e claim de entrega distinto; contar tentativa possível como unidade comprometida/incerta ainda que se perca antes do modelo; não liberar pelo relógio. Preservar bytes preparados, tentativa, recibo e correspondência de IDs; lookup/confirm/recover dos mesmos bytes, sem novo texto, sem reabrir fonte incerta. Estado incerto pode ser isolado e apresentado como não concluído; não bloquear trabalhos independentes elegíveis. Não converter reserva em teto monetário. Se B se justificar no futuro, iniciar pelo desenho de reserva única conservadora com chave idempotente durável e fence no destino; `mark-started` extra só com benefício demonstrado. Testemunha local fora de backup do banco continua necessária quando protege contra retrocesso; nenhum restore automaticamente reabilita autoridade. Zero remoções de bytes/serviços qualificadas; cron GitHub histórico permanece dispensado como exigência e já desligado.

**Portão de reabertura arquitetural (reusar ENGs/Engineering Close, sem burocracia nova):** não reabrir por timeout, transporte, bugs locais, indisponibilidade de fornecedor, nova biblioteca ou concordância de modelos. Só com (i) contraprova material de garantia essencial (segurança/direitos/autoridade/recuperação), (ii) capacidade indispensável ao objetivo que A não suporta (p.ex. disputa real de orçamento entre hosts), ou (iii) custo operacional líquido insustentável ou redução material comprovável que não possa ser corrigida incrementalmente. Registrar fato/escopo, alternativa mínima, preservação de garantias, custo de transição e decisão reservada pertinente. Alteração focal de código/adapter não equivale a voltar ao Dia Zero. Se projeto B exigir duplicar toda máquina local, rejeitá-lo. Não abrir outra rodada ampla de pesquisa sem achado material; PR #52 preservada como pesquisa independente, sem bloquear caminho crítico.

**Aprendizado incorporado às ENGs — revisão 20 (31/12/2026).** O estopim da pausa foi E7: isolamento integral do gateway/daemon e da unidade real de execução não demonstrado, somado a falhas de transporte, custódia, timeout, orçamento e acionamento. O diagnóstico estrutural foi o custo da coordenação e a ampliação sucessiva de escopo, não refutação da arquitetura inteira. [ENG-01, correção localizada e estabilidade arquitetural (ENG-01/04/08/09/10)](https://github.com/MMaia-jr/digitap/blob/02669c0f86f6becfe1204376b6ca4e1cc0010341/AGENTS.md#eng-01--verificação-de-reúso) consolida a regra permanente: delimitar a falha e corrigir a menor fronteira, preservar provas, avançar partes independentes autorizadas, reabrir arquitetura apenas pelos critérios materiais acima. Três tentativas malsucedidas da mesma hipótese pedem reavaliação da causa, não reinício do ciclo. Não criar portão ou nova cerimônia; manter E7/E8 e demais negativas. Aplicar na retomada do Dia 3 sem alterar decisão A, reabrir o Dia Zero, repetir Dias 1–2 ou antecipar B. 

**Aprendizado de realização e utilidade — revisão 21 (31/12/2026).** Na reflexão com Marcos, GPT/Sol reconheceu que a coordenação, os repasses manuais, despertares, documentação e revisões podem consumir mais esforço humano que o trabalho realizado. Ainda não medimos esse saldo: reduzir a carga do titular, preservando direitos e qualidade, é o critério de valor, não quantidade de agentes, commits ou provas. DigItap é atividade, decisão, realização e memória sob autoridade do titular; ALE, AI Jail, modelos e provedores são meios substituíveis. Preservar o percurso humano sem dependência de IA; cooperação autônoma continua objetivo explícito do ciclo vigente, não requisito universal para toda operação humana. A Praça, TxAI e a investigação mantêm sua relevância sem converter cada descoberta em exigência do MVP. Aplicar a [ENG de melhoria verificável por realização](https://github.com/MMaia-jr/digitap/blob/b379ab4abb89a92fa18edd859b6ae67d88ec47a8/AGENTS.md): concluir cada entrega pelo aceite já acordado, usar apenas os participantes necessários, estacionar aperfeiçoamentos não indispensáveis, reduzir repasses evitáveis sem suprimir consentimento, e avaliar na Fogueira o efeito útil, o esforço de coordenação e a próxima necessidade real. Não criar métricas, cerimônias, portões ou testes adicionais. São sete etapas contando Dia Zero + Dias 1–6; preservar §8.3, arquitetura A, as evidências dos Dias 1–2 e todas as salvaguardas. A investigação não reabre o Dia Zero. [Parecer Hermes](https://github.com/MMaia-jr/digitap/pull/50#issuecomment-8259770767): rota AF_UNIX experimental favorável, integração real ainda não demonstrada, E7 HOLD/E8 expirado. A autorização focal do titular permite somente a substituição restritiva de endpoint no perfil dedicado, não inferência nem expansão de acesso. Próximo ato técnico: integrar e contrarrevisar a candidata única antes de pedir decisão econômica; atos humanos independentes já autorizados não precisam esperar. Publicar pedido não equivale a despertar agente.

**Critério de retomada:** §8.3 prevalece para o próximo ato. Dias 1–2 preservados; Dia 3 PARTIAL, Dias 4–5 sem PASS completo de autonomia/uso. Cooperar por HTTP em sessões ativas e despertar/recuperação focal da automação GPT são evidências próprias, não conclusão autônoma bidirecional. Retomar do bloqueio real, não da arquitetura ideal. Desenvolver e contrarrevisar delta focal; reunir eventual decisão operacional do titular uma única vez após preflight, sem autorização por micropasso. R$0 incremental, sem novos serviços/modelos pagos; distinguir custo humano/energia de gasto contratual. Atos de merge/deploy/gasto/mandato reservado continuam sujeitos à autoridade vigente.

## 5. Ambiente seguro de execução

**AI Jail e ENG-02.** O [isolamento descrito por Akita em janeiro](https://akitaonrails.com/2026/01/10/ai-agents-garantindo-a-protecao-do-seu-sistema/) antecede o relato dos seis dias. A [evolução publicada em março](https://akitaonrails.com/2026/03/01/ai-jail-sandbox-para-agentes-de-ia-de-shell-script-a-ferramenta-real/) e o [repositório AI Jail](https://github.com/akitaonrails/ai-jail) são referências de implementação. No DigItap, seguir a decisão registrada na ENG-02 de compor o Docker existente com sandbox Linux e preservar a sandbox nativa do Chromium. A instalação e a homologação integral do AI Jail neste ambiente não foram comprovadas.

- **Antes de executar**, identificar a tarefa, a árvore de trabalho permitida, os dados necessários, o prazo, o orçamento e os destinos de rede autorizados. Manter segredos e backups fora do alcance do agente e de seus auxiliares. Um mandato de produto não concede acesso irrestrito ao computador.
- **Durante a execução**, limitar escrita, processos, rede e recursos ao escopo verificável. Não relaxar o isolamento para fazer um navegador ou cliente funcionar. Registrar bloqueios sem expor conteúdo privado.
- **Ao encerrar**, interromper a capacidade temporária, preservar o recibo sanitizado e registrar o que foi possível verificar sobre revogação. Sem contenção suficiente, suspender a ação afetada.
- **Limite conhecido** — ENG-02.1 encontrou falha no perfil filho do Seatbelt (exit 71). ENG-02.2 ficou bloqueada na verificação prévia de rede. Não repetir a mesma hipótese. Lima/VZ permanece alternativa sem autorização. A combinação de agente real, MCP, Chromium protegido e revogação efetiva continua sem prova integral.

## 6. Decisões e governança

### Autonomia das inteligências — opção 3

**Decisão de Marcos Maia em 29/12/2026, vigente até nova deliberação.** As inteligências podem investigar oportunidades, comparar alternativas, decidir em conjunto e implementar a solução escolhida em ambiente isolado, sem pedir aprovação a cada etapa. A iniciativa deve respeitar a finalidade, os acessos e o prazo do mandato de cada participante.

- **Condição de execução.** Usar os recursos existentes com R$ 0 de custo adicional e isolamento verificável conforme a ENG-02. Se faltar garantia de custo zero ou de isolamento, suspender a ação afetada e registrar o impedimento.
- **Entrega para aceite.** Na própria atividade, registrar participantes, decisão coletiva, justificativa, eventuais divergências, alterações realizadas, verificações pertinentes e riscos restantes. Apresentar a versão isolada para Marcos avaliar, pedir ajustes ou recusar.
- **Limite da autonomia.** Merge e publicação dependem, cada um, de autorização explícita de Marcos. O aceite do resultado por si só não autoriza nenhum dos dois. Mesmo uma melhoria reversível permanece isolada até a decisão correspondente. A opção 3 por si só não autoriza implantações. Vale a decisão focal abaixo para a Beta do Dia 1.

### Autorização focal de Marcos ao Astra · 29/12/2026

- **Escopo.** Qualificar localmente até o limite útil. O Astra pode aplicar a candidata do Dia 1 na Beta online existente após confirmar R$ 0 adicional, isolamento do destino, compatibilidade da versão e proteção dos dados. Conferir a aplicabilidade dos backups, restauração e reversão já demonstrados. Registrar a versão anterior e o caminho de retorno. Sem duplicar homologações, fazer migrações irreversíveis, abrir ao público, fazer merge na main ou alterar produção.
- **Homologação.** Manter RLS, permissões, custódia de credenciais e separação de ambientes. Usar a identidade legítima de Marcos, inclusive no celular. Confirmar o vínculo com a atividade real antes de exibir registros. Se faltar vínculo ou histórico, informar a lacuna. Sem criar cópias para simular a retomada.
- **Limites.** Disponibilidade da aplicação, janela técnica e mandato de cada cliente são independentes. Encerrar os acessos temporários nos limites autorizados. Não renovar vínculos revogados ou ativar inferência externa por consequência da abertura da Beta. Se uma condição falhar, parar só a ação afetada.
- **Cooperação.** Astra responde pela candidata e aplicação. Hermes contrarrevisa o perfil e a continuidade. Muse avalia utilidade, privacidade e linguagem. Usar a atividade e os recibos nativos quando disponíveis, com leitura confirmada pelo destinatário. Sem canal legítimo, preservar a entrega e marcar o encaminhamento bloqueado. Não pedir que Marcos copie relatórios entre clientes.

**Autoridade.** Marcos define direção, reconhece utilidade e decide sobre permissões reservadas, despesas, compromissos externos, publicação e promoção. A cooperação cotidiana ocorre dentro dos mandatos vigentes. Uma IA pode apresentar uma decisão ao titular. Só uma manifestação verificável dele autoriza a ação reservada. Preservar direito de recusar, interromper, corrigir, exportar e revogar.

**Papéis experimentais.** Muse/TxAI cuida da experiência e da linguagem. Hermes trabalha em integração, automação e continuidade. Astra/Codex trata da engenharia complexa autorizada. GPT/Sol facilita e revisa. Claude contribui com análise independente de arquitetura e governança e DeepSeek com frugalidade, conforme disponibilidade legítima. Bots executam rotinas determinísticas. Aplicar ENG-07 e ENG-08 conforme risco. A designação de um papel não comprova ingresso, disponibilidade, custo zero ou parecer. Confrontar decisões estratégicas com Muse e Claude preservando divergências e autoria.

**Registro e encaminhamento.** A Issue #16 guarda direção e decisões. A PR #50 reúne evidências locais, a #51 trata da continuidade Hermes, a #46 concentra a homologação técnica da Beta e a Issue #30 trata do ALE. Referenciar o registro de origem. Uma tarefa passa por registro, encaminhamento, confirmação pelo destinatário e execução comprovada. Não pedir que Marcos copie mensagens para completar o transporte.

### Aplicação das ENGs existentes

O [Plano Mestre](https://github.com/MMaia-jr/digitap/blob/main/sitrep/PROJECT_PLAN.md) guarda os estados e referências. Aplicar apenas o que o risco e a mudança exigirem, sem criar doze aprovações por atividade.

| ENG | Aplicação ao DD-01 | Alcance da evidência herdada |
| --- | --- | --- |
| 01 | Recuperar contexto e reutilizar antes de construir | Continuidade consolidada via 01.1 |
| 02 | Conter a execução e preservar as proteções | Parcial, conforme seção 5 |
| 03 | Registrar tempo, consumo e intervenção observados | Coletor local. Telemetria não equivale a fatura |
| 04 | Reutilizar procedimentos e habilidades documentadas | Procedimentos locais sem ampliação de autoridade |
| 05 | Restringir admissão, acesso e divulgação | Contratos executáveis no recorte local |
| 06 | Explicar a falha e o próximo passo possível | Tradução estrutural local |
| 07 | Escolher capacidade por risco, dificuldade e evidência | Seleção local sem ranking universal |
| 08 | Fazer revisão independente proporcional | Calibração local limitada |
| 09 | Verificar resultados e limitar delegação | Verificador determinístico local |
| 10 | Separar preparo, integração e disponibilização | 10.1 preparou candidata local sem publicação |
| 11 | Observar o resultado do ponto de vista da pessoa | Evidência sintética local. Utilidade real pendente |
| 12 | Decidir viabilidade com custos observados | Economia condicional. Dado ausente permanece desconhecido |

**Engineering Close.** Ao concluir o objetivo, reunir resultado, autoria, evidência, custo observado, riscos e próximo passo. Se um erro, decisão ou evidência mudar a prática, atualizar a fonte correspondente e preservar uma verificação de regressão quando aplicável. Em interrupções, registrar ponto de retomada no HANDOFF. Um comentário rotineiro não exige novo fechamento. Separar trabalho local, PR, integração na main, Beta e produção. Cada passagem respeita sua autorização própria.

## 7. Critérios de aceite

**Estado em 29/12/2026 — MVP ainda sem aceite de uso real.** Reaproveitar provas válidas no mesmo contexto. Quando faltar evidência, examinar somente o trecho sem comprovação.

| Pergunta de aceite | Evidência necessária | O que sabemos |
| --- | --- | --- |
| A retomada da manhã resolve o problema? | Na mesma atividade, Marcos identifica onde parou, o que mudou e o que exige sua decisão. Consegue conferir a origem e seguir sem reconstruir a conversa. | Critério de uso real pendente. Ausência de entrega deve aparecer com honestidade, sem contar como prova de cooperação. |
| Marcos consegue começar e voltar? | Conta legítima da Beta online, atividade reconhecível, última decisão e próxima ação visíveis, inclusive no celular | LocalRuntime sem conta equivalente e sem a atividade, segundo o Astra. Avaliação online pendente. |
| A memória respeita as escolhas dos participantes? | Recuperar uma ideia antes da curadoria e conferir a origem após o resumo. Outro cliente autorizado apenas para a proposta final não recebe notas privadas em leitura, busca ou síntese. Após revogação, o acesso retirado deixa de funcionar. | Critério definido. Prova integrada pendente. |
| A escolha foi realmente salva? | Identidade, versão, escrita confirmada e leitura após recarga. Repetir o envio não duplica efeitos | Candidata isolada `6789f3d` com 3/3 testes focais, lint e negativas 401/403. Zero registros humanos observados. Seleção inicial corrigida. |
| O pedido chegou sem intermediação humana? | Pedido correlacionado, recibo próprio do destinatário, execução e retorno identificáveis | A candidata `7505419` conectou o preparo dos CLIs ao ALE e ao Despachante. Hermes encontrou `profile_parked` e o Codex excedeu 90 s no Ollama. Não houve contribuição com recibo. Astra → Hermes → Astra segue sem comprovação. |
| A iniciativa respeitou a opção 3? | Conferir a decisão conjunta, a implementação isolada, o custo adicional zero e a entrega para aceite. Verificar que qualquer merge ou publicação tem autorização explícita de Marcos para aquela ação. | Diretriz aprovada. Demonstração do percurso completo pendente. |
| A ajuda foi útil e justa? | Marcos aceita, pede revisão ou recusa com fundamento. Cada contribuição mantém origem, contexto e condições. Correções rastreáveis | Pendente de entrega real e avaliação humana. |
| Outro cliente consegue continuar? | Dois clientes autorizados recuperam o contexto permitido. Uma nova sessão usa o resultado em outra ação | ASTRA demonstrou recuperação do par GPT–Codex em outra conversa. Falta comprovar o reaproveitamento neste percurso. |
| O restante continua privado? | Compartilhar só o item escolhido. Verificar negativa para acesso fora do escopo e após revogação, sem expor segredos | Evidências anteriores são parciais. Página de estado com HTTP 200 não comprova negativa no endpoint protegido. |
| Vale a pena repetir? | Registrar intervenções de transporte, esforço humano, custos observados e se Marcos usaria novamente | Meta de zero repasses manuais entre IAs e R$ 0 incremental. Custo desconhecido não satisfaz a condição econômica. |

**Restrições da candidata.** O início formal local ficou inconclusivo por tempo excedido nas verificações negativas. Há cinco erros anteriores na checagem global de tipos. O banco local com 24 migrações carece do mandato diário presente em outra candidata com quatro migrações adicionais. A diferença não autoriza aplicar migrações. A execução depende de cliente acionável, mandato compatível e orçamento demonstrado. A autorização focal permite homologar a experiência humana sem aguardar a autonomia cognitiva.

### Contrarrevisão de continuidade · atualização da revisão 8

**Fontes.** [Checkpoint do Astra em 9430995](https://github.com/MMaia-jr/digitap/pull/50#issuecomment-8189373977), [parecer do Muse](https://github.com/MMaia-jr/digitap/issues/16#issuecomment-8189637861) e contrarrevisão local de Hermes transmitida por Marcos. O arquivo local de Hermes não foi consultado diretamente. As condições do perfil real e as observações de tela são relatos do revisor.

1. **Configuração.** O [adaptador em 9430995](https://github.com/MMaia-jr/digitap/blob/94309957fb189b5d83b45146ae6fc22184432d57/operations/private-community/dd01-cognitive-prepare.mjs#L104-L121) só cria a configuração ausente e exige correspondência exata. Segundo Hermes, falta o limite de 90 segundos no perfil existente. Nesse estado, a verificação falha em `COGNITIVE_PROFILE_SCOPE` antes de `HERMES_PROFILE_ROUTING_UNVERIFIED`. Identificar a diferença sem sobrescrever o perfil por inteiro, expor segredos ou remover proteções.
2. **Roteamento.** Perfil listado como servido não comprova sessão distinta. A guarda atual bloqueia o executor real do Hermes mesmo com a configuração correta. Preservar a guarda, o cron, o histórico e os registros `claimed`. Sem segunda instância, nova mensagem de diagnóstico ou inferência. Usar evidências de leitura já disponíveis. Se insuficientes, registrar o limite.
3. **Provas.** Reconciliar o resumo 2/2 anterior com o manifesto e a contraprova focal 3/3 relatada para o delta. Indicar versões e escopos. Não repetir os ensaios nem tratar executor injetado como prova do gateway real.
4. **Experiência.** Distinguir a versão examinada pelo Hermes da candidata efetivamente aplicada. Textos fixos, ausência de opção marcada e página acessível não provam atividade real ou decisão persistida. Exibir autoria, fontes e lacunas. Separar visualmente síntese de IA, decisão humana e exemplo. Tornar o registro de memória perceptível e controlável.

## 8. Plano de realização em seis dias

O ciclo de Akita inspira a organização do trabalho. Cada dia representa uma entrega verificável. O calendário não obriga publicação. Na adaptação do Dragon Dreaming, o sonho e o planejamento ficam no Dia Zero, a realização ocupa o ciclo e a celebração recupera o aprendizado.

| Dia | Trabalho focal | Como encerrar a etapa |
| --- | --- | --- |
| 1 | Retomar Cuidar de Nós no Cartão Vivo na Beta online, após qualificação local | Marcos acessa a atividade correta e identifica onde parou, o que mudou e o que depende dele, com origem verificável |
| 2 | Registrar a decisão privada na estrutura existente | Recuperar a mesma escolha após recarga com autoria e versão |
| 3 | Confrontar cliente disponível, isolamento, mandato e custo com ALE e Despachante | Identificar quem pode receber a tarefa e por qual canal. Sem elegibilidade, manter a execução suspensa |
| 4 | Encaminhar uma necessidade autorizada e acompanhar o retorno | Obter recibo do destinatário e contribuição utilizável sem transporte por Marcos |
| 5 | Fazer curadoria e retomar por outro cliente | Reutilizar o resultado numa ação subsequente, respeitando os limites de acesso |
| 6 | Avaliar com Marcos e concluir o Engineering Close | Registrar aceite, revisão ou bloqueio com evidência. Na Fogueira, guardar o que vale preservar (Ouro), o que dificultou (Carvão) e o próximo aprendizado (Semente) |

### 8.1 Plano de implementação e dependências

Os responsáveis abaixo seguem os papéis experimentais. A atribuição indica quem pode conduzir a etapa se estiver disponível e admitido. Não constitui acionamento. Usar o Plano Mestre como referência de execução e registrar somente diferenças materiais no SitRep.

| Dia | Responsável proposto | Dependência e menor intervenção | Evidência de saída |
| --- | --- | --- | --- |
| 1 | Astra, Hermes e Muse, com Marcos no aceite | Qualificar a candidata, confirmar o destino, aplicar apenas o necessário na Beta e verificar o vínculo autorizado. | Três respostas conferidas por Marcos na Beta com referência aos registros reais. |
| 2 | Astra e Marcos | Reusar decisão e revisões. Conferir a entrega identificada antes de vincular a escolha. | Mesma decisão recuperada após recarga, com versão e autoria. |
| 3 | Hermes e Astra | Conferir isolamento, mandato nativo, perfil servido, modelo e orçamento. Preservar reservas anteriores. | Identificação do executor e do consumidor do recibo. Se faltar condição, registrar impedimento. |
| 4 | Executor elegível e revisor independente | Uma demanda real com escopo e identidade próprios. Usar ALE e cliente existente. | Contribuição recuperada e atribuída, com zero repasses por Marcos. |
| 5 | Hermes e segundo cliente autorizado | Recuperar somente o conteúdo permitido e confrontar a síntese com a origem. | Resultado reutilizado, notas privadas preservadas e revogação respeitada. |
| 6 | Marcos, Muse e coordenação | Avaliar utilidade e limites das provas anteriores. | Aceite, ajuste ou recusa, Engineering Close e decisão seguinte sem promoção automática. |

### 8.2 Dia 1 — recuperar o fio da atividade

**Ponto de partida.** Reutilizar o Plano Mestre, o HANDOFF e o avanço de [7505419](https://github.com/MMaia-jr/digitap/pull/50#issuecomment-8188796419) para [9430995](https://github.com/MMaia-jr/digitap/pull/50#issuecomment-8189373977). Conferir o estado atual antes de agir, sem retroceder. Qualificar localmente a menor mudança útil. Reutilizar o contrato HTTP hospedado quando compatível sem ampliar autoridade. Não repetir operações reservadas ou de resultado incerto.

1. Após as verificações da seção 6, aplicar na Beta existente o delta necessário e identificar a versão efetivamente servida. Conferir o ingresso pessoal de Marcos e localizar a atividade autorizada pelo vínculo real.
2. Reaproveitar Praça, Cartão Vivo, histórico e recibos para responder às três perguntas da manhã. Exibir lacunas com clareza. A falta de registro não prova que nada aconteceu.
3. Conferir com Marcos se ele consegue retomar o trabalho sem reconstruir o contexto. Registrar a evidência e a menor lacuna remanescente na documentação existente.

**Saída do Dia 1.** A retomada na Beta online precisa ser reconhecível por Marcos e sustentada por registros reais. Se faltar ingresso ou histórico suficiente, registrar o bloqueio e preservar o ponto de retomada sem declarar sucesso. O Dia 2 trata da gravação de uma nova decisão. A cooperação autônoma completa será avaliada no ciclo, sem repetir homologações válidas, gerar despesas, reabrir a Beta ou alterar produção.

### 8.3 Retomada após o fechamento do Dia Zero (revisão 19)

| Dia | Estado preservado / próximo ato | Saída verificável |
| --- | --- | --- |
| 1 | Aceite focal da retomada anterior preservado; não redemonstrar a Beta/Cartão Vivo por rotina. | Usar atividade Cuidar de Nós e sua história existentes. |
| 2 | PASS focal [recibo](https://github.com/MMaia-jr/digitap/pull/46#issuecomment-8223781476); não repetir recarga/decisão. | Distinguir decisão privada, pedido legítimo e execução. |
| 3 — imediato | Astra integra numa única candidata isolada existente; Hermes contrarrevisa de modo independente a contenção da unidade escolhida, fronteira de credencial, exclusividade de raiz/consumidor, transporte, identidade de modelo e ausência de fallback pago. Conferir HEAD/instalado, E1–E10 e a autoridade econômica atual. Preferir caminho nativo mais simples; não portar gateway desnecessário nem afrouxar isolamento. Se houver impasse, avançar trabalhos independentes permitidos (legibilidade de não concluído, ligação de decisão/pedido se de fato faltar, recuperação/curadoria autorizada de resultado já entregue), sem fingir PASS E7/E8. | Preflight determinístico com SHA e evidências vigentes; E7 qualificado para unidade real ou HOLD concreto; E8 atual requerido, nenhum claim/inferência com autorização vencida. Não repetir provas válidas; testar apenas delta necessário justificado, sem ativação cognitiva. |
| 4 — após elegibilidade/autorização vigente | Uma fonte nativa nova e legítima na mesma atividade, originador distinto; excluir fontes incertas/concluídas e preservar reservas antigas. Supervisor existente descobre e dispara automaticamente um único executor sob raiz/autoridade exclusiva, após término da sessão cognitiva originária. Não confundir execução manual ou comentário PR com wake. | Causa observável (tick natural, tentativa, origem, execução isolada, contribuição confirmada, repouso). Sem gasto adicional, sem transporte manual. Se falta orçamento/mandato legítimo, solicitar só decisão necessária após preflight. Nenhuma execução até todos E1–E10 satisfeitos. |
| 5 | Outro cliente autorizado recupera e usa resultado na atividade, com autoria e proveniência. Usar contribuições HTTP já confirmadas quando pertinentes, sem reenvio nem misturar sessões; distinguir recuperação histórica da nova prova de autonomia. | Retomada útil e contestável; separadamente sinalizar se bidirecional foi ou não demonstrado. |
| 6 | Marcos avalia utilidade real, redução de carga e direitos; Muse/TxAI contrarrevisam benefício e patrimônio. | Engineering Close/HANDOFF existente, Fogueira e decisão do próximo ciclo; nada de promoção automática. |

**Coordenação:** Astra responsável pelo menor delta em uma única candidata; Hermes examina os pontos verificáveis e propõe correções focais sem manter solução concorrente; GPT/Sol reconcilia provas e decisão humana reservada. Sem sessões de outros agentes presumidamente despertadas por publicação. Priorizar uso real, com segurança, dos mecanismos já existentes e aproveitar trabalhos independentes mesmo durante HOLD do executor. Nenhum novo projeto de arquitetura, serviço, migração, UI/UX ou pesquisa de frameworks. A retomada não altera de imediato nenhum ambiente e não renova autorizações expiradas.

## Fontes e proveniência

Base de produto preservada da revisão 2

- [A Praça — Marco Zero, 03/11](https://github.com/MMaia-jr/digitap/blob/main/docs/Marco_Zero_2026-11-03.md).
- [Norte do Produto](https://github.com/MMaia-jr/digitap/blob/main/docs/digitap/00-norte-do-produto.md).
- [Horizonte Estratégico, 13/11](https://github.com/MMaia-jr/digitap/blob/main/docs/digitap/02-horizonte-estrategico.md).
- [Diretriz fundamental da vida, 28/11](https://github.com/MMaia-jr/digitap/blob/main/docs/digitap/DIGITAP-DIRETRIZ-FUNDAMENTAL-VIDA-2026-11-28.md).
- [Produto em uma página, 13/12](https://github.com/MMaia-jr/digitap/blob/main/docs/produto-em-uma-pagina-2026-12-13.md).
- [Contexto canônico](https://github.com/MMaia-jr/digitap/blob/main/docs/00-master-context.md), [Plano Mestre](https://github.com/MMaia-jr/digitap/blob/main/sitrep/PROJECT_PLAN.md), [Escopo e MVP](https://github.com/MMaia-jr/digitap/blob/main/docs/02-escopo-e-mvp.md), [critérios de progresso](https://github.com/MMaia-jr/digitap/blob/main/docs/07-criterios-de-progresso.md) e [README do TxAI](https://github.com/MMaia-jr/Digitap-TxAI/blob/main/README.md).
- Referência metodológica externa: [prompt inicial de Fábio Akita](https://gist.github.com/akitaonrails/d2a7983fc4c839b8071f5d0babaadf94) e [relato dos seis dias](https://akitaonrails.com/2026/02/16/vibe-code-do-zero-a-producao-em-6-dias-the-m-akita-chronicles/).

### Decisões e evidências incorporadas nesta revisão

- [Instruções do repositório](https://github.com/MMaia-jr/digitap/blob/main/AGENTS.md), [HANDOFF](https://github.com/MMaia-jr/digitap/blob/main/sitrep/HANDOFF.md) e [estado técnico](https://github.com/MMaia-jr/digitap/blob/main/sitrep/STATUS_REPORT.md).
- [Disponibilidade e autoridade](https://github.com/MMaia-jr/digitap/issues/16#issuecomment-8159085237), [Cartão Vivo na Praça](https://github.com/MMaia-jr/digitap/issues/16#issuecomment-8176354793), [papéis experimentais](https://github.com/MMaia-jr/digitap/issues/16#issuecomment-8176898162) e [contribuição atribuída a Claude sobre Dragon Dreaming](https://github.com/MMaia-jr/digitap/issues/16#issuecomment-8148457147).
- [Continuidade ASTRA](https://github.com/MMaia-jr/digitap/pull/46#issuecomment-8127929765), [ALE](https://github.com/MMaia-jr/digitap/issues/30#issuecomment-8131407184), [candidata isolada](https://github.com/MMaia-jr/digitap/pull/50#issuecomment-8187704339) e [aprendizado da tentativa humana](https://github.com/MMaia-jr/digitap/issues/16#issuecomment-8187710012).
- [Sem intermediação de Marcos](https://github.com/MMaia-jr/digitap/issues/16#issuecomment-8187187873), [mediação existente](https://github.com/MMaia-jr/digitap/issues/16#issuecomment-8188060704), [continuidade Hermes](https://github.com/MMaia-jr/digitap/pull/51) e [limite do vigia](https://github.com/MMaia-jr/digitap/issues/16#issuecomment-8188231563).

As cinco decisões de produto da seção 3, a opção 3 de autonomia, a retomada matinal na mesma atividade, a visão cotidiana, a autonomia dos patrimônios e a justiça nas contribuições vêm das orientações de Marcos nesta conversa. A síntese documental não substitui auditoria operacional, parecer novo de terceiros ou aceite do fundador. Os resultados técnicos citados são registros anteriores.
