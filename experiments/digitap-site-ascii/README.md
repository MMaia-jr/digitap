# DigItap — uma internet com endereço

Proposta visual local, concebida a partir da direção humana desta sessão e do branding existente. Abra `index.html` diretamente. Não foi publicado um site e esta pasta não participa do aplicativo Next.js.

A paisagem é produzida por código em uma malha ASCII de 192 × 82 caracteres. O letreiro experimental e a paisagem compõem `digitap_ascii.txt`/`.svg`/`.png`. Não são um novo logotipo aprovado. Cristo, ponte, praça e conexões cósmicas são interpretações autorais inspiradas em referências públicas; não são reconstruções fotográficas nem mapa georreferenciado. A igreja reutiliza um recorte da matriz fotorreferenciada do Experimento 02.

`content.json` separa dados documentados, cenário sintético e visão de futuro. A população de 101.041 é do Censo 2022 do município, não usuários do produto. Os sete distritos são uma fotografia documental do plano municipal de 2023. O exemplo de memória adapta uma fixture de engenharia e não declara uso real de IA, decisão comunitária, projeto persistido ou resultado humano verificado.

As referências de imagem foram consultadas como inspiração; os pixels dessas fotografias não foram copiados para o site. URLs e datas estão em `content.json`. A única imagem derivada de pixels no processo é o cameo ASCII da igreja já autorizada na sessão; a página não usa fotografias ou SVG paths como fundo.

Reprodução sem instalação/rede:

```sh
node build.cjs
node --test tests/site.test.cjs
```

A criação do PNG usa a ponte `raster.swift` do experimento da igreja: compilar em diretório temporário exclusivo e chamar `raster render digitap_ascii.txt digitap_ascii.png mapa_ascii.json`. O SVG e o HTML são compostos por caracteres reais.

Interações implementadas localmente: selecionar os marcos para ler contexto/fontes, escolher pontos da demonstração para obter uma sugestão por regra, revelar fontes e seguir para a obra da igreja. Não há login, cadastro, importação, IA remota, armazenamento, analytics ou endpoints novos. O sentido de futuro aparece como ambição explicitamente identificada; não como funcionalidade já entregue pelo MVP.
