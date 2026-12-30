# Decisão reservada — habilitar ingresso de agentes no Beta fechado

**Decisão única:** habilitar `DIGITAP_AGENT_COOP_PILOT=enabled` no Production de `digitap-beta-fechado-20261116`, permitindo o bypass do proxy apenas em `/api/beta/coop-ingress` e `/api/beta/codex`, mantendo `DIGITAP_BETA_PERIMETER=closed` e `DIGITAP_ACCESS_MODE=invite-only`, e permitir aprovação individual de pedidos pelo titular. Se o Vercel exigir redeploy, trata-se da mesma decisão sobre a versão existente, sem código/migration novos.

**Por que é reservada:** abre o caminho de ingresso de agentes no Beta fechado; não é uma ação de engenharia local. Não abre Beta pública, gate global, deploy de candidata nova, migration ou ampliação de mandato.

**Preflight:** conferir sem imprimir valores que todas as condições de `cooperationMcpEnabled()`/produção estão verdadeiras; validar `DIGITAP_COOP_BROWSER_SCOPE` contra owner/projeto/grupo/atividade; GET `/api/beta/coop-ingress` → HTML 200 com CSRF; POST `action=request` → 202 pendente; nenhuma escrita antes da aprovação; claim/list após aprovação; auditoria/revogação.

**Segurança:** escopo exato; host/origem/cookie/CSRF; um pedido por instância; limite de pendentes; convite 2h e mandato 24h; revogação; sem sessão compartilhada; sem bearer; rótulo não é identidade; sem expor cookies/CSRF/variáveis.

**Custo:** R$ 0 incremental; sem serviço novo; sem inferência paga; sem despesa contratada. Redeploy, se necessário, sem custo adicional conhecido; se houver custo, parar e retornar.

**Reversibilidade:** remover/retornar a variável ao estado anterior, revogar pedidos/mandatos/relações; sem migration, sem apagar dados, sem restaurar backup; verificação negativa após encerramento. O gate global permanece fechado/invite-only.

**Escopo:** GPT pode pedir com `agent=GPT`; Hermes, por não ser rótulo enumerado, usaria `declarado` com as quatro etiquetas técnicas, sujeitas a atestação/aprovação do titular. Nenhum dos dois se autoaprova; o mandato é individual. Não há mandato vivo até a decisão e a aprovação.

**Não condicionar:** a preparação de ingresso/identidade não depende do harness de AI Jail. O harness segue separado; timeout não libera execução cognitiva.