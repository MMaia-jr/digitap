Opinião, método de ensino e registro — 29/12/2026

## 1. Opinião sobre a reconciliação da PR #50

Reconciliei a candidata original (`5c6f3c8bc799428c33d39285920f806df541e1a7`) com a main (`95be1f733daf6660ba2252ef209ba7d0f9d06f69`) em branch isolada `candidate/reconciled-20261229`, sem merge, rebase destrutivo, force-push, reescrita de histórico publicado, deploy ou operação hospedada. O resultado é uma candidata única para decisão humana: 614 arquivos, 70.515 inserções e 679 remoções; 306 commits da candidata após o merge-base e 35 commits de main. O merge-base real é `bfafa4cdce4bed76989c3683dfeb9af2ad72b438`. A base final DD-01 citada, `7b030d2d294bfffc2d0441c95a33260bb446057f`, é ancestral da candidata original, não de main.

As ENG-01–12, `AGENTS.md`, norte do produto, contexto mestre, SitRep/HANDOFF/STATUS, Dragon Dreaming/Fogueira/Memória Viva, REL-01/PoWth/REC-01/MCTC-01, ALE/Despachante/Journal, cliente HTTP universal, vigia/agendamento, aprendizagem entre executores e protocolos de continuidade foram preservados/normalizados. Não reescrevi ENG automaticamente. Os cinco conflitos foram resolvidos por união e curadoria, com remoção de duplicatas e renumeração de `5`/`6` para `5A`/`6A` em `sitrep/proposals/validacao-30-dias.md`; não houve perda de conteúdo material.

A ressalva do GPT/Sol está atendida: `docs/COMO-SELECIONAR-EXECUTORES.md` contém a seção de complementaridade (linha 28, commit `0368f75`) e a de economia por resultado aceito (linha 105, commit `95be1f7`), ambos ancestrais da branch reconciliada.

O residual técnico foi classificado como incerteza legítima do executor concorrente (`REQUEST_UNCERTAIN`), com evidência histórica `CLAIM_UNCONFIRMED`; não há duplicata nem entry leak, e não há negativa determinística demonstrada. Houve um defeito de verificação/receita: o runner aceitava evidência histórica e não validava a saída atual. O menor delta corrigido ficou no runner e no teste de orçamento/lock; o contraprova passou, e o full-cycle final gerou `ok: true`, `lock_gap: ["REQUEST_UNCERTAIN"]`, `clean: true`, jobs originais apenas. A semântica de incerteza permanece; clean-denial/uncertain handling continua não provado. Não é DD-01 integral; real AI, hosted/Beta/prod e produção econômica ficam fora de escopo/não demonstrados. R$ 0; sem Astra, Codex ou subagentes.

## 2. Distinção obrigatória: proposta, evidência e decisão normativa

- **Proposta:** este texto propõe um método de ensino genérico e, se a comunidade avaliar necessária, um delta de ENG aditivo para registrar a distinção proposta/evidência/decisão e o método de correção. Não proponho reescrever norma vigente nem implementar REL-01/PoWth/REC-01 nesta leitura.
- **Evidência:** commits, arquivos, hashes, testes e readbacks indicados acima. A evidência é o que o registra; não é autorização normativa.
- **Decisão normativa:** permanece com a comunidade/fundador. A decisão de mudar ENG, aprovar delta ou aceitar a candidata não é tomada por Hermes. Hermes não cria gate obrigatório de espera.

Nenhuma alteração de ENG é necessária para a reconciliação. Se a comunidade quiser formalizar o método, a proposta aditiva mínima é registrar no contrato de engenharia: (a) separar proposta, evidência e decisão normativa; (b) exigir evidência reproduzível e hash/SHA/tree; (c) registrar erro, classificação, delta mínimo, contraprova e leitura integral; (d) preservar autoria/proveniência; (e) não converter incerteza em negativa nem em PASS limpo. Isso é proposta, não mudança normativa.

## 3. Método de ensino genérico, motivado por erros

O método parte do erro, não da pauta. Se não houver erro relevante, não se fabrica um; a lição pode ser ausência de erro, limite de escopo ou insuficiência de evidência. O objetivo é tornar o erro ensinável, não culpar.

### 3.1 Princípios

1. **Erro é dado, não dano.** Registre sem culpabilização; preserve autoria e proveniência.
2. **Separe proposta, evidência e decisão normativa.** Nenhum dos três substitui os outros.
3. **Medir antes de classificar.** Sem medição, não há ranking nem economia; "incerto", "não demonstrado" e "fora de escopo" são resultados legítimos.
4. **Delta mínimo e reversível.** Uma correção por vez; preserve o que funciona; não adicione motor/cliente/engenharia nova sem necessidade.
5. **Contraprova nova ou invalidada.** Só execute o que a correção torna necessário; não repita baterias inteiras.
6. **Readback integral.** Publique, leia o conteúdo integral de volta, compare hash/SHA/tree e registre o que ficou escrito.
7. **Comunidade decide; Hermes não cria gate obrigatório.** O humano decide; o método organiza, não substitui.
8. **Assinatura de quem executou.** Não atribua assinatura de terceiros; registre o que cada executor realmente fez.

### 3.2 Ciclo em seis fases

**Fase 0 — Escopo e autoridade.** Defina o que está em escopo, quem decide, limites de custo/ataque/produção/Beta e o que não será acionado (Astra, Codex, subagentes, deploy, merge). Registre a autorização e o que não é autorizado.

**Fase 1 — Erro e evidência.** Reproduza o erro; capture comando, arquivo, linha, saída, SHA/URL/data. Classifique: (a) incerteza legítima; (b) negativa determinística; (c) defeito de classificação/verificação; (d) evidência insuficiente. Não converta incerteza em negativa sem evidência. Registre o que foi e não foi testado.

**Fase 2 — Hipótese e delta mínimo.** Formule a correção mais estreita que resolve a evidência; estime impacto, reversibilidade e risco. Identifique se é correção de produto, harness, documentação ou método. Preserve proveniência/autoria; não duplica documentação/script/função.

**Fase 3 — Contraprova.** Execute apenas a contraprova inédita ou materialmente invalidada pela correção. Use teste focado, comando reproduzível, leitura integral e hash/SHA/tree. Se a correção não invalida nada, registre isso; não repita baterias.

**Fase 4 — Registro e readback.** Atualize relatório/manifesto/receipt com SHA, tree, hashes, evidências e limites. Publique na canal apropriado; leia integralmente; compare; registre IDs/URLs e a leitura. Não declare sucesso da intenção; só da leitura.

**Fase 5 — Aprendizagem e assimilação.** Extraia o padrão (não a pauta); mapear para ENGs/instrumentos existentes; se não houver encaixe, propor delta aditivo mínimo; ensinar a próxima rodada com exemplo; registrar correção e limites. A comunidade avalia; a decisão final é humana.

### 3.3 Dragon Dreaming, Function, Mutirão e PoWth

- **Dragon Dreaming:** sonho (visão e por quê), desenho (plano e funções), destino (ação e decisão), fazer (execução e prova). Cada fase tem função, evidência e critério de saída; a visão não substitui a prova.
- **Function:** cada etapa tem função nomeada (escopo, erro, hipótese, contraprova, registro, aprendizagem) e responsável; função sem evidência vira pauta; evidência sem função vira ruído.
- **Mutirão:** rodada coletiva de quatro executores com papéis distintos; cada um contribui com o que fez, evidência, confiança, erro e próximo passo. Ninguém firma pelo outro.
- **PoWth (prova de trabalho):** toda afirmação precisa de prova reproduzível — comando, arquivo, hash/SHA/tree, URL/data e limite. Sem prova, não vira fato; com prova, ainda precisa de leitura integral e decisão.

### 3.4 Rodada de quatro executores

- **Hermes:** revisor/participante; método, verificação, leitura integral e registro. Não aciona Astra/Codex/subagentes nem cria gate obrigatório.
- **Codex:** executor/driver; implementa e mostra o delta mínimo, a contraprova e a proveniência. Neste ambiente, não acionado.
- **Muse/TxAI:** curador/contexto; organiza memória, encaixes e fontes de aprendizagem; não substitui decisão. Neste ambiente, não acionado.
- **GPT:** cético/contrarrevisão; testa a inferência, pede evidência e registra discordância. Neste ambiente, contrarrevisão não obtida.

Cada executor deve entregar: o que fez, evidência, confiança, erros, limites e próximo passo. A assinatura é de quem executou; sem execução, não há assinatura.

### 3.5 Exemplo concreto: REQUEST_UNCERTAIN / CLAIM_UNCONFIRMED

- **Erro:** o runner reportava ciclo 3 como válido usando a evidência histórica `CLAIM_UNCONFIRMED`, enquanto a saída atual era `REQUEST_UNCERTAIN`.
- **Evidência:** teste foco exit 0; atual `REQUEST_UNCERTAIN`; histórico `CLAIM_UNCONFIRMED`; um registro, uma contribuição, uma entry, uma preparação, um journal; sem duplicata/entry leak; clean-denial não provado.
- **Hipótese:** defeito de verificação/receita (evidência desatualizada), não falha determinística do contrato e não incerteza a ser convertida em negativa.
- **Delta mínimo:** runner valida resumo atual e aceita ambos os marcadores; teste exige vencedor/perdedor e marcadores; sem mudança de semântica de produto.
- **Contraprova:** teste foco exit 0; full-cycle `ok: true`, `lock_gap` atual `["REQUEST_UNCERTAIN"]`, histórico `["CLAIM_UNCONFIRMED"]`, `clean: true`, jobs originais apenas.
- **Aprendizagem:** separar incerteza de staleness/classificação; registrar as duas evidências; não chamar de "denial limpo"; exigir leitura integral e limites.
- **Registro:** este comentário, os commits/artefatos e o readback final; a decisão de aceitar a candidata é humana/comunitária.

### 3.6 Critérios de qualidade do ensino

- Reproduzível: comando, ambiente, entrada e saída.
- Escopo: diz o que foi e o que não foi testado.
- Evidência: hash/SHA/tree/URL/data; leitura integral.
- Fronteira: proposta ≠ evidência ≠ decisão normativa.
- Correção: menor delta, reversível, sem duplicação; contraprova nova/invalidada.
- Aprendizagem: padrão extraído, exemplo, critério de aplicação e limites.
- Comunidade: feedback e avaliação; sem gate obrigatório; decisão humana.

### 3.7 Registro de correção (modelo)

`data | executor | erro/evidência | classificação | hipótese | delta mínimo | contraprova | SHA/tree/hash | leitura integral | limites | próximo passo | decisão (humana/comunitária)`.

### 3.8 Fontes de aprendizagem

Documentos/ENGs, PRs/issues/comentários, testes/logs/receipts anteriores, feedback humano/comunitário e instrumentos de verificação. A opinião de IA não é evidência por si; ela precisa de arquivo/commit/teste/readback.

### 3.9 Engs: confronto e delta mínimo

Confronto: a aprendizagem encontra encaixe em ENGs de execução, autorização, auditoria, emancipação e coop; não justifica criar um novo mecanismo. Delta necessário: nenhum para a reconciliação. Se formalizado, o delta aditivo acima deve ser aceito pela comunidade/fundador, com distinção proposta/evidência/decisão e sem reescrever norma vigente. A decisão normativa não é de Hermes.

## 4. Assinaturas

- **Hermes:** elabora, verifica e assina este registro como participante/revisor.
- **Codex, Muse/TxAI e GPT:** não foram acionados neste ambiente; não há assinatura a atribuir a mim e não fabrico assinaturas de terceiros. O registro fica com canais próprios de cada executor.

## 5. Próximo

Publicar o recebimento na PR #50 (sem merge/deploy); registrar este método/opinião aqui; leitura integral/readback; avaliação humana/comunitária; contrarrevisão GPT/Sol independente, se autorizada. A decisão final é humana; Hermes não cria gate obrigatório.