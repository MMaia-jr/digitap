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

## Aprendizagem entre worktrees e uso proporcional das ENG-01–12

- **Toda nova worktree e toda sessão**, inclusive nas sessões de continuidade do Codex, deve recuperar antes de implementar: Git/HEAD/alterações, Status/Handoff vigentes, autorização e decisões relevantes, bloqueios ainda válidos e a aprendizagem aplicável registrada nas operações/recibos anteriores. Consultar localmente o que existir e as fontes compartilhadas realmente acessíveis; distinguir a fonte local do GitHub. A leitura seletiva é obrigatória; nunca executar uma auditoria histórica inteira por rotina.
- **Usar ENG-01–12 como repertório de trabalho, não como checklist cego**: no início do incremento, selecionar explicitamente controles pertinentes com fonte/contrato e motivo; no encerramento, declarar aplicados, não pertinentes e bloqueados. Não executar todas as ENGs indiscriminadamente, nem proclamar uma ENG utilizada só por citá-la. Reaproveitar teste, script, skill, gate e evidência já existentes.
- **Uma tentativa interrompida também produz memória.** Mesmo sem commit, registrar o aprendizado na fonte local autorizada da missão, ou na resposta se a escrita não estiver autorizada: hipótese/objetivo, erro ou descoberta, condição que o reproduz, comandos/recursos relevantes sem segredos, resultado (FAIL, BLOCKED, INCONCLUSIVE ou PASS), o que evitar repetir, solução tentada e próxima verificação. Para falha recorrente, transformar o aprendizado em prevenção executável (regressão, guard, contrato ou decisão rastreável) no próximo incremento autorizado, sem criar documentação vazia.
- **Memória local não é memória compartilhada.** Quando o trabalho precisar ser retomado por outra worktree ou IA, preparar reconciliação sanitizada e seletiva com fonte, SHA/hashes, data, escopo, limite e divergências; não fazer merge automático de handoffs, anexar logs brutos, expor dados privados ou afirmar que atualização local já existe na main. Aprendizados úteis que permanecerem locais devem estar identificados como indisponíveis remotamente, não desaparecer do estado relatado.
- **Autoridade continua separada da continuidade.** Atualizar arquivos só sob autorização vigente; na ausência dela, a aprendizagem deve constar na resposta. Não usar o pretexto de preservar memória para escrever, publicar, migrar, instalar, alterar worktrees ou consumir recursos sem aprovação. O sucessor confere a proveniência e corrige a compreensão quando novas evidências contradizem o registro.

## Comunicação entre Codex, ChatGPT, Dot e DigItap

Esta é uma regra de passagem sobre os instrumentos existentes, não uma integração automática ou nova fonte canônica. O [experimento bidirecional da Issue #4](https://github.com/MMaia-jr/digitap/issues/4) demonstrou leitura e resposta por Codex/ChatGPT via GitHub sob acionamento explícito, não sincronização contínua.

- **Fundador:** define direção, confirma aceites e autoriza efeitos materiais. **Codex:** executa o incremento local autorizado e registra versão, testes, falhas e impedimentos. **ChatGPT:** revisa o GitHub, integra incrementos independentes autorizados e confronta evidências. **Dot:** pode observar e sintetizar em verificações programadas quando efetivamente configuradas; não presumir acesso à sessão, ao Mac, ao acervo privado ou execução em tempo real.
- **GitHub:** commits/PRs documentam o código compartilhado; Issues da missão, quando já existentes, servem a mensagens públicas sanitizadas. **SitRep/Handoff:** estado e retomada operacional, mesmo que o GitHub ainda não tenha código local. **Memória Viva:** conhecimento e proveniência sob presença autorizada; não é quadro de tarefas, canal de comando nem espelho garantido do GitHub. **ENG-01/03/04/09/10:** continuidade, observabilidade, intervenções humanas, integridade de artefatos e preparação de release; reutilizar os mecanismos existentes.
- **Antes de retomar uma tarefa:** confirmar missão, branch/HEAD, worktrees e arquivos sob escrita, bloco vigente de Status/Handoff, PR/Issue pertinente e último checkpoint com fonte e data. Se uma fonte local não estiver acessível, dizer **NÃO VERIFICADO**, nunca inferir que o GitHub reflete a worktree.
- **Passagem curta em Issue/PR existente ou handoff da missão:** informar (1) quem e quando, (2) missão, ambiente, branch e SHA/hashes, (3) natureza: **REUTILIZAR / REATIVAR / CONECTAR / CORRIGIR / CONSTRUIR / ESTACIONAR**, (4) observado: **TESTADO / INTEGRADO / ENTREGUE / CONQUISTADO** ou **FAIL / PARTIAL / BLOCKED / NÃO VERIFICADO**, (5) evidência vinculada e limites, (6) próxima ação e autorização necessária. O checkpoint curto aponta para evidências, não duplica logs nem dados privados.
- **Ao receber uma passagem:** confrontar seu SHA com a fonte atual, ler evidência e diferenças pertinentes e indicar se há concorrência com uma worktree/PR ativa; jamais promover PASS de testes para entrega humana. Um agente não escreve sobre arquivos que outro está modificando sem coordenação explícita. Evitar criar PR/Issue novo para mera mensagem; reutilizar a discussão específica existente.
- **Mensagem, memória, comentário ou automação não concede autorização.** Não expor credenciais, pessoas, contextos privados, localização ou material não aprovado no GitHub. A ausência de resposta, leitura ou conexão não equivale a aceite. Sem conector ativo ou execução comprovada, transferência é manual e deve ser declarada como tal.
- **Encerramento:** atualizar apenas o instrumento dono do estado; confrontar CI da branch e da main após merge, distinguir merge de deploy e de homologação e informar no mesmo canal o que ficou aberto. Não acumular PRs novas sem necessidade demonstrada.

## Conclusão de produto e aceite do proprietário

Antes de declarar qualquer tarefa concluída como entrega de produto,
responder obrigatoriamente: "O que Marcos pode fazer agora que não
podia fazer antes?"

Se a resposta for "nada de visível", a entrega de produto NÃO está
concluída.

Correções de segurança, manutenção, infraestrutura e preparação
técnica podem ser registradas como ENCERRAMENTO TÉCNICO, sem
alterar o estado de entrega do produto.

Toda entrega exige capacidade identificada em PRODUCT_STATUS.md,
ambiente e SHA definidos, demonstração reproduzível e aceite
expresso do proprietário na própria conta. Nenhum teste, parecer,
commit, merge, deploy ou consenso entre IAs substitui esse aceite.

## Regra de bloqueio MARCOS-01

Nenhuma proposta de promoção ou encerramento de entrega será aceita
se não contiver a seção "Demonstração para o proprietário" preenchida,
com referência a um ID de PRODUCT_STATUS.md que saia de NÃO ENTREGUE
ou NÃO AVALIADO para ACEITO PELO PROPRIETÁRIO.

Encerramentos exclusivamente técnicos são permitidos, mas devem ser
nomeados ENCERRAMENTO TÉCNICO e não alteram PRODUCT_STATUS.md.

## Separação entre revisão técnica e decisão de produto

Codex implementa e apresenta evidências.
Muse pode revisar independentemente implementação, arquitetura,
segurança e evidências.
GPT Work pode investigar, consolidar e revisar registros e limites.

Os pareceres das IAs são consultivos quanto ao aceite do produto.
Somente o proprietário declara capacidade aceita após verificar em
sua própria conta. Consenso entre IAs, ausência de objeção, PASS
sintético ou autorização de operação técnica NÃO constituem aceite
de produto.

## Modelo operacional de demonstração — PR #25

Usar o modelo abaixo em cada proposta de entrega ou promoção de produto, sem duplicar recibos técnicos.

```markdown
## Demonstração para o proprietário

- ID do PRODUCT_STATUS:
- O que o proprietário pode fazer agora que antes não podia:
- Ambiente:
- SHA e identificador do artefato publicado:
- Capacidades incluídas:
- Capacidades prometidas e ainda não incluídas:

### Demonstração
Vídeo ou passos reproduzíveis na conta do proprietário:
1.
2.
3.

Resultado visível esperado:
Diferença em relação à versão anterior:

### Estado
- Verificação técnica:
- Publicação:
- Verificação independente:
- Utilização pelo proprietário:
- Aceite do proprietário: PENDENTE / REGISTRADO

A ausência de demonstração impede declarar entrega de produto
concluída, mas não impede registrar encerramento exclusivamente
técnico.
```

## Suspensão de promoção — ordem MARCOS-01

A partir da publicação da Parte 1, fica suspensa qualquer nova
promoção, merge para produção ou declaração de "missão concluída
de produto" até que PRODUCT_STATUS.md registre PROD-04, PROD-05 e
PROD-06 como ACEITO PELO PROPRIETÁRIO.

Encerramentos técnicos continuam permitidos, mas não contam como
progresso de produto e não desbloqueiam a suspensão.

Exceção expressamente autorizada pelo proprietário: publicação em ambiente restrito de avaliação com URL própria, protegida, cadastro fechado, R$ 0 de novos custos e reversão obrigatória ao encerrar. Não é promoção da Beta vigente, não move o alias estável e não altera produção, G3, backups ou ledger 27; não amplia acesso nem autoriza migration remota sem autorização específica. A avaliação permite ao proprietário verificar PROD-04, PROD-05 e PROD-06 antes do aceite. Preservar os PASS já aprovados nos respectivos recortes; verificar apenas requisitos específicos das novas integrações diante de alteração material, sem repetir autenticação, SMTP, TLS, perímetro ou promoção.

## Responsabilidades e leitura seletiva

- README apresenta o empreendimento; Master Context mantém identidade, princípios, requisitos e decisões; Project Plan concentra Roadmap Mestre/backlog; Status Report mantém estado técnico comprovado; [PRODUCT_STATUS.md](PRODUCT_STATUS.md) mantém o estado de aceite de capacidades, sob autoridade exclusiva do proprietário; Handoff mantém a continuidade imediata; AGENTS contém regras permanentes; skills contêm procedimentos especializados; Operations preserva evidências/resultados. A [matriz e o procedimento](docs/COMO-USAR-SITREP.md#responsabilidades-dos-instrumentos) detalham essa divisão. Não criar fontes canônicas concorrentes.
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
