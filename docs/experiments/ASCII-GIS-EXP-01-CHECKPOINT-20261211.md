# DigItap | ASCII-GIS-EXP-01 / DATASET-01 — checkpoint transferivel

**Data da evidencia:** 11/12/2026  
**Tipo:** handoff documental; NAO e implementacao, homologacao, autorizacao de engenharia nem publicacao.  
**Destino recomendado:** `MMaia-jr/digitap`, em uma PR **draft exclusivamente documental e independente**.  
**Branch documental de transporte:** `docs/ascii-gis-exp-01-handoff-20261211` (criada no GitHub sob autorizacao humana de publicacao).

## 1. Escopo e separacao de frentes

Esta nota transfere o **experimento ASCII-GIS** executado no Mac do proponente, nao o restante do chat, nem a Ecolofia/Expedicao Viva. A PR #19 (`experiment/patrimonio-vivo-02-eng-review-20261210`, head observado `65bb44327aafb79052bbb4f15f7255b1bd13918e`) e uma referencia de composicao ASCII, **nao** o destino de escrita nem um motor GIS. O MVP/PR #8 e suas worktrees permanecem fora do escopo. Nao unir, misturar ou substituir essas frentes.

A hipotese futura e falsificavel: dados GIS reais expressos tambem por grade ASCII podem ou nao melhorar o desempenho de uma IA; melhora oriunda de relacoes espaciais calculadas e distinta do efeito do ASCII.

## 2. Evidencia observada / checkpoint real

Fonte: registro da sessao Codex enviado pelo proponente em 11/12/2026 (`Texto colado(20261211-174646).txt`, aproximadamente 8.139 linhas), mais os resultados do Terminal normal do Mac enviados nesta conversa. Preservar o registro bruto somente em acervo privado; nao versionar transcricao integral, logs de maquina ou caminhos pessoais no Git publico.

| Item | Estado verificado no registro | Limite |
|---|---|---|
| Pasta experimental local | `~/projects/digitap-ascii-gis-exp-01-dataset-01-20261211/` | Pasta comum isolada, sem Git; local fisico acessivel somente ao operador/Codex do Mac. |
| `.venv` | Criado | Bibliotecas GIS ainda nao instaladas no ultimo checkpoint anexado. |
| TDD | `tests/test_gis_contract.py` contem **16 testes RED** | GREEN **nao** foi executado; modulo de producao `gis_core` ainda ausente no checkpoint. |
| Wheels offline | `shapely==2.1.2`, `pyproj==3.7.2`, `numpy==2.3.5`, `certifi==2026.10.18` | Quatro arquivos presentes e verificados por hashes SHA-256, tamanhos, tags, metadados e requirements. Instalacao nao realizada. |
| Rede dos wheels | 15.074.362 bytes contabilizados | Nao repetir transferencias; valor do manifesto, nao fatura. |
| Disco livre | **8,123825 GiB** na medicao mais recente; antes havia **9,408779 GiB** | **BLOCKED_DISK_GATE**: fundador autorizou reducao de 10 para **9 GiB** apenas neste incremento, mas a nova medicao ficou abaixo de 9 GiB. Instalar exige recuperar espaco livre; sem limpeza automatica. |
| Coleta OSM | **Nao concluida** | Endpoint original retornou HTTP 502; alternativo respondeu conteudo nao JSON; ponte v3 preparada mas sucesso no Mac ainda nao comprovado. |
| Dataset, representacoes e gabaritos | **Nao comprovados** | Nao inventar feicoes, geometrias, cruzamentos, versoes nem medicao de IA. |
| Git remoto | PR #19 e PR #8 observadas em draft, sem merge | Nota versionada em branch documental independente, sem alteracao dessas PRs, merge ou deploy. |

### Integridade da wheelhouse

Conferir a fonte local `offline-wheelhouse/MANIFESTO-OFFLINE.json` e `requirements-offline.txt`, **nao confiar apenas nesta transcricao**. Hashes SHA-256 registrados no diagnostico do Codex:

- `shapely-2.1.2-cp314-cp314-macosx_10_13_x86_64.whl`: `9a522f460d28e2bf4e12396240a5fc1518788b2fcd73535166d748399ef0c223`
- `pyproj-3.7.2-cp314-cp314-macosx_13_0_x86_64.whl`: `2aaa328605ace41db050d06bac1adc11f01b71fe95c18661497763116c3a0f02`
- `numpy-2.3.5-cp314-cp314-macosx_14_0_x86_64.whl`: `2dcd0808a421a482a080f89859a18beb0b3d1e905b81e617a188bd80422d62e9`
- `certifi-2026.10.18-py3-none-any.whl`: `73191c47aaa79da394e8fee2dbc2ec827432cab56311122c9e47abf79e390f62`

### Atualizacao operacional posterior — 11/12/2026 (arquivo Codex recebido depois do primeiro checkpoint)

O fundador autorizou explicitamente reduzir o piso de espaco livre de **10 para 9 GiB**, apenas em `ASCII-GIS-EXP-01 / DATASET-01`, mantendo teto de **500 MiB** para o experimento, instalacao no `.venv` existente, hashes e fontes offline, e proibindo limpeza automatica. O Codex preparou uma tentativa de instalacao, mas a primeira assercao de espaco falhou **antes do pip**. Diagnostico posterior: `free_bytes=8722890752` (**8,123825 GiB**), `experiment_bytes=27275388` (**26,011837 MiB**). Foi criada apenas a pasta vazia `evidence/offline-green-01/`. **Nenhuma wheel foi instalada; nenhum teste GREEN/RED foi executado nesta tentativa; nenhuma limpeza foi realizada.** A autorizacao de instalacao continua restrita ao escopo original, condicionada ao disco >= 9 GiB e aos demais controles; nao se estende a coleta OSM nao comprovada nem ao Git.

Esta atualizacao **substitui somente o estado de disco e o limiar de autorizacao anteriores**. Preserva os achados historicos de 9,408779 GiB e 10 GiB como evidencias datadas.

## 3. Contrato experimental preservado

**Fonte aprovada:** dados OSM/Overpass (hidrografia `river|stream` e vias `highway`) no retangulo em lon/lat: oeste -41.895, sul -21.215, leste -41.875, norte -21.195. Coleta inicialmente aprovada em `overpass-api.de`; troca de provedor para `overpass.private.coffee` foi autorizada pelo fundador apos erro HTTP 502. A ponte v3 proposta solicita 128 MiB de RAM ao processamento remoto (`maxsize`) mas conserva teto de resposta de **10 MiB**. Nao presumir disponibilidade da fonte nem sucesso da v3.

**CRS:** EPSG:31984 (SIRGAS 2000 / UTM 24S), validar computacionalmente antes de operar em metros. Geometrias reais e fontes permanecem canonicas; ASCII e relacoes sao representacoes derivadas. `surface` ausente = `unknown`; mesma celula != intersecao GIS; colisao nao prova ponte.

**Orcamentos:** 150 MiB de rede agregada, 500 MiB de disco do experimento; minimo original de 10 GiB livres **reduzido expressamente pelo fundador para 9 GiB somente neste incremento**. Se cair abaixo de 9 GiB, parar sem limpeza automatica. Nenhuma instalacao global, nenhuma rede ampliada por falha, nenhum outro servico.

**Condicoes futuras, sem executar inferencia neste escopo:**

| Condicao | Dados apresentados ao modelo |
|---|---|
| A | Dados GIS estruturados |
| B | A + grade ASCII |
| C | A + relacoes GIS calculadas |
| D | C + grade ASCII |

O contraste **D versus C** testa a contribuicao incremental do ASCII quando relacoes calculadas ja existem. Preparar 12 perguntas e gabaritos GIS independentes, sem vazamento para os prompts. Benchmarks pagos/modelos, integracao ao DigItap, publicacao e conclusao de superioridade permanecem **fora da autorizacao**.

## 4. Testes e artefatos a preservar no Mac

- Teste existente: `tests/test_gis_contract.py` (16 cenarios RED; verificar contagem e conteudo na maquina antes de executar).
- Snapshot e recibos existentes: `SHA256SUMS.txt`, `manifest.json`, `evidence/diagnostic-01/manifest.json`, `offline-wheelhouse/MANIFESTO-OFFLINE.json`, `offline-wheelhouse/requirements-offline.txt`.
- Ponte v3 no `~/Downloads/`, se o proponente de fato a salvou; verificar existencia, versao, hash, fonte e condicoes antes de executar.
- Nao mover nem versionar os arquivos binarios `.whl`, datasets OSM brutos, logs ou fotos no repositorio publico automaticamente.
- Contratos originais: pacote `ASCII-GIS-EXP-01-HANDOFF-CODEX.zip`, matriz de aceite e relatorio bibliografico apresentados pelo fundador; conferi-los na maquina ou nos anexos autorizados.

## 5. Proxima acao para outra sessao Codex

**Preflight somente de leitura** no Mac, dentro da pasta experimental indicada. Confirmar arquivos e hashes; medir disco livre **novamente**; verificar o minimo vigente de **9 GiB** antes de instalar e depois de cada operacao. Se abaixo de 9 GiB, manter `BLOCKED_DISK_GATE`, sem instalacao nem limpeza automatica. Nao reabrir um bloqueio de wheelhouse ja resolvido sem evidencia nova.

Quando e somente quando o gate de disco estiver liberado dentro do grant valido: instalar as quatro wheels em `.venv` **offline e por hash**, executar os 16 RED, implementar um contrato de cada vez em TDD, validar funcoes sintéticas e somente depois obter/qualificar dados OSM conforme fonte aprovada. Registrar resultados reais, nao estimados.

A continuidade fisica no Mac **nao depende do merge** da PR documental. O outro Codex precisa ter acesso autorizado ao diretorio local; uma PR contendo somente esta nota nao transfere `.venv`, wheels, testes ou o snapshot.

## 6. Condicoes para promover este checkpoint ao Git

1. Gerar uma branch **documental isolada** a partir da linha compartihada atual, apenas apos autorizacao Git especifica do proponente, sem usar a PR #19 ou a worktree do MVP.
2. Subir somente esta nota revisada e sanitizada, sem anexos brutos, dados privados, scripts executaveis ou artefatos locais, na forma de PR **draft**.
3. Passar verificacao de diff, licenca/documentacao, ausencia de credenciais/PII e fonte do checkpoint; nenhuma premissa de que a branch muda o escopo de engenharia.
4. Nao fazer merge, push, criar branch/worktree, iniciar testes com escrita, instalar dependencias ou mudar threshold sem autorizacao pertinente. O PR e **transporte de contexto**, nao autorizacao de implementacao.

## 7. Fontes codificadas e decisoes relacionadas

- `MMaia-jr/digitap` PR #19: https://github.com/MMaia-jr/digitap/pull/19
- `MMaia-jr/digitap` PR #8: https://github.com/MMaia-jr/digitap/pull/8
- Experimento ASCII da igreja: `experiments/patrimonio-vivo-02/` no head `65bb44327aafb79052bbb4f15f7255b1bd13918e`.
- Handoff do produto: `docs/digitap/PATRIMONIO-VIVO-FRONTEND.md`, mesma referencia.
- `AGENTS.md`, `sitrep/STATUS_REPORT.md` e `sitrep/HANDOFF.md`: prevalece o bloco vigente na worktree real; checkpoint historico nao concede mandato.

**Estado do checkpoint (registro mais recente):** `READY_FOR_DOC_ONLY_HANDOFF` / `BLOCKED_DISK_GATE` (8,123825 GiB livres < 9 GiB aprovados) para instalacao GIS / `BLOCKED_REAL_DATA` para preparacao do dataset. Licenca da nota sujeita a revisao antes de inclusao conforme `LICENSE-DOCS.md` da arvore escolhida.