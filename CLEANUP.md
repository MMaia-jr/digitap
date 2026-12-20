# R1 — retenção e limpeza controlada

Nenhuma limpeza é autorizada por este arquivo. Não excluir recursos ou evidências enquanto R1 e rollback estiverem pendentes.

- Preservar os sete containers: `digitap-viva01-20261207-{db,auth,rest,kong,storage,mail}` e `digitap-viva01-20261207-db-preserved-nativefail`, a rede e os dois volumes db/storage. O único substituto2323c2db… foi criado sob autorização específica; originale47cbb3e… permanece em quarentena. A tentativa inicial foi contida e a retomada posterior PASS deixou somente o substituto saudável; cinco pares não iniciados. Nunca exceder7containers/6ativos, criar outro substituto ou habilitar dois escritores. Não remover volumes, journals, chavepgsodium ou templates/TLS para contornar gates.
- Preservar a candidata e a raiz temporária documentadas no RUNBOOK enquanto houver artefatos necessários fora da cápsula durável. `runtime/compose.private.json`, `runtime/app-env.private.json` e `runtime/inputs` contêm configuração/segredos sintéticos: não publicar, copiar para Git ou distribuir. As cápsulas de código sem segredos não os preservam. A cápsula operacional privada de08/12 preserva runtime e segredos exclusivamente sintéticos, foraGit,0700/0600 e NUNCA distribuível; há backup físico privado verificado dos volumes/artefatos anteriores à preparação, que não comprova restauração operacional. O child r1-native foi criado posteriormente; não confundir seu estado atual com o snapshot anterior. Reconstrução limpa ainda não foi demonstrada.
- `config-private/` e `config-includes-private/` sob a evidência de recuperação são cópias privadas de diagnóstico. Não tratá-las como material distribuível. Catálogo de leitura contém metadados, não conteúdo de memórias.
- Manter as cápsulas e manifestos duráveis fora de Git, sem substituí-los silenciosamente. A cópia no mesmo disco não substitui backup independente; restauração não foi comprovada. Política de retenção definitiva permanece pendente.
- Nenhuma identidade sintética de teste humano foi criada pela jornada R1. Quando houver, registrar IDs/retenção em evidência privada, sem senhas no pacote e sem usar contas pessoais.
- Não foi criada branch/worktree por esta rodada. Preservar as oito árvores e suas alterações, os bancosCOOP-06, beta, produção e recursos de outros projetos. Não executar reset,stash,prune ou limpeza indiscriminada.
- Não há plugin R1 aprovado para distribuição nem MCP real autorizado. DOG-E02, COOP-02 e publicação territorial/documental mantêm seus gates.

Limpeza futura exige inventário pelo manifesto da versão efetiva, confirmação de snapshot/restauração e autoridade para cada recurso; este texto não automatiza exclusões ou expiração de credenciais.

### Artefatos retidos desta rodada — não remover automaticamente
SDK/caches/fonte/binários isolados em auth-log-build; patch e30artefatos preservados foraGit na cápsula viva-r1-native-auth-privacy-20261208.tar.gz em PrivateBackups, com manifesto/readback. Não é restauração operacional. Piloto e preparação educativa permanecem no mesmo armazenamento privado existente; não importar como conhecimento admitido.

Contadores criados involuntariamente pelo primeiro gofmt em ~/Library/Application Support/go/telemetry/local: gofmt@go1.27.4-go1.27.4-darwin-amd64-2026-12-08.v1.count e weekends. Nenhuma remoção executada ou autorizada. Nenhum container/volume/imagem criado pelo ensaio Auth. Frontend60415 permanece disponível para uso exclusivamente sintético; contenção usa somente o supervisor/processo próprio, nunca limpeza da stack.

R1 tentativa Linux08/12: preservar auth-log-build/evidence/linux-binary-build.json/.log e revisão; cápsula privada viva-r1-auth-linux-blocked-20261208.tar.gz verificada. Nenhum binário Linux foi criado; nada remover automaticamente.

R1 cache/storage08/12:26módulos/caches e temporários preservados; não limpar nem mover para contornar o cap. Novo pacote privado viva-r1-auth-cache-storage-stop-20261208.tar.gz contém controladores/testes/logs/pareceres, manifesto/readback; não inclui cache integral. Observador de recursos encerrou, grupo compilador84244 sem membros; nenhum binário produzido. Sem serviço temporário permanente.

R1 Linux pronto08/12: preservar `viva-r1-auth-linux-ready-20261208.tar.gz` privado (59artefatos/readback),binário/contexto/baseOCI e controles em auth-log-build. Observador e compilador encerrados; nenhuma imagem/container/volume/rede novos. ConfigCLI temporária semauths fica somente em auth-log-build/docker-config; nenhumalteração global autorizada. Não apagar caches ou cápsulas por rotina; helpers/Nodegate continuam VIVA/Mac específicos.


### R1 — imagem bloqueada antes do build; 08/12/2026

Preservar image-creation.json, diagnósticos decontadores e image-resources.json/image-watch-stop. Observador próprio encerrado; nenhuma imagem/container/volume/rede novos. Cápsula incremental privada viva-r1-auth-image-preflight-blocked-20261208.tar.gz verificada. Não remover marcadores para forçar retry sobmanifestoantigo.
