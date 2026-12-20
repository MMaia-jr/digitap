# R1 — decisões de execução

Atualização da retomada08/12UTC: a autorização específica de1DBsubstituto foi reafirmada pelo fundador. Snapshot físico aprovado e preparação executada conforme parecer154b6036: original parado em quarentena e único substituto2323c2db… criado/parado,7containers/0ativos, mesmaimagem/rede/2volumes; PGDATA novo e data_directory explícitos. Readback preservou cluster original e12configs. Nenhum START/SQL nesta fase. O próximo gate é revisão dos7IDs e aprovação específica do executor de início; as menções abaixo a autorização pendente e ausência de substituto são históricas. Troca de conta do Codex não altera autoridade/identidade/credenciais do DigItap.

Este arquivo integra o pacote operacional exigido para a R1. Decisões duráveis continuam no Master Context; precedência no Roadmap Mestre; estado comprovado no Status/Handoff. R1 ainda não está aceita.

## Fonte dos requisitos

O fundador esclareceu em 07/12/2026 que o documento unificado chamado “Contrato de Fundação 1.1”, com I-01–I-17 e Seção E, nunca existiu. Os fragmentos eram propostas com origens e graus de ratificação distintos. Não serão procurados, reconstruídos ou elevados a requisitos por seu rótulo. A referência executiva são os 15 critérios F01–F07, S01–S07 e G01 expressamente ratificados, seus oito cenários de G01, Teste de Emancipação, pacote de saída, fator-ônibus e continuidade. Esta decisão não dispensa segurança.

Para S07, o teste deve demonstrar substituição controlada de primitivas sem recriar identidades, memórias ou autorizações. Migração controlada é admissível, mas requer os gates da operação concreta; nenhuma proteção pós-quântica é alegada.

## Escolhas técnicas já feitas pelo Codex

- A candidata de aplicação usa exportação isolada da Megazord em HEAD `f90ad06eb22240f1c58187021898c7c2d4324ad2`, com deltas selecionados e hashes registrados. Isso preserva alterações de outras frentes nas oito árvores. Exportação não é branch, worktree adicional ou integração à main. A composição exata precisa ser identificada, não inferida pelo HEAD sozinho.
- O Connect nativo reutiliza o parser real do importador. Seu corpo foi extraído para módulo puro e compartilhado com a conferência de arquivo/texto. O request original validado permanece separado da prévia, evitando anexar proveniência duas vezes. Autenticação, titularidade, IDs, idempotência e versões continuam no serviço existente.
- A exportação de contexto exige seleção humana e nova leitura autorizada pelo endpoint existente. Falha de autorização ou mudança de versão não usa o cache como alternativa. Um arquivo já exportado não é recolhido por revogação posterior.
- O ambiente autorizado é exclusivamente `digitap-viva01-20261207`: seis containers existentes desse projeto, uma rede e dois volumes. Seus dados são sintéticos e descartáveis, nunca custódia definitiva. Não reutilizar beta, bancos COOP-06 ou recursos de outro projeto.
- Após o primeiro início falhar, foi preservado o PGDATA parcialmente inicializado. A recuperação deve corrigir o dono da chave pgsodium para o usuário real da imagem, executar a inicialização oficial guardada e manter os mesmos IDs, volumes e bytes da chave. Nenhum reset ou descarte é recuperação aceitável. O papel interno do Supabase criado durante bootstrap não é uma conta humana e não serve como evidência positiva de utilização.
- Os gates de preparação, DB isolado, inicialização nativa, stack completa e migrations da aplicação são separados. Um PASS estático não autoriza ignorar um FAIL físico. Revisão independente e hashes da etapa são exigidos.
- Plugin avulso e ZIP experimental não condicionam R1. O scaffold de empacotamento em RED não é distribuível. R2/Skills e R3/MCP não iniciam antes do aceite e decisão humana. DOG-E02 permanece bloqueado para delegação.

## Limites de autoridade

Não houve autorização por este arquivo para produção, publicação, merge, push, commit, novas instalações, recursos adicionais ou dados reais. As operações da VIVA usam suas autorizações específicas anteriores. A release privada e o dogfooding real precisam das condições e autorização próprias, após prova técnica. Credenciais não fazem parte deste pacote no repositório.

## Dependências de IA efetivamente demonstradas na R1

Registro de 07/12/2026; nenhuma integração ou inferência adicional executada para esta conferência. Escopo: evidências da candidata R1. Uso pelo executor de engenharia, presença de SDK/configuração e mocks não homologam um provedor na jornada do produto. Referências: `operations/connect-01/20261207/receipt.json` (`gatesNotClaimed`, `preservedProgress.regression`), `docs/COMO-SELECIONAR-EXECUTORES.md` (ENG-07, limites da amostra) e `UNKNOWNS.md`.

| Recorte comprovado | Condição de substituição demonstrada | Alternativa não ocidental testada | Alternativa a essa alternativa |
| --- | --- | --- | --- |
| Provedor de IA no percurso completo da R1: nenhum com ensaio real comprovado nas evidências consultadas | Nenhuma troca entre provedores homologada. Validação determinística local do arquivo pelo parser canônico foi testada (67 testes de regressão), sem chamada de IA; não comprova obtenção do lote em conta gratuita real | Nenhuma comprovada para a R1 | Nenhuma comprovada para a R1 |
| OpenAI/Codex como executor desta engenharia; política ENG registra amostras limitadas de executores OpenAI, sem equivaler ao uso humano do produto | Troca de modelo no mesmo fornecedor não demonstra substituição de fornecedor. Continuidade sem Codex depende do Teste de Emancipação ainda pendente | Nenhuma comprovada neste recorte de execução | Nenhuma comprovada neste recorte de execução |

O revisor externo indicado pelo fundador ainda não apresentou nesta rodada um ensaio reproduzível da jornada; sua indicação não é homologação de fornecedor. Não serão enumeradas opções de mercado como alternativas testadas. Resultados históricos restritos de outros experimentos só podem ampliar este registro após vinculação de recibo, versão, condições e limite de transferência para R1, sem repetir os experimentos.

**Gate de dependência:** nenhum fornecedor, ocidental ou não, pode ser ponto único obrigatório da operação essencial. A arquitetura do fluxo manual/arquivo evita uma chamada obrigatória a IA no parser; a substituibilidade completa do preparo, a alternativa não ocidental e uma alternativa independente a ela continuam NÃO DEMONSTRADAS. Portanto não declarar independência operacional completa nem esse requisito atendido. A correção deste registro não autoriza novas integrações.

## Recuperação operacional e reuso demonstrado

Após a preparação aprovada, a tentativa única do substituto terminou em FAIL de prontidão, não em PASS nativo: o gate esperava comm=postgres, mas a imagem utiliza o wrapper Nix .postgres-wrapped (comm truncado .postgres-wrapp). A contenção automática deixou7recursos parados e preservou start-db.json; não foi executado catálogo nem migration da aplicação. O wrapper e ELF foram capturados sem execução nos dois containers e comparados por hash/metadados; o pg_control copiado foi lido pela ferramenta17.12 já existente, com estado shut down e sem avisos. Não houve instalação ou acesso aos bancos COOP-06.

A revisão independente aceitou condicionalmente uma prova conjunta de fonte oficial, argumentos atuais, PID/PGDATA/tempo do postmaster, saúde, isolamento e catálogo READ ONLY. Isso dispensa acrescentar capabilities para ler /proc/1/exe; não é atestação criptográfica de processo nem defesa contra host comprometido. A retomada ainda exige executor testado, journal próprio, cluster existente válido, backup do estado material novo, recusa de qualquer reinit e aprovação específica. O parecer condicional não autoriza START. Os31hashes e journal da tentativa anterior permanecem preservados.

A inspeção de catálogo da VIVA foi executada em READ ONLY/ROLLBACK e parou o mesmoDB ao final. PG17.11 confirma bootstrapOID10=postgres; os scripts nativos parciais não podem ser repetidos. Reutilizaram-se o adapter, gates e contenção do supervisor; ENG-07/08 para execução/revisão; e o procedimento local-unblock anterior para identidade, privacidade e distinção entre cópia e restauração. O achado de contenção virou RED/GREEN e permitiu o procedimento de inspeção comSTOP; isso não prova economia causal nem uso físico da Memória Viva, ainda bloqueada.

A alternativa única revisada estaticamente preserva o DB original parado/quarentenado e acrescenta1substituto:7containers totais, no máximo6ativos, mesma imagem, rede e dois volumes; PGDATA separado, POSTGRES_USER correto e data_directory explícito. Os12arquivos de configuração foram recuperados antes da proposta. A alteração física excede a aprovação de6IDs e ainda depende de autorização específica, snapshot e executor/rollback revisados. Nenhum recurso adicional foi criado. Troca de nomes de roles e remoção do original foram rejeitadas por não preservarem equivalência/ID.

A cápsula durável `continuation-r1-20261207T222223Z.tar.gz` preservou1408arquivos com verificação de bytes, SHA256 `96837ec50a732b26b4e253558d2d674ee04104613b5208247205bf992a5b15b6`, sem credenciais ou volumes. Não é restauração, release aceita ou cópia independente do disco. Ver RUNBOOK e recibo da continuidade. Métricas reutilizam ENG-03 e ENG-12, com janela explícita de3turnosroot e custos desconhecidos; não somar snapshots nem confundir cache/reasoning com tokens adicionais. A matriz R1 incorpora a tabela quantitativa e seus limites, sem novos benchmarks.

## Aprendiz local em sombra — decisão de 08/12/2026

O mandato cumulativo autoriza preparação técnica seletiva e um piloto local limitado, sem delegar autoridade ao aprendiz e sem antecipar R2. R1 permanece caminho crítico. Reutilizados ENG-07 (determinístico antes de interpretação), ENG-08 (verificação independente), o parser privado nativo e o recibo da educação Oficina Viva. Não se criaram banco, daemon ou framework de aprendizagem.

Inspeção atual: Ollama escuta somente127.0.0.1:11434; modelos instalados nomic-embed-text137M (somente embeddings), qwen2.5-coder3.1B/Q4_K_M, qwen3 4B/Q4_K_M e qwen3.5 9.7B/Q4_K_M. Nenhum modelo carregado no momento da consulta. Não há gerador abaixo de2B instalado. Mac16GiB; swap4990.50→5069.75MiB. Por cautela, o piloto foi suspenso antes da inferência, preservando prioridade do SQL da R1 e sem descarregar modelos de terceiros.

Candidata educativa em armazenamento privado existente: `~/Library/Application Support/DigItap/PrivateBackups/r1-shadow-learning-prepared-20261208-01.json`. Um registro sintético passou pelo parser real; UUID é placeholder sem autoridade. Estado: preparado; não admitido, não persistido no DigItap, não recuperado por modelo. Nenhuma aprendizagem, substituição de provedor ou economia foi demonstrada.

Próximo lote, quando seguro: separar recuperação determinística, interpretação localizada e verificação de estrutura, fidelidade, conteúdo e autoridade. Verificar suporte real a JSON Schema/think antes de usá-los. Transferência exige correção fundamentada e avaliação posterior em sessão separada, caso inédito sem gabarito prévio; não basta JSON válido. Fontes consultadas para esse recorte: https://arxiv.org/abs/2605.00334 , https://arxiv.org/abs/2602.00887 , https://ijcai.org/proceedings/2026/267 e https://docs.ollama.com/api/chat . Nenhum framework dessas pesquisas foi instalado/adotado.

### R1 — ensaio nativo Auth e piloto local, 08/12
Reutilizados SDK/fonte fixados, caches, init review ENG-08, verificador ENG-09 e supervisão VIVA existente. Minimização nativa preserva actor_id/action/log_type e payload de auditoria no código do banco; não desliga auditoria nem comprova retenção física/ausência universal de dados em logs. Seis casos RED→GREEN e TestContextPASS; fonte e parecer no recibo auth-log-native-receipt.json. Linux/imagem/alteração física precisam de grant próprio.

Dependências efetivamente experimentadas: Qwen2.5-Coder3.1B via Ollama local recebeu uma chamada educativa e terminou por timeout55.005s, sem resposta avaliável. Condição de substituição de executor/provedor: NÃO DEMONSTRADA. Alternativa não ocidental testada com sucesso na jornada R1: nenhuma; esse piloto negativo não a comprova. Alternativa testada a essa alternativa: nenhuma. Codex continua executor de engenharia; não é fornecedor homologado na jornada humana. Não se introduziu integração nova nem dependência obrigatória de IA no parser determinístico.


### R1 — tentativa Linux offline; 08/12/2026

Compilação concluiu; sem nova ampliação de recursos/estratégia. Reusar SDK/cache26 e patchAuth v2.197.0/4eee58f com6GREENnativos, preservando auditoriaDB. A customização é1arquivo deprodução upstream: exige reaplicar/revisar/testar ao atualizar Auth, preservando fonte/pins/rollback; não congelar por conveniência uma versão vulnerável. Imagem privada candidata usará OCIlocal nativo e mesmo builder, sem serviço/dependência novos. ExportarTAR e validar antesload elimina a etapa de exportar uma imagem já importada e não concede runtime. Reusar assertVivaApplicationReady elimina uma política deisolamento concorrente. Complexidade: produto exige privacidade+auditabilidade; dependência introduziu actor_username; ambiente introduziu crosscompile/cache/limites; nossos procedimentos introduziram contenção insuficiente e parser híbrido divergente, corrigidos por testes/revisão. Controles continuam obrigatórios. Ganho causal/economia não medidos; não transferir manutenção ao fundador silenciosamente.


### R1 — imagem bloqueada antes do build; 08/12/2026

A autorização c315 foi reconhecida e registrada; não houve recusa depermissão. O bloqueio é técnico do nosso preflight: leitura obrigatória decontadores excedeu4s; APIping responde eCLIcontadores leva6.856s. Consulta focada image/build-cache tambémnão coube em4s; não repetir a hipótese. Mantidos executor/manifesto byte-idênticos; não ocultar timeout, zerar métricas ausentes, pular gate, limpar cache ou trocar configuração para obterPASS. Nova tentativa exige correção/revisão limitada e hashcorrespondente; orçamentos globais permanecem.
