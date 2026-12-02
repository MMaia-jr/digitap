# CONS-01 — mandato executivo de 02/12/2026

Reutiliza C00–C11 e o checkpoint `eaf9034f576fe84958edc512df9e7b9925fd9527`; não reabre consolidações. Os recibos passados ficam intactos. O commit que contém este registro identifica os bytes locais; publicação não presumida.

- **A — recuperação independente:** [PASS no input público fixo](recovery.json), executor com `fork_turns=none` e consultas somente remotas. Primeira tentativa com exposição a metadados locais ficou PARTIAL; segunda, sem essa exposição, recuperou identidade, missão, requisitos, patrimônio, autoridade, limites e supersessão temporal na Issue. Não é prova de inteligência real do produto ou segurança integral.
- **B — Git/Vercel:** [configuração nativa preparada](../../../vercel.json); JSON e fragmento oficial `git` válidos. Um projeto conectado, raiz do repositório, beta sem vínculo, zero hooks retornados no recorte. Controle operacional e segurança da primeira introdução sob requisito de zero deployment permanecem **BLOCKED**. Não aprovar por sintaxe ou silêncio momentâneo. [Recibo](git-control.json).
- **C — integração:** não executada, depende de B. Treze commits remotos preservados; nenhum PR, merge ou push experimental.
- **D — encerramento:** CONS-01 permanece ativa com impedimento material. Checkpoints locais refletem o mandato atual; históricos/recibos preservados. Sem encerramento integral.
- **E — direção produtiva:** próximo recorte no [Roadmap existente](../../../sitrep/PROJECT_PLAN.md); nada de produto implementado. Frente empresarial paralela/primeiro cliente pagante permanecem hipóteses a confirmar; sem pesquisa ou contato novo.

## Decisão externa indispensável

Autorizar especificamente a desconexão **somente do vínculo Git** entre o projeto Vercel DigItap e este repositório, preservando projeto, deployments, aliases/domínios, DNS, certificados, bancos, autenticação, variáveis e serviços. Foram retornados zero Deploy Hooks. Não reconectar automaticamente: a reconexão também pode disparar efeitos e exige decisão própria. O mandato de commits/PR/merge não abrange essa alteração externa. Nada foi desconectado.

`git.deploymentEnabled:false` é a solução versionada preferencial. Falta estabelecer a introdução controlada do primeiro commit e verificar eficácia por evidência positiva, sem deployment experimental. Com guard externo autorizado e verificado, a execução mandatada pode prosseguir; não é necessário novo ciclo de planejamento documental.

## Evidências e reversão

[Recuperação](recovery.json), [controle Git](git-control.json), [artefatos](artifacts.json). IDs/metadados brutos e relatórios completos ficam em recibos locais protegidos. Não se exportam secrets, corpus pessoal ou fontes de licença pendente. Métricas ausentes permanecem `null`. Retrabalho: uma tentativa limitada de recuperação e duas tentativas de schema completo, preservadas como limitações; testes de produto não repetidos.

Remover a configuração publicada restaura o padrão permissivo e pode disparar deployment no próprio push. Não tratar reversão remota como neutra. Produção, deployments e demais recursos não foram modificados nesta execução.
