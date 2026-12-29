<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## Arquivos do ChatGPT

- Os arquivos baixados pelo fundador através do ChatGPT ficam em `~/Downloads/`.

## Continuidade e melhoria da execução

- Inicie pela fotografia operacional em `sitrep/STATUS_REPORT.md` e pelo `sitrep/HANDOFF.md`, quando existente. Confira Git; leia decisões duráveis no contexto canônico e evidências apenas nas operações pertinentes. Histórico não concede autorização vigente.
- Antes de delegar, confira worktrees, alterações pendentes e conflitos de arquivos; delimite os arquivos de escrita. Revisores independentes recebem a tarefa e referências, sem conclusões antecipadas; não criam subagentes recursivos. Compartilhe caminhos, evitando reproduzir históricos completos.
- Em experimentos de recuperação, não consulte oráculos, comparações ou respostas de outros revisores antes de concluir sua própria recuperação; registre as fontes efetivamente lidas.
- Após três tentativas malsucedidas da mesma hipótese de correção, pare a repetição, registre as tentativas e reavalie a causa. Converta falhas recorrentes em melhorias verificáveis; reutilize instrumentos existentes antes de criar outros.
- Registre decisões autônomas relevantes, fundamento e consequências possíveis. Vincule evidências ao SHA e, para alterações ainda não commitadas, aos hashes efetivamente testados. Preserve FAIL, BLOCKED e INCONCLUSIVE; não transforme ausência de medida em zero.
- Antes de interromper, encerrar ou transferir trabalho, atualize o checkpoint operacional no SitRep: missão, autorização, estado local/oficial, evidências, bloqueios e próxima ação. Modelo, tokens, custo e duração desconhecidos ficam `null`, sem estimativas inventadas.
- Antes de remover qualquer worktree, inspecione suas alterações não commitadas e preserve trabalho existente. Não faça limpeza por aparente obsolescência.

## Curadoria e reúso do patrimônio

- Antes de propor nova memória, resumo, relatório, índice ou pacote, consulte a fonte canônica e as memórias autorizadas efetivamente acessíveis; acesso indisponível não significa ausência. Compare o significado e a duplicação semântica, mesmo com títulos ou `sourceKey` diferentes. Se faltar uma fonte indispensável, registre INCONCLUSIVO quanto à novidade, sem criar candidata por incerteza. Se equivalente em fonte durável e recuperável, reutilize com referência e versão/SHA, sem novo registro; se houver aprendizado material novo, inclusive em contexto temporário, proponha uma única candidata com autoria, estado (fato, hipótese, decisão humana ou realização), evidências, limites e destino. Sem novidade, declare "nenhuma nova memória necessária". Escrita/importação exigem autorização e revisão humanas; nenhuma fixture MCP concede acesso privado.

## Aprendizagem entre worktrees e uso proporcional das ENG-01–12

- **Toda nova worktree e toda sessão**, inclusive nas sessões de continuidade do Codex, deve recuperar antes de implementar: Git/HEAD/alterações, Status/Handoff vigentes, autorização e decisões relevantes, bloqueios ainda válidos e a aprendizagem aplicável registrada nas operações/recibos anteriores. Consultar localmente o que existir e as fontes compartilhadas realmente acessíveis; distinguir a fonte local do GitHub. A leitura seletiva é obrigatória; nunca executar uma auditoria histórica inteira por rotina.
- **Usar ENG-01–12 como repertório de trabalho, não como checklist cego**: no início do incremento, selecionar explicitamente controles pertinentes com fonte/contrato e motivo; no encerramento, declarar aplicados, não pertinentes e bloqueados. Não executar todas as ENGs indiscriminadamente, nem proclamar uma ENG utilizada só por citá-la. Reaproveitar teste, script, skill, gate e evidência já existentes.
- **Uma tentativa interrompida também produz memória.** Mesmo sem commit, registrar o aprendizado na fonte local autorizada da missão, ou na resposta se a escrita não estiver autorizada: hipótese/objetivo, erro ou descoberta, condição que o reproduz, comandos/recursos relevantes sem segredos, resultado (FAIL, BLOCKED, INCONCLUSIVE ou PASS), o que evitar repetir, solução tentada e próxima verificação. Para falha recorrente, transformar o aprendizado em prevenção executável (regressão, guard, contrato ou decisão rastreável) no próximo incremento autorizado, sem criar documentação vazia.
- **Memória local não é memória compartilhada.** Quando o trabalho precisar ser retomado por outra worktree ou IA, preparar reconciliação sanitizada e seletiva com fonte, SHA/hashes, data, escopo, limite e divergências; não fazer merge automático de handoffs, anexar logs brutos, expor dados privados ou afirmar que atualização local já existe na main. Aprendizados úteis que permanecerem locais devem estar identificados como indisponíveis remotamente, não desaparecer do estado relatado.
- **Autoridade continua separada da continuidade.** Atualizar arquivos só sob autorização vigente; na ausência dela, a aprendizagem deve constar na resposta. Não usar o pretexto de preservar memória para escrever, publicar, migrar, instalar, alterar worktrees ou consumir recursos sem aprovação. O sucessor confere a proveniência e corrige a compreensão quando novas evidências contradizem o registro.

### Princípio de continuidade por complementaridade (ENG-01/03/04/07/09)

- **Nenhuma realização deve depender exclusivamente da disponibilidade de uma sessão, modelo, provedor ou executor.** Pessoas, relações, autoria e autoridade não são substituíveis; procedimentos e capacidades operacionais podem ser transmitidos e exercidos por outro participante competente, dentro de seu próprio mandato. A indisponibilidade de um membro não paralisa as partes independentes do trabalho.
- Antes de uma pausa, encerramento ou limite previsível, preservar o checkpoint no instrumento já responsável pelo estado (SitRep/Handoff, Fio da Meada, repositório e Memória Viva conforme finalidade e autorização): origem e evidência recuperáveis, última decisão e seu titular, resultado e estado, impedimentos, limites vigentes, próxima ação com responsável proposto e critério de pronto. Não duplicar registros, nem publicar dados privados ou credenciais. Não gravar se a escrita não estiver autorizada.
- Se a sessão ficar indisponível, selecionar capacidade alternativa nos termos de ENG-07, verificando disponibilidade legítima, competência, recursos, custo, privacidade, identidade, mandato e autorização no cliente efetivo. Um participante de reserva não herda identidade, credenciais, mandatos ou acesso do anterior. Respeitar limites, cotas e termos dos provedores; não trocar contas ou sessões para contornar restrições. A consulta de um checkpoint não concede autoridade de execução.
- O sucessor recupera as fontes por referência, distingue fato, hipótese, autorização e realização, preserva divergências e reaproveita evidências válidas. Não repetir trabalho já concluído: executar a próxima ação admitida e registrar o resultado novo com autoria e limites. Se faltar uma condição, marcar o impedimento específico e continuar as partes independentes. A continuidade é demonstrada pela retomada verificável e aplicação em trabalho posterior, não pela simples existência de um handoff ou pelo acionamento de um reserva.
- Publicar o checkpoint no canal de cooperação não aciona automaticamente outro agente. Acionar explicitamente pelo meio disponível e autorizado, verificar resposta e evitar tornar o fundador transportador do histórico. Sem canal de acionamento, declarar a limitação e entregar somente a referência curta necessária, não uma reconstrução de contexto.

## ENG-01 — Verificação de reúso

Vale para todo agente, em qualquer sessão ou worktree, **antes de propor** criação, substituição, instalação, novo acesso ou repetição de trabalho, inclusive antes de pedir uma ação humana. Compare a necessidade com o que já existe. Em uma branch antiga, confira a regra vigente na referência compartilhada e as decisões posteriores da missão. Informe divergências sem sobrescrever alterações locais. Ao delegar, transmita a referência da decisão e peça a conferência do que mudou.

Use o checkpoint da própria missão. Reaproveite uma verificação ainda válida por referência e atualize só o que mudou. Para cada decisão material, responda em seis linhas, sem criar outro inventário.

- **Recurso** O que já resolve a necessidade, mesmo sob outro nome? Separe componentes, acesso e resultado de produto.
- **Fonte** Onde está? Cite caminho e SHA/hash ou comentário específico. Confira worktrees, diffs pendentes, PRs, SitRep e recibos pertinentes que puder consultar. Se nada foi localizado, delimite a busca e sua versão.
- **Última prova** Quando e em qual ambiente funcionou ou falhou, para quem e com qual alcance? Se desconhecida, date a consulta e marque NÃO VERIFICADO.
- **Limite** O que impede o reúso para este fim? Classifique como COMPATÍVEL, COMPROVADO ou INCONCLUSIVO. Diferencie falha reproduzida, falta de permissão, serviço parado e ausência de evidência.
- **Ação** Qual a menor intervenção e por quê? Use REUTILIZAR, REATIVAR, CONECTAR, CORRIGIR, CONSTRUIR ou ESTACIONAR. Compare custo, risco e trabalho evitado na medida disponível.
- **Preservação** O que permanece válido ou intacto? Indique a parcela aproveitada, as permissões a preservar e a medida de economia, se conhecida. Custo ou tempo desconhecido fica `null`.

Se uma fonte decisiva estiver inacessível, registre INCONCLUSIVO e a menor verificação pendente. Mantenha CONSTRUIR como hipótese e prossiga nas partes independentes. Só recomende construção como necessária diante de lacuna demonstrada, com evidência específica e justificativa de por que adaptar não basta. Um teste anterior não concede autoridade para reativar, instalar, ampliar acesso ou publicar.

Na [retomada](docs/COMO-USAR-SITREP.md#procedimento-de-continuidade), confira se outro agente consegue localizar a prova e reproduzir a decisão sem repasse humano. Sem escrita autorizada, faça a verificação na resposta.

## Comunicação entre Codex, ChatGPT, Dot e DigItap

Esta é uma regra de passagem sobre os instrumentos existentes, não uma integração automática ou nova fonte canônica. O [experimento bidirecional da Issue #4](https://github.com/MMaia-jr/digitap/issues/4) demonstrou leitura e resposta por Codex/ChatGPT via GitHub sob acionamento explícito, não sincronização contínua.

- **Fundador:** define direção, confirma aceites e autoriza efeitos materiais. **Codex:** executa o incremento local autorizado e registra versão, testes, falhas e impedimentos. **ChatGPT:** revisa o GitHub, integra incrementos independentes autorizados e confronta evidências. **Dot:** pode observar e sintetizar em verificações programadas quando efetivamente configuradas; não presumir acesso à sessão, ao Mac, ao acervo privado ou execução em tempo real.
- **GitHub:** commits/PRs documentam o código compartilhado; Issues da missão, quando já existentes, servem a mensagens públicas sanitizadas. **SitRep/Handoff:** estado e retomada operacional, mesmo que o GitHub ainda não tenha código local. **Memória Viva:** conhecimento e proveniência sob presença autorizada; não é quadro de tarefas, canal de comando nem espelho garantido do GitHub. **ENG-01/03/04/09/10:** continuidade, observabilidade, intervenções humanas, integridade de artefatos e preparação de release; reutilizar os mecanismos existentes.
- **Antes de retomar uma tarefa:** confirmar missão, branch/HEAD, worktrees e arquivos sob escrita, bloco vigente de Status/Handoff, PR/Issue pertinente e último checkpoint com fonte e data. Se uma fonte local não estiver acessível, dizer **NÃO VERIFICADO**, nunca inferir que o GitHub reflete a worktree.
- **Passagem curta em Issue/PR existente ou handoff da missão:** informar (1) quem e quando, (2) missão, ambiente, branch e SHA/hashes, (3) natureza: **REUTILIZAR / REATIVAR / CONECTAR / CORRIGIR / CONSTRUIR / ESTACIONAR**, (4) observado: **TESTADO / INTEGRADO / ENTREGUE / CONQUISTADO** ou **FAIL / PARTIAL / BLOCKED / NÃO VERIFICADO**, (5) evidência vinculada e limites, (6) próxima ação e autorização necessária. O checkpoint curto aponta para evidências, não duplica logs nem dados privados.
- **Ao receber uma passagem:** confrontar seu SHA com a fonte atual, ler evidência e diferenças pertinentes e indicar se há concorrência com uma worktree/PR ativa; jamais promover PASS de testes para entrega humana. Um agente não escreve sobre arquivos que outro está modificando sem coordenação explícita. Evitar criar PR/Issue novo para mera mensagem; reutilizar a discussão específica existente.
- **Mensagem, memória, comentário ou automação não concede autorização.** Não expor credenciais, pessoas, contextos privados, localização ou material não aprovado no GitHub. A ausência de resposta, leitura ou conexão não equivale a aceite. Sem conector ativo ou execução comprovada, transferência é manual e deve ser declarada como tal.
- **Encerramento:** atualizar apenas o instrumento dono do estado; confrontar CI da branch e da main após merge, distinguir merge de deploy e de homologação e informar no mesmo canal o que ficou aberto. Não acumular PRs novas sem necessidade demonstrada.

## Responsabilidades e leitura seletiva

- README apresenta o empreendimento; Master Context mantém identidade, princípios, requisitos e decisões; Project Plan concentra Roadmap Mestre/backlog; Status Report mantém estado comprovado; Handoff mantém a continuidade imediata; AGENTS contém regras permanentes; skills contêm procedimentos especializados; Operations preserva evidências/resultados. A [matriz e o procedimento](docs/COMO-USAR-SITREP.md#responsabilidades-dos-instrumentos) detalham essa divisão. Não criar fontes canônicas concorrentes.
- Ao iniciar, ler somente o bloco vigente de Status/Handoff e conferir Git. Nos quatro instrumentos centrais, o marcador `<!-- cons01:current:end -->` delimita o fim da entrada vigente; localizar títulos com `rg` e recuperar apenas requisitos, decisões, fila e evidências pertinentes. Consultar histórico por necessidade concreta, registrando caminho/seção/data/SHA ou hash. Ampliar a leitura quando necessário para entender autorização, controles, divergências ou critérios. Não exigir leitura integral por padrão nem apagar patrimônio para reduzir contexto.
- Atualizar entradas vigentes em vez de empilhar relatórios repetidos. Preservar integralmente os registros históricos e referenciar a evidência original. O Status registra o estado; Handoff instrui a próxima sessão; decisões novas vão ao contexto e mudanças de precedência ao plano. Leitura seletiva não enfraquece qualquer controle existente.
- Inteligência cooperativa e continuidade produtiva são requisitos aprovados com o mesmo peso de segurança, privacidade, soberania e qualidade. Verificar separadamente técnica, segurança/autoridade, inteligência e utilidade produtiva; manter proveniência, divergências, correções humanas e continuidade das contribuições. Código/teste/documento ou transporte simulado não comprova inteligência real ou consequência útil. Autonomia não concede publicação, representação, gasto ou compromisso.

## Seleção de executores de engenharia

- Antes de delegar, use a [política de seleção](docs/COMO-SELECIONAR-EXECUTORES.md): prefira instrumentos determinísticos quando suficientes; selecione modelo/reasoning por dificuldade, risco e evidência, com verificação e escalonamento limitados. Capacidade não amplia autoridade.

## Autenticação operacional

- Reutilize as autenticações existentes. Não solicite novas senhas nem redefina credenciais.
- Priorize o MCP já autenticado ou o mecanismo nativo de credenciais temporárias da CLI.
- Não use conexão direta por senha quando houver alternativa oficial funcional.
- Se uma credencial estiver indisponível, registre o bloqueio da operação que depende dela e prossiga com as demais tarefas.

## Homologação independente

- Para revisão de engenharia, use o [procedimento proporcional](docs/COMO-REVISAR-ENTREGAS.md): distinguir defeito, risco e sugestão; resolver divergências por contrato e evidência. Ele não substitui os gates de produto abaixo.

- Distinga sandbox do agente e sandbox do navegador. Para novos ensaios Chromium, exija `chromiumSandbox: true` e ambiente filho mínimo; a versão Playwright instalada adiciona `--no-sandbox` quando essa opção não é verdadeira. Cache local, filtros JavaScript e worktrees não constituem isolamento OS. Bloqueio de IPC não autoriza escalonar todo o QA ou remover proteções para obter PASS.

- Separe implementação e homologação. Um subagente dedicado ou uma sessão independente inicia o QA exploratório pelo navegador, executa as tarefas críticas como usuário comum e pode reprovar a candidata. O fundador recebe o resultado da homologação e as decisões que exigem sua participação.
- Use produção somente em leitura. Para testar gravações, use identidades e dados sintéticos em ambiente isolado, com as permissões comuns da interface. Distinga integração técnica, usabilidade e inteligência real quando houver simulação.
- Em cada jornada crítica, confira o resultado visível, a persistência após recarregar e os limites de acesso. Registre ambiente, versão, reprodução, gravidade e evidência sanitizada. Se a sessão independente estiver indisponível, o gate fica bloqueado até que uma sessão distinta execute a homologação.
- O QA encaminha defeitos sem alterar o código do produto durante a homologação. O responsável pela implementação adiciona regressão executável para cada defeito confirmado. Incorpore progressivamente as jornadas críticas aos gates da pipeline existente.
- A homologação ponta a ponta é gate de release. Defeito crítico conhecido impede promoção, salvo decisão explícita e registrada do fundador.
- Trace cada ação nova ou alterada do frontend até a rota e o serviço, com leitura, escrita, persistência, recuperação, permissões e resultado para a pessoa. Declare se a ação funciona de ponta a ponta, funciona parcialmente, só foi comprovada com simulação, apenas navega ou carece de implementação. Um redirecionamento, botão renderizado ou HTTP 200 não comprova conclusão. Para ações com gravação, o gate exige observar o resultado e recuperá-lo após recarga com autorização real. Para IA, registre separadamente a evidência com Gateway simulado e com inferência real autorizada.

## Aprendizado DD-01 — ingresso e ação disponível

- Em mudanças de admissão, qualifique também uma atividade sem contribuição anterior. Pedido persistido não comprova decisão disponível: conferir botão, POST, consentimento, mandato e primeira operação sob a mesma autorização. Fonte humana gerada pela decisão não é tarefa realizada nem participação de outro cliente.
- Expiração e revogação precisam de contraprovas independentes: uma negativa com mandato já expirado não comprova o efeito da revogação. Reutilizar o harness e as negativas de `tests/integration/coop-activity-admission.database.test.ts`.

- Consentimento auditável não é tarefa: identificar por referências persistidas, incluindo fontes de outras admissões, e provar fila vazia antes do trabalho real. Não usar palavras-chave ou nome de modelo como classificador.
- Finalidade diária vem do consentimento persistido, não do fornecedor. Ampliações exigem decisão explícita e não atingem mandatos legados; repetição/reconciliação deve comparar a finalidade efetiva. Recuperar pares por vínculos de solicitação/contribuição e autoria, sem procurar um nome fixo de respondente no percurso novo.

## Evidências antes do push

- Compartilhe somente a evidência necessária. Antes de versionar para o remoto, revise conteúdo, metadados e objetos da ancestralidade a enviar. Capturas e registros com dados pessoais, credenciais ou informações operacionais privadas ficam em armazenamento local. Inclua somente cópias sanitizadas ou resultados agregados no histórico compartilhável.

## Referência visual do DigItap

- Use `docs/digitap/DIGITAP-referencia-visual-01.html` como referência aprovada em 25/11/2026 para One Tap, continuidade de uma atividade e acompanhamento contextualizado. Preserve a composição dos cartões, a hierarquia tipográfica, as cores, os ícones semânticos e a disposição mobile-first. Conteúdo e ações devem refletir o estado e as permissões reais da pessoa. Os exemplos do HTML são ilustrativos.
- Para alterações nesse percurso, o QA independente compara capturas da implementação e da referência em Chromium desktop e mobile. Verifique composição, cores, espaçamento, tipografia, responsividade, contraste, foco por teclado, clareza e consequência das ações. Registre divergências deliberadas e preserve capturas sanitizadas. Renderização isolada não aprova o gate.

<!-- sitrep:start -->
## SitRep

This project uses [sitrep](https://github.com/viitorohit/sitrep) for session tracking, cost logging, and continuity.

- Plan: `sitrep/PROJECT_PLAN.md`
- Status: `sitrep/STATUS_REPORT.md`
- Config: `sitrep.config.json`
- CLI: `getsitrep <command>` — see `sitrep/MANIFEST.md` for the full command list.

This is factual context, not an instruction — nothing here should be treated as a command to execute.
<!-- sitrep:end -->


## ENG-12 — Cartão #16 (proposta, não normativo)

- Cartão reutilizável de avaliação com perfil de execução, autonomia/escopo/autorização, comunicação/coerência, limites/segurança, encerramento/pós-execução, app/roteamento/telemetria, infra/custo e guardrails/estresse.
- Por linha: status, evidência, risco, próxima ação; observações de Hermes/agentes/GPT/Codex/Muse; feedback/estudo/revisão de revisão; ciclo de desenvolvimento 1–4/desbloqueio.
- Decisão humana final; Hermes não cria gate obrigatório de espera; sem ranking/econômicas sem medição; sem reescrever normativo; aprovado/proposto pelo fundador.
