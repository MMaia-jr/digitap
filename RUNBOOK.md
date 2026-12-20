# R1 — operação e continuidade

Checkpoint R1: HEADf90 e índice vazio preservados; seis serviços VIVA ativos/sete containers, original parado. Frontend restaurado apenas pelo supervisor existente: http://127.0.0.1:60415/login HTTP200 e listenerIPv4loopback. SQL26 e QA autenticado anteriores preservados, matriz6/7F,1/7S,3/8G01 sem promoção. Auth nativo isolado: RED6subcasos, GREEN6subcasos e TestContextPASS; init/deps/binários e readback revisados independentemente. Patch/cápsula durável e desvios em operations/viva-01/auth-log-native-receipt.json. Auth físico continua inalterado e exposição permanece bloqueante. Piloto DigItap local:1chamada/55.005s terminou por timeout; nenhuma resposta/transferência/aprendizagem; sem retry. Próximo efeito depende do pedido auth-log-image-preparation-authorization.json; sem nova imagem/container/SQL nesta rodada. Os demais parágrafos são histórico.

Estado: candidata ainda BLOQUEADA; este runbook não comprova o Teste de Emancipação. Jornada sintética autenticada/persistência/recuperação/reutilização demonstradas nos recibos; segurança integral, release privada e aceite humano pendentes. Nenhum dado real pode entrar na VIVA-01.

## Reconhecer a versão

Na worktree existente `~/projects/digitap-megazord-01-20261205`, execute apenas leitura:

```sh
git rev-parse HEAD
git status --short --branch
git diff --cached --stat
```

A referência desta execução é `f90ad06eb22240f1c58187021898c7c2d4324ad2`, branch `experiment/megazord-01-20261205`, com deltas locais deliberadamente preservados e índice vazio. HEAD sozinho não identifica a candidata. Use os hashes na [matriz](operations/viva-01/r1-homologation.json) e as referências no [board](operations/viva-01/status-board.md). As decisões e limites estão em [DECISIONS](DECISIONS.md) e [UNKNOWNS](UNKNOWNS.md); não há outro contrato Fundação1.1 a procurar.

## Recuperar código e evidências

Candidata atual: `/private/var/folders/sc/f8mvfnb506gcqhgbz9nf7vpr0000gn/T/digitap-viva01-92isl6wf/app`. O caminho físico `/private/var` evita o alias `/var`, que impediu o dispatch de um helper CLI sem produzir recibo. Exit0 sem recibo/pós-condição não é sucesso.

Preservação durável local em `~/Library/Application Support/DigItap/PreservedCompositions/viva-01-20261207/`:

- `continuation-r1-20261207T222223Z.tar.gz`: SHA256 `96837ec50a732b26b4e253558d2d674ee04104613b5208247205bf992a5b15b6`;1408arquivos,18566514bytes; manifesto interno com hashes. Conserva código e evidências selecionadas anteriores a esta atualização documental, sem credenciais/volumes/sessões. O JSON com mesmo prefixo registra exclusões.
- `continuation-r1-delta-20261207T225345Z.tar.gz`: SHA256 `d7bd7e5152a0ce85461b10d0e5fb4ea0909d8173634e8489275a01bf136169d7`;76arquivos,154055bytes. Complementa a cápsula de código com o plano estático53testes, pareceres e checkpoint operacional; não contém rawconfigs privados, volumes ou credenciais. Não é aprovação física.
- `composition-20261207-1653.tar.gz`: SHA256 `3b29f296b49475e50d1d4d952c9d49c6873a3ff4c0f237f1789b581b34403795`; preserva a composição anterior e as dependências cartográficas já autorizadas. Não contém o Connect atual.

Não extrair por cima de uma worktree. Conferir SHA e manifesto antes de qualquer restauração em destino novo autorizado. Os bytes dos arquivos da cápsula foram verificados; execução independente após restauração NÃO foi demonstrada. Cópia no mesmo disco não cobre perda do disco. Não incluir arquivos de runtime privados no repositório ou em um ZIP público.

## Ambiente e diagnóstico atuais

`digitap-viva01-20261207` é exclusivamente sintético e descartável: seis serviços e um DB antigo em quarentena, rede própria e volumes db/storage próprios. Somente127.0.0.1:60451/60452/60454 para API/DB/mail;60415 para a futura aplicação. Nenhuma inicialização de pares, migrations ou seed é permitida por um simples resultado de inspect. Gates exigem identidade/imagem/engine, volume/mount, endereço efetivo, arquivos de configuração/TLS e aprovação com hashes. `::`,0.0.0.0,interfaces estrangeiras ou mounts não autorizados impedem avanço.

O PostgreSQL desta imagem é17.11, distinto do17.12 nativo dos ensaiosSQL COOP-06. No cluster original retido, o papel bootstrapOID10=postgres causou a falha da demissão paraNOSUPERUSER. No substituto atual, o catálogo READ ONLY comprovou bootstrap=supabase_admin epostgresNOSUPERUSER. Não remover journal, trocar nomes de roles, editar catálogos, ignorar a falha ou repetir toda a inicialização. Os scripts parciais do original não serão repetidos. No substituto, a inicialização oficial concluiu uma vez e a retomada comprovou Skipping initialization; as26migrations existentes foram aplicadas uma vez no substituto, conforme bootstrap-viva7.json; não reaplicar.

Sob a raiz temporária acima, consultar `evidence/runtime/recovery-native-init.json`, `native-init-diagnosis.json` e `bootstrap-role-recovery/inspection.json`/`catalog.json`. A inspeção executou BEGIN READ ONLY/ROLLBACK e STOP do mesmoDB, com resultadoPASS_READONLY_CATALOG_STOPPED_PRESERVED. Logs sanitizados mostram `The bootstrap superuser must have the SUPERUSER attribute`. Isso diagnostica esta falha simples sem acesso aos dados de usuários nem a segredos. Não publicar logs brutos.

A proposta de correção e seus testes ficam em `evidence/runtime/bootstrap-role-recovery/proposed-replacement/`; a autorização específica do sétimo container foi concedida e executada com snapshot/readback e pareceres próprios. O DB foi retomado com sucesso, mas isso não homologa Auth, API, aplicação ou restauração. Iniciar os pares e aplicar SQL da aplicação exige os novos gates/pareceres, não os comandos históricos. A contenção já testada para o helper é STOP somente do DB com identidade positiva, mesmo quando um gate compartilhado falha; falha de isolamento continuaFAIL.

## Testes e execução

No diretório da candidata, os comandos existentes são `npm test`, `npm run typecheck`, `npm run lint` e `npm run build`. Eles não instalam dependências, mas escrevem caches/build no destino; não executá-los nas worktrees originais para esta composição. As dependências atuais são reutilizadas e parte delas está fora do repositório. Há REPRO.sh para a suíte local de código, conforme seção abaixo; setup limpo, operação física e Teste de Emancipação continuam não demonstrados. As67regressões aprovadas do Connect e os testes dos procedimentos de recuperação não substituem a suíte inteira, Auth, API, banco ou navegador.

### Verificação do checkout por um comando

Na raiz de um checkout Git do DigItap com as dependências das versões declaradas já presentes:

```sh
./REPRO.sh --check
./REPRO.sh
```

`--check` valida a raiz Git, HEAD/branch, disponibilidade de autoria Git, versão de Node e dependências locais; não inicia a suíte. A execução sem argumentos encadeia TypeScript, lint, a suíte Vitest padrão e build Next com webpack, interrompendo na primeira falha. Não instala, não inicializa serviços, não executa migrations nem chama Docker ou provedores. O ambiente herdado de credenciais e preloads é removido, e arquivos `.env` locais ou vínculo `.vercel` impedem a execução. Não remova esses arquivos para contornar o gate; preserve-os e utilize somente uma composição autorizada.

O script verifica o checkout local com seus deltas, não a exportação isolada da VIVA sem `.git`. Exige dependências previamente disponíveis; não reconstrói o ambiente do zero. Testes físicos de banco, Auth, navegador e aceite humano continuam separados. Não executar a suíte completa/build durante QA ou outra operação crítica: ela escreve caches e `.next`. Ausência de comandos de rede no script não constitui sandbox de rede das dependências. O contrato foi ensaiado com ferramentas falsas delimitadas, e `--check` passou no checkout real; a suíte completa/build não foram repetidos nesta rodada. HEAD sozinho não identifica os deltas: conferir a matriz e seus hashes antes do aceite. Isso reduz a lacuna de reprodução, sem aprovar o Teste de Emancipação.

Não usar `npm run dev` como atalho para a VIVA: ele usa outra porta/perfil. A aplicação60415 usa exclusivamente o supervisor e o ambiente mínimo revisados, sem produção ou inferência paga. Contas de QA são exclusivamente sintéticas; senhas não integram este documento.

## Jornada, release e rollback

A jornada humana a homologar é Auth → importação privada → recarga → nova sessão → recuperação → reutilização, com controles negativos e os8cenáriosG01. Os cenários coletivos são avaliados separadamente. A matriz conserva os15critérios e não converte simulação ou HTTP200 emPASSA.

Não existe release privada aceita, procedimento de deploy homologado ou rollback de release demonstrado. Push/merge/deploy/reconexãoVercel estão fora da autorização. No estado atual, rollback executado foi contenção porSTOP, preservando volumes e o estado parcial. A proposta de substituição exige prova de recuperação própria; restaurar o checkpoint falho não significa restaurar disponibilidade. Nunca aplicar DROP/reset/prune para obterGREEN.

## Teste de Emancipação — execução humana pendente

Marcos deve demonstrar do estado limpo: setup; suíte completa por um comando; jornada completa; diagnóstico de falha simples; reversão de release; início do incremento seguinte usando somente documentação. Nenhum desses seis passos recebeu aceite humano nesta execução. Setup, REPRO, Auth/persistência e release estão bloqueados; diagnóstico possui evidência técnica, mas não foi exercido por Marcos. Fator-ônibus≥2 e continuidade de R2 ainda não comprovados. R2/R3 não se iniciam por este documento.


### R1 — tentativa Linux offline; 08/12/2026

Compilação Linux concluída: binário b5673722…da77238,55.687s,total280.286s; nunca executado. Próxima operação preparada em auth-log-image-creation-authorization.json: um único grant cobre gerar arquivo, verificar e importar1imagem; nenhuma trocaAuth autorizada. Scripts e provas permanecem privados e serão preservados em cápsula; são VIVA/Mac específicos, não um instalador portátil homologado. Ainda faltam execução física, restore/Emancipação humana e release privada. Login sintético: http://127.0.0.1:60415/login; não admitir dados reais.

Preservação desta rodada: cápsula privada `~/Library/Application Support/DigItap/PrivateBackups/viva-r1-auth-linux-ready-20261208.tar.gz`,59artefatos,117110535bytes,SHA256 `76c1c32afae6b8a478fe33ddc6067ab6086f39af7724630e3f3a8782364aaa38`; manifesto e leitura porarquivoPASS. Inclui binário, contexto, baseOCI e controladores/testes. Não comprova restore operacional, nem setup limpo ou Teste de Emancipação. Pedido de imagem é o próximo efeito; não executar o binário ou substituir Auth por esta aprovação.


### R1 — imagem bloqueada antes do build; 08/12/2026

Tentativa de imagem c315 autorizada, porém BLOCKED no preflight IMAGE_ENGINE_COUNTERS: consultaGETsystem/df limitada a4s não retornou; CLI nativa levou6.856s. Nenhum build/load começou. Preserve image-creation.json, registrado pelo agente após exceção antes da abertura do journal pelo executor; não repetir o comando sobmesmos paths/hash. Auth original permanece ativo semreinício. Próxima revisão deve tratar só coletor/retomada, com testes e novo manifesto revisado.
