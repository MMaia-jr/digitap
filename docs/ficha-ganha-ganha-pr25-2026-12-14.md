# Ficha ganha-ganha — PR #25: home por intenção + proposta Hylo

Retroativa, 14/12/2026, pela auditoria da rotina (PR #26). Não altera
código, não autoriza merge/deploy/execução física.

1. **O que tem pra ensinar** — Reutilizar antes de reinventar, com prova:
   a necessidade nativa do DigItap é amarrada a projeto e nasce privada;
   o `request` do Hylo (HYLO-04, PASS_SCOPED sintético) é publicação
   direta com editor, audiência e recuperação. Comparar esforço total
   (integração, segurança, manutenção), não proximidade do código próprio.
   Custo: depender de upstream pesado (Postgres/PostGIS+Redis) e da
   dependência comercial Virtuoso, ainda não resolvida.
2. **O que tem pra aprender** — Se a intenção sobrevive ao login até o
   editor nativo em execução física local (A0 autorizado ao Codex, sem
   resultado ainda nesta ficha); fricção de quem chega sem comunidade
   (`request` exige grupo/membership); pt-BR, idempotência no servidor,
   identidade integrada. Próximo experimento: a prova A0 única com critério
   de parada pré-registrado.
3. **O que aprendeu (e com quem)** — Com Marcos: "se a gente se perguntar
   o que Hylo tem que digitap nao tem... Hylo sai ganhando" — não se
   agarrar ao código próprio senão como inspiração. Com Codex/ChatGPT:
   suspender a extensão E4 de necessidade avulsa; Tracks & Actions existe
   no código, não homologado — não construir minicurso antes de ensaiar.
   Correção própria registrada: meu desenho B virou alternativa histórica.
4. **Como foi feito** — Home por intenção sobre a candidata PR #22 (seis
   intenções, estados honestos, testes da camada; suíte Vitest/CI sem
   evidência completa); defeito confirmado no código (`pedir-ajuda` cai em
   descoberta `/encontros`, visitante perde a intenção no login); proposta
   de experiência única e diálogo A/B/C nos comentários da PR. Tempo
   exato e iterações descartadas: `null`.
5. **Modo de fazer** — Recuperar patrimônio (PR #22/#24, HYLO-02/03/04) →
   verificar no código onde a intenção quebra → comparar nativo × externo
   em esforço total → menor prova focal com aceite mensurável (publicar
   autorizado, reencontrar após nova sessão, duplo clique = 1 registro,
   nada público sem ato de tornar visível). Caso negativo: FAIL honesto
   reabre B/C.
6. **Modo de usar** — Hoje: ler proposta + diálogo na PR para julgar;
   não é produto usável, não há integração Hylo–DigItap, aceite humano
   nem homologação. Não esperar publicação real a partir desta PR.
7. **Onde quebra / não copiar** — Funcionalidade existente no Hylo não é
   capacidade nossa (formação, governança, financiamento não ensaiados);
   não transplantar HTML como backend concorrente, não fundir bancos,
   MCP não substitui autenticação; conclusão de trilha ≠ competência.
