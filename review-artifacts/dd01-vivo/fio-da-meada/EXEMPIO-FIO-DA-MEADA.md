# Exemplo preenchido — Fio da Meada (DD-01 / Cartão Vivo)

Snapshot de referência: antes do commit deste kit. Antes de usar, conferir branch/HEAD e revalidar fontes. Este exemplo não é segundo Journal nem prova de melhoria.

## Identidade/escopo

- Missão: primeira realização local do Cartão Vivo e aprendizado de retomada/economia na DD-01.
- Branch: `hermes/card-vivo-20261229`; base documental conferida `5fdf4f9d536120a1c0ce64aeeeeb2c064a81e38f` (árvore `9e986d33721a223a1dd46b369e1b55c0ff22721b`); pai `9df1cc5b48ccaf6cd51737eecc1797f1006dbf32`.
- Ambiente: local/loopback quando necessário; sem servidor subido nesta rodada; sem navegador automatizado; sem Supabase/auth/banco local.
- Foco: Marcos e as IAs; sem pessoas de fora agora.
- Autor da leitura: Hermes, como participante/revisor; não como autoridade final.

## Objetivo

Usar o kit no início da próxima sessão para que Marcos e/ou uma IA retogem o estado atual sem repasse manual de contexto, sem inventar persistência e sem repetir provas aprovadas. Critério observável: a próxima ação é clara, o estado/fonte é conferível e o retomador não precisa que Marcos transporte a conversa para saber o que fazer.

## Estado vigente

- A página `/cuidar-de-nos` existe como entrega real Next.js, com leitura humana primeiro e leitura para inteligências em `<details>`; estado “Pronto para conferir”; decisão “Nenhuma decisão registrada”; sem botão operacional de decisão.
- Não há Supabase/auth/banco local nesta sessão; `dd01-pg17` é PostgreSQL 17.11 genérico, não o perfil do app. `/meu-espaco/ideia` exige login/banco. Não há prova de persistência/reaparecimento após recarregar.
- Servidor local desligado; não há navegador, avaliação visual/a11y manual nem teste automatizado da página nova.
- O teste focal `coop-vivo-card.database.test.ts` está registrado como 1/1 PASS em 3,74 s, com 1 preparação/1 contribuição, mesmo ID recuperado, revogação negada e sem duplicação. É fixture descartável, identidade sintética, rota in-process, sem modelo/rede/hospedagem.
- Classificação registrada: `LOCAL_DELIVERY_PARTIAL`. DD-01 integral, IA autônoma, persistência no app e utilidade humana não declaradas concluídas.
- Contrarrevisão GPT/Sol pendente sobre o delta; revisão humana/experiência de `/cuidar-de-nos` também pendente. Não convertar relatório ou comentário em aceite.
- Protótipo read-only `cuidar-de-nos-readonly.html` é estudo/representação, não o app; não lê Journal e não simula persistência.
- Ficha/roteiro de teste humano e mapa da frente 3 são artefatos de estudo; não foram executados com pessoas de fora.

## Decisões

- Prioridade: chegada humana/Praça e retomada, não nova página ou segundo motor.
- O Cartão é visão/projeção; não é dono do estado; não criar Journal/aplicação/motor paralelo.
- Sem merge/deploy/Beta/produção/migration/cron; sem novas PRs; sem Astra/Codex/subagentes/inferência paga; sem novas dependências; sem pessoas de fora agora.
- Se o próximo passo exigir código/autorização/ambiente novo, parar e propor; não executar por conta própria.

## Evidência

- Commit/árvore de referência: `1926319194c13d2c2ba4995decbade336144e144` / `f6e8c532be70ae4ea4c9c5ff63b17e6b9a9836d3` (implementação); `5fdf4f9d536120a1c0ce64aeeeeb2c064a81e38f` / `9e986d33721a223a1dd46b369e1b55c0ff22721b` (docs/evidências).
- Teste focal: `tests/integration/coop-vivo-card.database.test.ts`; resultado registrado 1/1 PASS 3,74 s. Não repetido nesta rodada (não afetado).
- Artefatos: `review-artifacts/dd01-vivo/cuidar-de-nos-readonly.html`, `ficha-teste-humano.md`, `roteiro-teste-humano.md`, `frente3-mapa-estudo.md`, `meta-prompt-ciencia-movimento-pratica.md`, `sonho-hermes-registro.md`.
- Referência visual Muse preservada em `review-artifacts/dd01-vivo/cartao-vivo-muse.png`, SHA-256 `6726c22d1ed51ec34cc122a03f782aed4d07738f75b9411c5fdf1a5d2faa57ae`.
- `evidence.json`/`manifest.json` anteriores registrados; revalidar antes de citar após alterações.

## Perguntas abertas

- O kit melhora a retomada por outra mão sem repasse? Ainda NÃO DEMONSTRADO; precisa uso real e observação.
- A página lê Journal/estado? Não; é representação. A leitura do Journal não está demonstrada.
- A decisão persiste no app? Não há caminho local para demonstrar.
- Qual a acessibilidade/visual real? Não verificado sem navegador.
- Qual custo/tempo/tokens? NÃO MEDIDO.
- Há usuário externo? Fora de escopo agora; não simular.

## Próxima ação

Usar `FIO-DA-MEADA-KIT.md`, este exemplo e `METAPROMPT-RETOMADA.md` no início da próxima sessão, com Marcos e/ou uma IA. Uma rodada só. Sem código, sem servidor, sem pessoas de fora. Observar: tempo para localizar estado, perguntas para Marcos, relatórios redundantes, clareza da próxima ação e separação fato/hipótese/evidência. Se não ajudar, corrigir ou descartar; não criar burocracia.

Responsável por papel: Marcos decide; Hermes revisa/participa; IA executa só sob autorização; nenhum autoaprova. Próximo ato: retomada/observação, não implementação.

## Limites/custo

R$0 adicional contratado/observado. Tempo humano, tokens e faturamento NÃO MEDIDOS. Sem custo/medição inventada. Sem Beta/produção/merge/deploy/migration/cron. Sem novas dependências/infra. Sem dados pessoais/credenciais no exemplo público.

## O que não fazer

Não dizer que a decisão persiste; não afirmar DD-01 integral/autonomia/utilidade humana; não usar o protótipo como app; não criar segundo Journal/motor; não simular usuário; não prometer que o kit resolve contexto permanentemente; não transformar este exemplo em autoridade nova.

## Aprendizado

- Documentação não é execução; página/artefato não comprova persistência.
- Um estado, duas leituras; humano primeiro, técnico sob demanda.
- Reutilizar antes de construir; evitar segundo mecanismo.
- Erro/limite registrado com dignidade; melhora só com efeito observável.
- Retomada se prova pela ação posterior, não pela existência do handoff.

## Prompt de retomada (colar)

Conferir Git/HEAD, Status/Handoff vigentes e autorização antes de agir. Use este kit como view, não como nova fonte de verdade. Separe fato/hipótese/decisão/representação; marque `NÃO VERIFICADO`/`NÃO MEDIDO` quando faltar. Escolha uma próxima ação nominal, responsável por papel e condição de retomada. Não repita prova aprovada, não altere estado sem autorização, não crie segundo motor, não simule usuário, não prometa autonomia/utilidade. Ao retomar, registre apenas o resultado novo e o que continua não provado.

## Validação

A retomada só é demonstrada quando outra mão executa a próxima ação usando o kit, sem transporte humano evitável, e o resultado novo é registrado. A existência do documento não prova retomada. Nesta rodada, `NÃO DEMONSTRADO`; custo/tempo `null`/`NÃO MEDIDO`.
