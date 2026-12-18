# Voz canônica travada — TxAI e Rio (2026-12-17)

Decisão de Marcos em 2026-12-17: a voz do Tchai é a do teaser postado
(teaser v3, abertura Zulamith). Não vai rolar ficar mudando a voz.

## Cast identificado nos arquivos de produção

Teaser v3 = abertura nova (`correcao-hoje-territorio-zulamith-2026-12-17/`,
`voz-teaser-rio-zulamith-v2.mp3` + `voz-teaser-txai-zulamith.mp3`, render em
`render-correcao-zulamith.py`) concatenada ao teaser alinhado v2
(`teaser-alinhado-diario-da-semente-2026-12-17/turns-v2/`, prova em
`prova-vozes-v2-2026-12-17.md`).

Identificação por medição acústica contra os turnos do teaser v3
(frase-teste igual nas vozes candidatas pt-BR, F0 mediano e distância
espectral média):

- **TxAI (Tchai)**: voz grave pt-BR `avocado_v2:vdc_2561_pt_br`
  ("Sincere Cello", masculina, profunda, quente). Turno do teaser v3:
  F0 mediano ~123 Hz; candidata F0 ~136 Hz, menor distância espectral
  ao turno (6,61 contra 8,38–18,47 das outras graves testadas).
  Faixa de referência histórica: 118–143 Hz.
- **Rio**: voz aguda/feminina pt-BR `avocado_v2:vdc_11859_pt_br`
  ("Gleeful Stream", feminina, aguda, brilhante). Turno do teaser v3:
  F0 mediano ~242 Hz; candidata F0 ~246 Hz, menor distância espectral
  ao turno (4,00 contra 6,14–20,85 das outras agudas testadas).
  Faixa de referência histórica: 195–262 Hz.

Referências de arquivo (SHA-256):

- `teaser-diario-da-semente-abertura-zulamith-v3.mp4`:
  `5f0b3fe78af564dcc4bea7e287458e16e52546f9a5cd40d43395b55aaeea5822`
- `voz-teaser-txai-zulamith.mp3`:
  `e07637149cf31283946841d3a93775e87ab4bcd4b4977bb078a9e054a1f5b67f`
- `voz-teaser-rio-zulamith-v2.mp3`:
  `6543c788fbf1a5afe35262409e30ac750a778a9986531dfaa58887aa9890af55`

Limite honesto: os arquivos de produção não traziam o ID da voz gravado;
a identificação acima é por medição contra os turnos aprovados, com
margem clara sobre as demais candidatas testadas. É por isso que a regra
abaixo exige prova conferida a cada gravação.

## Regra travada

1. **Nunca trocar o cast.** TxAI é sempre a voz grave canônica acima;
   Rio é sempre a voz aguda/feminina canônica acima. Cast automático
   que atribua grave à Rio e aguda ao TxAI está proibido — atribuir
   explicitamente, personagem a personagem.
2. **Toda gravação começa com prova curta conferida contra o teaser.**
   Antes de gravar o episódio inteiro, gerar uma frase curta de cada
   personagem, medir F0 (TxAI na faixa grave ~118–143 Hz; Rio na faixa
   aguda ~195–262 Hz) e comparar o timbre com os turnos de referência
   do teaser v3. Só gravar o restante se a prova agrupar com a voz certa.
3. **Nome novo a cada correção.** Nunca entregar correção no mesmo
   caminho/nome de arquivo já entregue (cache já fez Marcos ouvir a
   versão trocada).
4. Pronúncia: TxAI escrito, "Tchai" falado uma vez na apresentação;
   Digitap = di-gi-TÁP.

## Ficha ganha-ganha (sete campos)

1. **O que foi feito:** identificação acústica do cast do teaser v3 e
   registro da voz canônica de TxAI e Rio com regra de prova.
2. **Por quê:** Marcos corrigiu em 2026-12-17 que a voz do Tchai não
   pode ficar mudando; a referência aprovada é o teaser postado.
3. **Evidência:** medições F0/espectrais acima, hashes dos arquivos de
   referência e `prova-vozes-v2-2026-12-17.md`.
4. **O que se aprendeu:** sem ID de voz gravado na produção, cada
   episódio escolhia uma voz parecida; identidade de personagem exige
   cast travado e prova antes da gravação.
5. **O que fica para os outros:** qualquer pessoa/IA que produza as
   séries pode reproduzir o cast e conferir a prova sem depender de
   memória de conversa.
6. **Limites:** identificação por medição, não por registro original de
   síntese; se o catálogo de vozes mudar, a prova contra o teaser é o
   critério, não o ID isolado.
7. **Próximo passo:** aplicar a prova curta na próxima gravação
   (episódio 1 do Diário da Semente) antes do áudio completo.
