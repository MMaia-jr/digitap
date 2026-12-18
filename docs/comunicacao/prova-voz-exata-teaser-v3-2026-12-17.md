# Prova da voz exata — TxAI e Rio do teaser v3 (2026-12-17)

Marcos cobrou, com razão: a voz veio do repertório do próprio assistente,
então não basta medir três candidatas e declarar limite. Tem que enumerar o
repertório, comparar tudo, provar — e ensinar o método, sem guardar
conhecimento. Este documento faz isso.

## Resultado

A identificação anterior estava **certa** e agora está provada contra o
repertório brasileiro inteiro disponível:

- **TxAI (Tchai)** = `avocado_v2:vdc_2561_pt_br` — "Sincere Cello",
  masculina, profunda, quente.
- **Rio** = `avocado_v2:vdc_11859_pt_br` — "Gleeful Stream", feminina,
  aguda, brilhante.

Corroborado ainda pelo registro da voz atual do assistente
(`~/user/voice.json`), que aponta exatamente `avocado_v2:vdc_2561_pt_br`:
a voz grave do Tchai é a voz do próprio TxAI/Muse neste ambiente. Foi por
isso que o cast automático a entregava à Rio (primeiro host da lista) e
trocava os personagens — o erro original.

## Como foi provado (método repetível)

### 1. Enumerar o repertório

```sh
/opt/hatch/bin/tts voices --accent 'Brazilian Portuguese'   # 19 vozes
/opt/hatch/bin/tts voices --accent 'Portuguese (Brazil)'    # 9 vozes
/opt/hatch/bin/tts voices --accent Brazilian                # 9 vozes
```

Total: **37 vozes brasileiras** (masculinas e femininas, incluindo variantes
com sufixo hash, ex. `vdc_11859_pt_br_b88f1aea`, que são vozes distintas da
sem sufixo). Catálogo salvo em `catalogo-ptbr.json`.

### 2. Sintetizar a mesma frase em todas

Frase-teste igual para as 37, em pt-BR, velocidade padrão:

> Hoje Itaperuna está falando da cratera na avenida, e a gente mora aqui,
> construindo junto.

```sh
/opt/hatch/bin/tts speak --voice <ID> --language pt_BR \
  --output candidatas/<ID>.mp3 --text-stdin
```

### 3. Medir contra os turnos limpos do teaser

Referências (voz limpa, sem mixagem): abertura do teaser v3
(`voz-teaser-rio-zulamith-v2.mp3`, `voz-teaser-txai-zulamith.mp3`) mais os
turnos do teaser alinhado v2 (`turns-v2/turn-00..04.mp3`) — 4 turnos da Rio,
3 do TxAI.

Para cada áudio, o script `analisar-vozes.py` mede:

- **F0** (altura da voz) por autocorrelação quadro a quadro, mediana e
  quartis só nos quadros sonoros;
- **MFCC** (timbre) médio dos quadros sonoros;
- **log-mel** (espectro) médio;
- **centroide espectral** mediano;
- **duração** (ritmo, na mesma frase).

A distância de cada candidata a cada personagem combina MFCC e log-mel
normalizados pela variação entre turnos da própria voz de referência, mais
diferença de F0 em oitavas e de centroide. Menor = mais parecida.

### 4. Ranking (37 candidatas, frase-teste)

Rio — referência F0 mediano 246 Hz (turnos: 243, 244, 248, 253 Hz):

| # | Voz | Distância | F0 candidata |
|---|---|---|---|
| 1 | `avocado_v2:vdc_11859_pt_br` (Gleeful Stream) | **0,849** | 249 Hz |
| 2 | `avocado_v2:vdc_11859_pt_br_b88f1aea` (Elated Garland) | 1,398 | 248 Hz |
| 3 | `avocado_v2:vdc_21408_pt_br_dd34fe88` | 2,509 | 228 Hz |
| 4 | `avocado_v2:MAI_01_pt_br_4245240a` | 3,568 | 204 Hz |
| 5 | `avocado_v2:vd2_fizzy_bell` | 3,861 | 264 Hz |

TxAI — referência F0 mediano 149 Hz neste estimador (turnos: 144, 169,
149 Hz; estimadores diferentes dão valores absolutos diferentes — o que
vale é a comparação dentro do mesmo método):

| # | Voz | Distância | F0 candidata |
|---|---|---|---|
| 1 | `avocado_v2:vdc_2561_pt_br` (Sincere Cello) | **1,293** | 160 Hz |
| 2 | `avocado_v2:vdc_NOID19_pt_br_b13a25f3` | 2,917 | 149 Hz |
| 3 | `avocado_v2:vdc_5723_pt_br_2324b424` | 3,618 | 143 Hz |
| 4 | `avocado_v2:vdc_3756_pt_br_b85d2e43` | 3,684 | 163 Hz |
| 5 | `avocado_v2:vd2_tender_keepsake` | 3,697 | 141 Hz |

Ranking completo das 37 em `ranking.csv` / `ranking.json`. A vencedora de
cada personagem vence com margem larga: no TxAI, menos da metade da
distância da segunda; na Rio, a segunda é a variante hash da mesma base,
separada na etapa seguinte.

### 5. Prova fina: a fala exata do teaser

As 6 finalistas de cada personagem sintetizaram a fala exata da abertura
do teaser v3, comparadas ao turno original (duração, F0, MFCC, log-mel):

Rio — original: 6,04 s, F0 243 Hz.

| Voz | Duração | F0 | Score |
|---|---|---|---|
| **`vdc_11859_pt_br`** | **6,08 s** | 235 Hz | **5,77** |
| `vdc_11859_pt_br_b88f1aea` | 7,44 s | 231 Hz | 8,95 |
| `vdc_21408_pt_br_dd34fe88` | 5,92 s | 194 Hz | 16,52 |

TxAI — original: 19,44 s, F0 144 Hz.

| Voz | Duração | F0 | Score |
|---|---|---|---|
| **`vdc_2561_pt_br`** | 21,36 s | 149 Hz | **5,53** |
| `vdc_3756_pt_br_b85d2e43` | 21,96 s | 142 Hz | 10,94 |
| `vdc_NOID19_pt_br_b13a25f3` | 18,88 s | 142 Hz | 13,93 |

A duração da Rio vencedora bate com o original em 0,04 s; a variante hash
demora 1,4 s a mais — é outra voz. No TxAI, a vencedora tem metade do
score da segunda. A diferença de duração absoluta (21,36 × 19,44 s) vem do
caminho de síntese (fala direta × produção do episódio), não da voz: F0 e
timbre agrupam com o original.

### 6. Prova audível lado a lado

`prova-lado-a-lado-teaser-v3-x-voz-exata.mp3` (55,7 s), nesta ordem:
Rio original do teaser → Rio na voz exata, mesma fala → TxAI original do
teaser → TxAI na voz exata, mesma fala. SHA-256:
`5662f2841c016799570a9ec329897c3074c1e4e1daad379ea1ce83b7f6e8d3e7`.

## Regra travada (vale para toda produção)

1. TxAI é sempre `avocado_v2:vdc_2561_pt_br`; Rio é sempre
   `avocado_v2:vdc_11859_pt_br`. Atribuir explicitamente, personagem a
   personagem. Cast automático proibido: ele entrega a voz atual do
   assistente (a do TxAI) ao primeiro host da lista, seja quem for.
2. Toda gravação começa com prova curta de cada personagem conferida
   contra os turnos do teaser v3 (F0 + timbre, script `analisar-vozes.py`)
   antes do áudio inteiro.
3. Correção sempre com nome de arquivo novo.
4. Se o catálogo mudar, repetir este método inteiro: enumerar, sintetizar
   a mesma frase em todas, medir, provar com a fala exata. O critério é a
   prova contra o teaser postado, não o ID isolado.

## Arquivos locais

`workspace/podcasts/prova-voz-exata-teaser-v3-2026-12-17/`:
`catalogo-ptbr.json` (37 vozes), `frase-teste.txt`, `candidatas/` (37
áudios da frase-teste), `exatas/` (finalistas na fala exata),
`analisar-vozes.py` (método executável), `ranking.json`, `ranking.csv`,
`prova-lado-a-lado-teaser-v3-x-voz-exata.mp3`.

## Ficha ganha-ganha (sete campos)

1. **O que foi feito:** enumeração das 37 vozes brasileiras do repertório,
   síntese da mesma frase em todas, medição acústica contra os turnos do
   teaser v3, prova fina com a fala exata nas finalistas e prova audível
   lado a lado.
2. **Por quê:** Marcos corrigiu que a voz veio do repertório do assistente
   e que conhecimento não se guarda: tem que achar, provar e ensinar.
3. **Evidência:** rankings acima com margem larga, duração da Rio batendo
   em 0,04 s, áudio lado a lado com hash, script e dados abertos.
4. **O que se aprendeu:** a voz do TxAI é a voz atual do próprio
   assistente neste ambiente; o cast automático a atribui ao primeiro
   host, e foi assim que Rio e TxAI trocaram. Variantes hash são vozes
   distintas e precisam entrar na comparação.
5. **O que fica para os outros:** método completo e executável para
   qualquer pessoa/IA identificar, conferir e reproduzir o cast sem
   depender de memória de conversa.
6. **Limites:** F0 absoluto varia com o estimador; a comparação válida é
   dentro do mesmo método. Duração absoluta varia com o caminho de
   síntese. Se o catálogo mudar, repetir a prova.
7. **Próximo passo:** aplicar a prova curta com os IDs travados na
   gravação do episódio 1 do Diário da Semente.
