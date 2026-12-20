<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## Ambientes oficiais e promoção

- A ordem oficial é 01 LOCAL (Mac) → 02 BETA FECHADO ONLINE (restrito e independente do Mac) → 03 PRODUÇÃO (digitap.com.br). Toda evidência deve identificar o ambiente exercitado. O alvo production de um projeto Beta da Vercel pertence ao ambiente oficial 02.
- PASS local, checks CI, deployment e homologação de produto são gates próprios. A promoção exige aceite online e autorização específica. Reutilizar infraestrutura contratada e manter bancos, credenciais, concessões e dados isolados entre ambientes.
- Durante a reconciliação online, suspender expansão de laboratórios e criação de novos túneis específicos de fornecedores. Preservar experimentos existentes. Para funções online, exigir prova de continuidade sem Mac no caminho. Desligar o Mac para o ensaio exige autorização própria.

## Arquivos do ChatGPT

- Os arquivos baixados pelo fundador através do ChatGPT ficam em `~/Downloads/`.

## Continuidade e melhoria da execução

- **Autorização precede continuidade:** toda escrita em arquivo, inclusive `sitrep/STATUS_REPORT.md`, `sitrep/HANDOFF.md`, recibos ou evidências, requer autorização explícita, vigente e delimitada ao escopo da tarefa. Instruções gerais de fechamento e autorizações históricas não concedem permissão para novas alterações. Em tarefas apenas de leitura, investigação ou diagnóstico, não gravar nem atualizar arquivos: registrar achados, evidências e próximo passo somente na resposta. Se a escrita estiver autorizada, atualizar checkpoints apenas nos limites concedidos; commit, push, deploy, migrações e alterações de infraestrutura exigem autorização própria.
- Inicie pela fotografia operacional em `sitrep/STATUS_REPORT.md` e pelo `sitrep/HANDOFF.md`, quando existente. Confira Git; leia decisões duráveis no contexto canônico e evidências apenas nas operações pertinentes. Histórico não concede autorização vigente.
- Antes de delegar, confira worktrees, alterações pendentes e conflitos de arquivos; delimite os arquivos de escrita. Revisores independentes recebem a tarefa e referências, sem conclusões antecipadas; não criam subagentes recursivos. Compartilhe caminhos, evitando reproduzir históricos completos.
- Em experimentos de recuperação, não consulte oráculos, comparações ou respostas de outros revisores antes de concluir sua própria recuperação; registre as fontes efetivamente lidas.
- Após três tentativas malsucedidas da mesma hipótese de correção, pare a repetição, registre as tentativas e reavalie a causa. Converta falhas recorrentes em melhorias verificáveis; reutilize instrumentos existentes antes de criar outros.
- Registre decisões autônomas relevantes, fundamento e consequências possíveis. Vincule evidências ao SHA e, para alterações ainda não commitadas, aos hashes efetivamente testados. Preserve FAIL, BLOCKED e INCONCLUSIVE; não transforme ausência de medida em zero.
- Antes de interromper, encerrar ou transferir trabalho, atualize o checkpoint operacional no SitRep: missão, autorização, estado local/oficial, evidências, bloqueios e próxima ação. Modelo, tokens, custo e duração desconhecidos ficam `null`, sem estimativas inventadas.
- Antes de remover qualquer worktree, inspecione suas alterações não commitadas e preserve trabalho existente. Não faça limpeza por aparente obsolescência.

## Aprendizagem entre worktrees e uso proporcional das ENG-01–12

- **Toda nova worktree e toda sessão**, inclusive nas sessões de continuidade do Codex, deve recuperar antes de implementar: Git/HEAD/alterações, Status/Handoff vigentes, autorização e decisões relevantes, bloqueios ainda válidos e a aprendizagem aplicável registrada nas operações/recibos anteriores. Consultar localmente o que existir e as fontes compartilhadas realmente acessíveis; distinguir a fonte local do GitHub. A leitura seletiva é obrigatória; nunca executar uma auditoria histórica inteira por rotina.
- **Usar ENG-01–12 como repertório de trabalho, não como checklist cego**: no início do incremento, selecionar explicitamente controles pertinentes com fonte/contrato e motivo; no encerramento, declarar aplicados, não pertinentes e bloqueados. Não executar todas as ENGs indiscriminadamente, nem proclamar uma ENG utilizada só por citá-la. Reaproveitar teste, script, skill, gate e evidência já existentes.
- **Uma tentativa interrompida também produz memória.** Mesmo sem commit, registrar o aprendizado na fonte local autorizada da missão, ou na resposta se a escrita não estiver autorizada: hipótese/objetivo, erro ou descoberta, condição que o reproduz, comandos/recursos relevantes sem segredos, resultado (FAIL, BLOCKED, INCONCLUSIVE ou PASS), o que evitar repetir, solução tentada e próxima verificação. Para falha recorrente, transformar o aprendizado em prevenção executável (regressão, guard, contrato ou decisão rastreável) no próximo incremento autorizado, sem criar documentação vazia.
- **Memória local não é memória compartilhada.** Quando o trabalho precisar ser retomado por outra worktree ou IA, preparar reconciliação sanitizada e seletiva com fonte, SHA/hashes, data, escopo, limite e divergências; não fazer merge automático de handoffs, anexar logs brutos, expor dados privados ou afirmar que atualização local já existe na main. Aprendizados úteis que permanecerem locais devem estar identificados como indisponíveis remotamente, não desaparecer do estado relatado.
- **Autoridade continua separada da continuidade.** Atualizar arquivos só sob autorização vigente; na ausência dela, a aprendizagem deve constar na resposta. Não usar o pretexto de preservar memória para escrever, publicar, migrar, instalar, alterar worktrees ou consumir recursos sem aprovação. O sucessor confere a proveniência e corrige a compreensão quando novas evidências contradizem o registro.


## Curadoria e reúso do patrimônio

- Antes de propor nova memória, resumo, relatório, índice ou pacote, consulte a fonte canônica e as memórias autorizadas efetivamente acessíveis; acesso indisponível não significa ausência. Compare o significado e a duplicação semântica, mesmo com títulos ou `sourceKey` diferentes. Se equivalente em fonte durável e recuperável, reutilize com referência e versão/SHA, sem novo registro; se houver apenas contexto temporário ou aprendizado material novo, proponha uma única candidata com autoria, estado (fato, hipótese, decisão humana ou realização), evidências, limites e destino. Sem novidade, declare "nenhuma nova memória necessária". Escrita/importação exigem autorização e revisão humanas; nenhuma fixture MCP concede acesso privado.

## Responsabilidades e leitura seletiva

- README apresenta o empreendimento; Master Context mantém identidade, princípios, requisitos e decisões; Project Plan concentra Roadmap Mestre/backlog; Status Report mantém estado comprovado; Handoff mantém a continuidade imediata; AGENTS contém regras permanentes; skills contêm procedimentos especializados; Operations preserva evidências/resultados. A [matriz e o procedimento](docs/COMO-USAR-SITREP.md#responsabilidades-dos-instrumentos) detalham essa divisão. Não criar fontes canônicas concorrentes.
- Ao iniciar, ler somente o bloco vigente de Status/Handoff e conferir Git. Nos quatro instrumentos centrais, o marcador `<!-- cons01:current:end -->` delimita o fim da entrada vigente; localizar títulos com `rg` e recuperar apenas requisitos, decisões, fila e evidências pertinentes. Consultar histórico por necessidade concreta, registrando caminho/seção/data/SHA ou hash. Ampliar a leitura quando necessário para entender autorização, controles, divergências ou critérios. Não exigir leitura integral por padrão nem apagar patrimônio para reduzir contexto.
- Atualizar entradas vigentes em vez de empilhar relatórios repetidos. Preservar integralmente os registros históricos e referenciar a evidência original. O Status registra o estado; Handoff instrui a próxima sessão; decisões novas vão ao contexto e mudanças de precedência ao plano. Leitura seletiva não enfraquece qualquer controle existente.
- Inteligência cooperativa e continuidade produtiva são requisitos aprovados com o mesmo peso de segurança, privacidade, soberania e qualidade. Verificar separadamente técnica, segurança/autoridade, inteligência e utilidade produtiva; manter proveniência, divergências, correções humanas e continuidade das contribuições. Código/teste/documento ou transporte simulado não comprova inteligência real ou consequência útil. Autonomia não concede publicação, representação, gasto ou compromisso.

## Reutilização obrigatória do patrimônio técnico

- Antes de implementar ou criar novos scripts, testes, interfaces, serviços, fluxos ou mecanismos de engenharia, identificar seletivamente o que já atende à tarefa no DigItap, ENG-01–12, Célula Zero, worktrees, skills, procedimentos e dependências aprovadas. Consultar Status/Handoff e Git primeiro; examinar somente fontes pertinentes, sem inventário ou auditoria geral por reflexo.
- Aplicar a decisão de reaproveitamento como gate de entrada: **REUSAR** componente comprovado; **ADAPTAR** apenas a lacuna necessária, com teste RED/GREEN; ou **CRIAR** somente se inexistência/incompatibilidade for demonstrada. Registrar em poucas linhas os caminhos/contratos consultados, o que foi reutilizado, o que mudou e a razão de qualquer implementação nova. Em tarefa trivial, uma linha basta.
- PASS histórico não comprova uso integrado atual. Conferir versão/hash, licenciamento, dependências, autoridade, permissões e comportamento do consumidor real; não copiar branches inteiras nem ativar capacidades com segurança BLOCKED/FAIL. Reaproveitar contratos e evidências sem presumir compatibilidade entre bancos, identidades ou arquiteturas.
- Nas falhas recorrentes, preferir os gates, instrumentos e procedimentos já existentes (SitRep, observabilidade, eventos humanos, verificação de artefatos, revisão e fechamento). Não criar infraestrutura paralela para mascarar falhas; após o limite de tentativas vigente, reavaliar a abordagem. Reutilização não amplia permissões nem autoriza mutações, limpeza, migrations, commits, push ou deploy.

## Disciplina de execução ENG-01–12

- Antes de implementar, definir critérios de aceite observáveis, comandos de verificação e limites da prova. Selecionar os instrumentos pertinentes na [matriz ENG existente](sitrep/PROJECT_PLAN.md#eng-01-a-eng-12--patrimônio-adquirido-e-pendências); registrar brevemente a escolha e as não aplicações relevantes na evidência da tarefa, sem repetir experimentos encerrados.
- Para efeitos ainda não autorizados, apresentar uma proposta consolidada com arquivos, comandos, recursos/processos afetados, condições de interrupção e rollback; aguardar aprovação específica. Reutilizar a autorização vigente dentro de seu escopo, solicitando nova decisão somente para efeitos que o excedam. Silêncio, teste ou aprovação de direção não autorizam efeitos adicionais.
- Para toda alteração de comportamento em código, incluindo bugs, interfaces e contratos, comprovar RED antes de alterar produção e GREEN depois, sem enfraquecer testes para obter PASS. Alterações sem mudança de comportamento usam caracterização ou validação proporcional, com justificativa; não fabricar RED para documentos.
- Executar testes focais, regressão pertinente, typecheck e lint quando aplicáveis, incluindo consumidores reais dos contratos alterados; para documentos, validar referências, formato e diff. Registrar comandos, saídas, códigos de saída e versão testada; distinguir timeout/falha de infraestrutura de defeito funcional. Avaliar cada gate antes de ações dependentes: imprimir status não constitui aprovação. Falha obrigatória bloqueia dependentes e aceite, sem impedir o registro autorizado de interrupção.
- Para integrar evidências ou concluir a entrega, usar o [verificador ENG-09 existente](scripts/verify-engineering-artifacts.mjs) sobre os artefatos selecionados e executar separadamente `git diff --check` e `git diff --cached --check`. Hashes, JSON e referências verificáveis não comprovam autorização, adequação dos testes ou aceite humano; esses julgamentos seguem os procedimentos já referenciados.
- No fechamento, aplicar a [skill digitap-engineering-close](.agents/skills/digitap-engineering-close/SKILL.md), respeitando os limites vigentes de escrita. Não executar auxiliares SitRep que escrevam ou façam auto-commit sem autorização para seus efeitos.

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
