# Ficha ganha-ganha — PR #24: ciclo entre IAs + HYLO-04

Retroativa, 14/12/2026, pela auditoria da rotina (PR #26). Não altera
código, não autoriza merge/deploy.

1. **O que tem pra ensinar** — Continuidade se prova por recuperação sem
   transporte humano: pacote no repo, sessão nova retoma, revisão
   independente dá veredito (PARTIAL, não PASS enfeitado). E laboratório
   sintético com escopo nomeado (HYLO-04 PASS_SCOPED) vale mais que
   demonstração sem limites. Custo: evidência parcial exige disciplina
   para não ser lida como homologação.
2. **O que tem pra aprender** — Fechar o ciclo: retomada por outro modelo
   só pelo repo, com aceite entre contribuintes; causa única do splash do
   Hylo não isolada; relatórios/capturas do HYLO-04 seguem locais no Mac
   (hashes permitem reconciliação, não auditoria remota integral).
3. **O que aprendeu (e com quem)** — Com Marcos: o gargalo é realização de
   ponta a ponta, nem entre IAs ela fecha sem ele transportar contexto.
   Com Codex: jornada nativa do Hylo funciona no recorte (login,
   necessidade, oferta, comentários, recuperação, mobile após RED→GREEN,
   revogação). `request`↔`offer` é associação textual, não acordo.
4. **Como foi feito** — Definição de produto em uma página, pacote do
   primeiro ciclo com SHAs, revisão independente, vínculo HYLO-04 →
   PR #25 sem reconstruir contexto. Build/suíte upstream integrais não
   executados; tempos exatos `null`.
5. **Modo de fazer** — Escrever o pacote recuperável (estado, autoridade,
   aceite, limites) → outra sessão/inteligência retoma só dele → revisor
   independente classifica PASS/PARTIAL/FAIL com evidência. Caso
   negativo: se a retomada pedir contexto ao fundador, o ciclo não fechou.
6. **Modo de usar** — Ler como evidência e ponto de retomada; não é
   integração Hylo–DigItap, aceite humano, deploy ou homologação.
7. **Onde quebra / não copiar** — Não promover PASS_SCOPED a prova de
   produção; não duplicar objeto realização; não adotar fork inteiro do
   Hylo por padrão.
