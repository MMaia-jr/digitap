# Revisão independente e disposição dos achados

Modalidade R2/R3, um revisor em contexto independente, somente leitura, sem subagentes ou execução de navegador. Contratos: AGENTS, procedimento ENG-08, política ENG-07 e skill de fechamento já existentes. A revisão não recebe autoridade de publicação ou acesso privado.

| Achado | Evidência e gravidade | Disposição |
|---|---|---|
| PV02-R01 | Bloqueante no launcher original: ausência de `chromiumSandbox:true` e ambiente mínimo; log histórico mostrava `--no-sandbox`. | Corrigido no recorte: launcher dedicado, sandbox explícito, env permitido, perfil temporário exclusivo e erro sanitizado. Dois testes de política RED/GREEN. Revisor confirmou por leitura e execução focal; nenhuma execução física do browser alegada. |
| PV02-R02 | Bloqueante para publicar pacote bruto: logs/stacks/defaults incluíam caminhos pessoais, cache e IPC locais. | Seleção explícita excluiu logs brutos e metadados da captura integral; foram incluídos resumos sanitizados que conservam FAIL/BLOCKED. Defaults pessoais removidos. Busca focal do revisor não encontrou caminhos de usuário no recorte textual. |
| PV02-R03 | Moderada: README/relatório apontavam para evidências DOM e testes ausentes na seleção. | Incluídos `evidence/dom-tests.txt` e `evidence/tests-final.txt` sanitizados, produzidos pelos comandos atuais. Referências e existência conferidas no fechamento. |
| PV02-R04 | Baixa: cache Python presente, ainda não staged. | Excluído da seleção Git por `.gitignore` do experimento. |
| Sugestão de concorrência | Binário/cache Swift global fixo podia colidir com execução paralela; risco não reproduzido. | Adaptado `reproduce.py` para `TemporaryDirectory` exclusivo, sem tocar diretórios de outra execução. |
| Sugestão de autoridade | Tornar explícita a fronteira entre snapshot público e memórias reais do frontend futuro. | Documentada em `PATRIMONIO-VIVO-FRONTEND.md`; sem integração ou importação automática. |

## Verificações próprias do revisor

Na origem: 11 testes de núcleo aprovados, seis verificações funcionais DOM aprovadas, 42.711 verificações de artefatos reais e 115 hashes do manifesto original conferidos. O verificador foi executado em memória removendo apenas suas duas gravações para respeitar a leitura exclusiva.

No destino: 17 testes de código/política aprovados; DOM do site e da igreja aprovados (8 TAP, incluindo o contêiner da igreja); 42.711 verificações de artefatos aprovadas; reconstrução em memória da cena determinística correspondente ao TXT/mapa. Cena 192 × 82; 192 × 90 com letreiro.

A revisão leu scripts reais, contratos, documentação e seleção textual; inspecionou a comparação visual da igreja. Não executou Swift, navegador, instalação ou serviço; não revalidou fontes externas nem direitos por instrumento independente. O PNG do site ainda estava em renderização naquele parecer e foi inspecionado depois pelo executor, sem ser chamado de revisão visual independente.

**Conclusão delimitada do revisor:** impedimentos anteriores resolvidos no recorte material examinado; nenhuma nova violação material de segurança/privacidade identificada; fechamento depende da disposição documental e dos gates finais. Não é homologação do MVP, da acessibilidade assistiva ou da marca.

## Correção adicional do executor após a revisão

Um teste novo dos artefatos finais detectou desalinhamento entre as regiões do mapa do site (82 linhas) e as linhas finais com letreiro (90). RED observado com 15.744 regiões versus 17.280 células; correção acrescentou regiões null nas oito linhas do letreiro, mantendo os caracteres/cores. A regressão passou e o conjunto focal final tem 18 testes. Trata-se de correção técnica do executor, não achado atribuído ao revisor.
