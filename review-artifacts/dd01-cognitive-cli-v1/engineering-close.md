# Engineering Close — DD-01 CLIs cognitivos locais (29/12/2026)

**Classificação: PARTIAL / ciclo Astra → Hermes → Astra não demonstrado.** Base `6789f3d47ff4b09e38bc935d6dbfd714ba6160ec`. Beta e produção permaneceram intocadas. Autoridade HTTP, mandatos e tarefas do ensaio eram sintéticos; os executáveis Codex/Hermes e o servidor Ollama eram reais, locais e já instalados.

## Incremento

- O `coop-dd01-tick.mjs` pode enviar o recibo e a intenção por stdin ao `prepareCommand`, evitando texto da tarefa em argv.
- `dd01-cognitive-prepare.mjs` liga esse ponto aos CLIs Codex/Hermes com modelo local explícito, perfil separado, limite de duas ativações no `StateStore` existente, orçamento por participante/mandato, claim antes da inferência, resultado privado e retorno idempotente. Falha ou morte entre claim e resultado preserva incerteza e proíbe reinferência. Nenhum bearer/cookie entra no prompt ou no Journal.
- A fixture HTTP existente ganhou apenas parâmetros de identidade e texto para a contraprova local. O roteiro manual reutiliza o tick, dispatcher, cliente HTTP Python, Journal e servidor de teste; não é outro vigia nem prova de autoridade real.

## Provas e limites

- `node --test tests/auth/dd01-cognitive-prepare.test.mjs`: **2/2 PASS**. Identidades/mandatos sintéticos diferentes, duas ativações máximas, mesmo resultado recuperado sem nova chamada, estado incerto não reenviado e divergência de mandato negada. O executor desses dois testes é função injetada; **não é IA**.
- ESLint focal, `node --check` e `git diff --check`: PASS. Baterias anteriores preservadas sem repetição.
- Execução manual com transporte HTTP de fixture: ingressos, list/read e seleção chegaram ao `prepareCommand` sem Marcos. Falhas de formato de declaração e de tempo foram corrigidas antes de qualquer chamada cognitiva. Três inicializações Hermes posteriores falharam antes da inferência: opção `--run-budget` não suportada no caminho gateway; perfil sem `model.provider`; perfil isolado marcado `profile_parked` pelo gateway existente. O último erro é bloqueio material da interface Hermes atual. Logs do Ollama nesse percurso mostram apenas GET `/api/tags`, sem POST de inferência. O Journal preservou `claimed`; não houve reenvio dessa operação.
- Uma ativação Codex `--oss --local-provider ollama` alcançou o Ollama em `127.0.0.1:11434`. A chamada `/v1/responses` durou cerca de 80 s e terminou HTTP 500 após o timeout do cliente; o log local registrou 2.560 tokens processados na tarefa. Não houve `turn.completed`, texto final, POST de contribuição ou recibo do DigItap. O Journal preservou `claimed` e a retomada deve permanecer bloqueada, sem reinferência automática.
- Recibos locais sanitizados: Hermes claim `2026-12-29T14:21:49.334Z`, CLI exit 1 (`profile_parked`), resultado do tick `ERROR`; Codex claim `2026-12-29T14:24:10.712Z`, CLI `ETIMEDOUT`/tick exit 1, resultado `ERROR`. Ambos têm `entryId=null`; não houve escrita cooperativa incerta, apenas **resultado cognitivo incerto**. As evidências privadas do fixture ficam fora do Git; o manifesto fixa os bytes publicáveis.
- Intervenções de Marcos para transportar mensagens durante o ensaio: **zero**. O roteiro foi iniciado por este executor; **despertar autônomo não demonstrado**. Tempo humano, consumo de cota Codex, eletricidade e custo total medido: **null**. Nenhuma API paga ou fallback pago foi acionado; despesa adicional contratada: R$0.

## Aprendizado e próxima ação

ENG-01: o elo cognitivo podia ser conectado ao `prepareCommand` e ao `StateStore`, sem outro motor ou cliente HTTP. ENG-12: claim e orçamento precisam preceder a inferência; estado incerto exige reconciliação, nunca nova chamada automática. A ajuda do CLI comprova sintaxe, não disponibilidade do perfil no gateway nem latência aceitável do modelo local. O reúso de tick/dispatcher/Journal foi demonstrado localmente; a cooperação cognitiva bilateral, não.

**Próximo ato legítimo:** Hermes, como responsável por sua interface, identificar uma forma isolada e acessível de usar o gateway já instalado sem modificar o cron privado nem abrir serviço redundante. Depois, qualificar preflight sem inferência e ajustar o limite de execução ou modelo local com orçamento explícito. Somente então executar uma nova tarefa sob autoridade local legítima; a fixture não supre mandato real. Os estados `claimed` deste ensaio permanecem evidência, não devem ser retomados com reenvio. Sem Beta, deploy, merge ou migration hospedada.

## Adendo focal — roteamento do perfil Hermes

Hermes relatou que `hermes -p <perfil> gateway start` reconhece o perfil no host gateway, mas `chat` caiu na sessão default e a ampliou em seis mensagens; esse efeito na sessão default é evidência relatada por Hermes, não reproduzida aqui. Nossa própria execução havia recebido `profile_parked` antes de alcançar o modelo. A interface instalada também rejeitou `--run-budget` no caminho gateway.

No adaptador, removi a flag rejeitada, acrescentei `--in <diretório>` e fixei `agent.run_budget_seconds: 90` na configuração privada do perfil. A chamada Hermes real agora falha de modo fechado com `HERMES_PROFILE_ROUTING_UNVERIFIED` **antes do claim**, até existir prova de sessão isolada. Contraprova nova: recusa e Journal `seq=0`, sem inferência; 3/3 testes focais PASS, lint/diff PASS. Nenhum gateway, cron ou sessão Hermes foi alterado nesta correção. Não apagar as seis mensagens relatadas nem iniciar gateway standalone sem autorização própria; preservar o histórico e corrigir o roteamento existente primeiro.
