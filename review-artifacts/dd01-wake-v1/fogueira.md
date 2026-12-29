# Fogueira — DD-01 wake integration (29/12/2026)

Medidas do teste integrado local `coop-dd01-wake-integration` (1/1 PASS). Valores não medidos permanecem `null`; não há ranking de inteligências e o princípio REL-01/PoWth está preservado.

| Métrica | Valor observado | Observação |
|---|---:|---|
| Tempo do teste (wall) | 26,745 ms | runner 27,131 ms |
| Intervenções humanas durante os ticks | 0 | o harness configurou os cenários; autorização/fixture prévia |
| Chamadas de modelo | 0 | prepare determinístico text/commit; sem modelo no caminho do tick |
| Linhas de tick | 13 | 7 NO_ELIGIBLE_TASK, 2 RESULT_RECORDED, 1 AWAITING, 1 AUTHORITY_DENIED, 1 WINDOW_CLOSED, 1 BUDGET_EXHAUSTED |
| Operações determinísticas | admissions 1, claims 1, contribute 2 entradas, confirm 5, recover 3 | a claim/admission é acesso ao mandato/lista vazia, não execução |
| Entradas de contribuição no Journal | 2 | first/second completados; sem duplicata |
| Retrabalho | 0 | await/resume não duplicou; completed não reexecutou |
| Erros evitados | no-work, novelty sem autoridade, mandato revogado, janela expirada, orçamento esgotado, dupla em await/resume | cenários inéditos |
| Consumo de recursos | wall 26,745 ms | CPU/memória/tokens/faturamento não medidos: null |
| Custo incremental | R$0 observado | sem infraestrutura/hospedagem nova |

Interpretação: o bot determinístico executou o ciclo despertar→descoberta→autoridade→execução→confirmação→Journal→repouso no fixture local, sem modelo e sem intervenção humana durante os ticks. A cognição foi indispensável para o desenho, as bordas (proveniência, revogação, orçamento, janela, retomada) e a escolha do mínimo incremento; a intervenção humana continuou necessária para a autorização/fixture e para qualquer operação hospedada/realidade. Este registro não mede ou rankia inteligência.