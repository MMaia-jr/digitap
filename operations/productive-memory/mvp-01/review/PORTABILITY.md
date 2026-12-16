# MVP-01 — composição compartilhável

Composição seletiva sobre main f051df046fe3a643d0697a164770f51ae37c6235. Não é release, implantação, operação física nem aceite humano. Preserva as PRs8/10 e não transporta ancestrais Megazord.

Com as dependências do lockfile já disponíveis, na raiz exportada:

```sh
npm test
node_modules/.bin/tsc --noEmit --incremental false
npm run lint
NEXT_TELEMETRY_DISABLED=1 DIGITAP_MVP01=1 npm run build -- --webpack
```

Os testes Node selecionados de inputs/sequence/runtime/shell/diagnostics/continuation também executam sem Docker ou credenciais. Suas entradas sintéticas estão identificadas em tests/fixtures/native-runtime.synthetic.mjs. Não são recibos nativos. O construtor e os carregadores operacionais reais recusam insumos privados ausentes; os controles pinados não são substituídos por fixtures.

Os três JSONs de Connect são os originais existentes, sem regeneração. As fontes da projeção read-only do MVP conservam seus hashes históricos. tests/fixtures/mvp-historical-evidence.json contém somente trechos selecionados e hashes dos originais verificados localmente, não os recibos privados completos nem confirmação de atualidade. Baselines de código artístico e preimagens textuais não constituem aceite visual.

A prova física do consumidor passou. NativeSet está bloqueado: dbmate não foi encontrado nos oito diretórios do PATH da imagem fixada. USE_DBMATE=1 continua exigido; nenhuma instalação/substituição foi feita. Auditoria ordinária completa, Auth/Storage, migrations em execução, jornadas, QA de navegador e avaliação humana permanecem pendentes.

Build usa o perfil .next-mvp01; não publica nem inicia serviços. A composição não inclui credenciais, perfis físicos privados, chaves, grants ou logs brutos. Homologação física exige sua própria admissão e autoridade; a disponibilidade do código não as concede.
