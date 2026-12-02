# Revisão proporcional e verificável

Procedimento ENG-08. AGENTS rege execução e autoridade; a
[seleção de executores](COMO-SELECIONAR-EXECUTORES.md) rege modelo/reasoning.
Estado fica no SitRep, evidências na operação pertinente. Não há novo framework,
skill, aprovação automática, configuração ou permissão.

## Escolher a modalidade

| Modalidade | Quando usar | Evidência necessária |
|---|---|---|
| R0 determinística | JSON, hashes, testes, lint, tipos e comparação objetiva | comando, resultado/exit e versão/hash pertinentes; não substituir por opinião |
| R1 autorrevisão | alteração simples, reversível, protegida e baixo risco | diff inspecionado e gates pertinentes; não chamar independente |
| R2 independente | implementação relevante, refactoring funcional, múltiplos componentes ou julgamento não determinístico | outro contexto sem conclusão desejada; diff/contrato e execução focal própria |
| R3 adversarial/especializada | autorização, privacidade, concorrência, transações, integridade e efeitos de alto impacto | contraexemplos, casos negativos e gates físicos pertinentes; simulação não prova SQL/bytes reais |
| R4 humana | autoridade, estratégia, governança, aceite de risco não delegado e validação humana | decisão expressa; pedido, silêncio ou exit0 não são concessão |

Combinar modalidades pelo risco; não exigir modelo para cálculo R0 nem revisão
integral de cada typo. R4 não é substituída por votos/modelos. Diversidade de modelo
não prova independência; revisores não recebem permissões maiores por sua função.

## Pacote de revisão

1. Autor executa gates determinísticos e entrega escopo, contrato canônico,
   diff/hash/base, efeitos e dependências, verificações realizadas e seus limites.
2. Revisor recebe artefato e critérios de gravidade, não conclusão do autor ou
   respostas de outros revisores. Define-se leitura/escrita; padrão read-only,
   sem subagentes recursivos e sem produto/serviço remoto/credenciais.
3. Revisor inspeciona o diff real e executa verificações proporcionais, registrando
   arquivos lidos, versão/hash, comandos, exit e observações. Se não executou,
   declarar leitura estática; existência de relatório não comprova reprodução.
4. Para calibração, fornecer contrato, precondições e rubrica antes da execução;
   fixar e reservar apenas respostas esperadas/chave de pontuação até as respostas.
   Se só houver isolamento contextual/procedural em filesystem compartilhado,
   declarar que não há avaliação cega garantida; não ampliar sandbox para simulá-la.
5. Após revisão, autor resolve achados pelos contratos/evidências e reexecuta gates
   afetados. Reavaliar apenas alteração material ou incerteza remanescente, não
   repetir toda revisão indefinidamente. Aceite e commit da entrega exigem os gates
   obrigatórios aprovados. Registro operacional de interrupção/transferência no
   SitRep/handoff é obrigatório mesmo com FAIL/BLOCKED: registrar evidências,
   pendências e próxima ação, sem apresentá-lo como entrega aprovada.

## Achados e gravidade

Usar formato existente no artefato da missão, sem ferramenta nova obrigatória.
Cada achado material inclui ID, localização/hash, esperado/observado, contrato,
consequência, evidência/reprodução, correção mínima e limites. Classificar como:
**defeito confirmado**, **risco fundamentado não reproduzido**, **melhoria**,
**preferência estilística** ou **informação insuficiente**. Não exigir achados.

- **Bloqueante:** violação material de autorização, integridade, segurança ou
  condição expressa de autorização ou gate obrigatório de aceite; impede aceite
  até resolução ou decisão humana dentro da autoridade efetivamente concedida.
- **Alta:** consequência funcional relevante demonstrada ou risco significativo;
  tratar antes do aceite do recorte afetado, com evidência proporcional.
- **Moderada:** impacto delimitado; corrigir ou registrar disposição explícita
  compatível com o contrato. Não renunciar a gate obrigatório autonomamente.
- **Baixa:** impacto reduzido; não bloquear automaticamente.
- **Sugestão:** sem violação demonstrada; não contar como defeito.

Suspeita não reproduzida não vira defeito pela confiança do revisor. Contrato
insuficiente exige esclarecimento; não inventar precondições nem exigir funções
inexistentes. Preferência por loop, nomes ou abstração não torna código incorreto.

## Divergência e aceite

Contrato → evidência → reprodução determinística → classificação → disposição.
O implementador não descarta achado material sem demonstrar resolução ou ausência
de violação. O revisor não modifica contrato, produto ou escopo para impor opinião.
Registrar aceito/corrigido/não confirmado/adiado com razão e risco remanescente;
votação não resolve divergência. Terceiro revisor só se risco material e evidência
insuficiente justificarem. Decisão de produto/autoridade permanece humana.
Limites Kaizen interrompem repetição, nunca apagam achado bloqueante: preservar
FAIL/PARTIAL/BLOCKED conforme a situação e continuar somente partes independentes.

## Medição e continuidade

Para calibração, definir unidade (caso ou defeito) antes. Registrar VP/FP/FN/VN,
achados duplicados/sem evidência, gravidade, reprodução e fora de escopo. Investigar
achado legítimo não previsto antes de chamá-lo FP. Precisão/sensibilidade/especificidade
com denominador zero ficam null; publicar contagens e limite da amostra.
Coletor e ledger existentes por sessão/turno; separar preparo, revisão, verificação,
correção e reavaliação somente quando atribuíveis. Não somar cache/reasoning ou
snapshots; custo financeiro/humano desconhecido null. Relatório sem achados não
prova ausência de defeitos; revisão sem defeitos pode confirmar um caso correto.

Encerrar usando digitap-engineering-close; verificar os gates e staged diff antes
do commit autorizado. Produto, segurança integral, release e G6 têm gates próprios.
Ai-jail permanece pendente de autorização/homologação operacional; fallback nativo.
