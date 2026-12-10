# Proposta de checkpoint e PR

Mensagem: `feat(experiments): preserve territorial ASCII proposals`

Branch: `experiment/patrimonio-vivo-02-eng-review-20261210`.
Base local: `787832d218410f1578898b11d4adc76ee95838fa` (`origin/main` local; atualidade remota não confirmada).

O checkpoint local é uma candidata para revisão. Não altera o aplicativo do MVP e não autoriza merge ou publicação de site. O índice contém somente duas pastas de experimento, sua operação ENG e referências documentais explicitamente selecionadas. Caches, perfis de navegador, dados privados, logs brutos e a ancestralidade pendente do MVP ficam fora.

## Abertura remota preparada, ainda bloqueada

Antes de enviar: revalidar base remota, identidade/escopo Git e controle efetivo dos consumidores de eventos de push; preservar `vercel.json` e não reconectar Git/deploy. A rede da sessão impediu esse preflight. Não usar a configuração versionada sozinha como prova atual de guard remoto.

Uma vez satisfeitos os gates e mantida a autorização humana desta tarefa, os comandos da proposta são:

```sh
git push origin HEAD:refs/heads/experiment/patrimonio-vivo-02-eng-review-20261210
gh pr create --repo MMaia-jr/digitap --draft --base main --head experiment/patrimonio-vivo-02-eng-review-20261210 --title "feat(experiments): preserve territorial ASCII proposals" --body-file operations/patrimonio-vivo/experimento-02/PR_BODY.md
```

Esses comandos não foram executados como forma de contornar o preflight bloqueado. A URL da PR permanece null no recibo. Não executar merge/deploy como consequência de abrir a proposta.
