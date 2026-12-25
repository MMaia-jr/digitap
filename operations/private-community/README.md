# Prova física da conversa privada de grupo

O fluxo usa o mesmo serviço, compositor e importador da conversa de projeto. A versão anterior lê `comentarios_projeto`. As contribuições de grupo ficam em `comentarios_grupo_privado`, sem copiar o histórico do projeto. A versão anterior tampouco consegue publicar uma síntese privada já vinculada ao grupo quando a proteção de proveniência do esquema estiver aplicada.

Use o PostgreSQL descartável da fixture de `project-discussion.database.test.ts`. O próprio teste confirma o endereço de loopback, o nome descartável e o papel de teste sem superusuário. Na preparação, o proprietário **desse banco descartável** aplica `schema-review.sql` e concede somente à identidade da fixture acesso às tabelas novas e sua sequência, apenas nesse banco. O teste em si não executa DDL. Não use DSN da Beta nem aplique o rascunho pelo runner de migrations.

```sh
DIGITAP_GROUP_DISCUSSION_FIXTURE=1 ./node_modules/.bin/vitest run \
  --config vitest.database.config.ts \
  tests/integration/project-discussion.database.test.ts -t 'isola a audiência de grupo'
```

Com `DIGITAP_IDEAS_PILOT_TEST_SQL` já configurado para o banco descartável, esse recorte cobre a nova sessão, a perda de resposta e o replay, as duas ordens de revogação e a invisibilidade na leitura por projeto após a remoção somente do grupo. Também cobre a negativa de publicação de uma síntese derivada do grupo. O roteiro antigo PROD-06 v2 continua separado.
