# DD-01 — ALE: reconciliação de recibo no adaptador HTTP diário

## Incremento

Base funcional: `49ac1321ea164e3931e777b47835e6d47e3e70ba`. Incremento: `dc13a799d91d86ad92ac4487fad154a266abb3e7`, árvore `06c17c10c25b1c355f938e28f0532a23bd27e75e`.

`dailyCooperationPort` agora distingue resultados reais do servidor:

- `recover`: zero correspondências = ausência (`null`); uma identidade/fonte/mandato correspondente com fingerprint diferente = `MCP_RECEIPT_DIVERGENT`; múltiplas correspondências = `MCP_RECEIPT_AMBIGUOUS`, sem selecionar registro.
- `confirm`: `CONFIRMADA` exige o ID exato; `DIVERGENTE` propaga divergência; `AUSENTE` permanece aguardando; `INDETERMINADA` e formato incompleto permanecem incertos.
- `start`: resposta incompleta não se torna divergência; ID enviado incompatível com recibo confirmado propaga divergência.
- A negativa tipada `MCP_AUTHORITY_DENIED` chega ao coordenador; 404, indisponibilidade e resposta incompleta não são traduzidos em revogação.

O coordenador aprovado não foi alterado nesta etapa. As divergências comprovadas chegam ao mecanismo terminal existente, que grava `terminalStatus` e `writeUncertain` no Journal. Retomar com nova instância de cliente e `StateStore` devolve o mesmo estado sem transporte, leitura, contribuição, preparação ou inferência.

## Verificação

- Cinco contraprovas novas usando `dailyCooperationPort` verdadeiro e transporte falso controlado: hash divergente; `DIVERGENTE`; conflito de IDs; ambiguidade/404/indisponibilidade/resposta incompleta versus negativa tipada; `AUSENTE`/`INDETERMINADA`.
- `node --test --test-name-pattern='dailyCooperationPort' tests/auth/coop-dispatch-beta.test.mjs`: 5/5 PASS.
- Integração existente `C/D/E. O diário retoma só pelo recibo...`: 1/1 PASS em PostgreSQL 17.12 descartável, filtrada; nenhum SQL foi alterado.
- ESLint focal nos dois arquivos; `tsc --noEmit --incremental false`; `git diff --check`: PASS.
- PostgreSQL 8/8, cliente diário 18/18, ALE 11/11 e HTTP 1/1 anteriores preservados; não repetidos.
- Hashes e distinção entre arquivos alterados/preservados: `manifest.json`. Verificação dos artefatos deste fechamento: `artifact-verification.json`.

## Segurança e limites

Um resultado terminal conserva vínculo com `source`, `participant` e `mandateId` no Journal. Ausência, ambiguidade, erro transitório, expiração/recusa tipada e divergência não são colapsados em um único resultado. Não há reenvio de contribuição após claim incerto. As contraprovas são locais e sintéticas, exceto o teste focal de integração física no PostgreSQL descartável; não demonstram comportamento hospedado nem revogação real na Beta.

Nenhum arquivo de SQL, autenticação, interface, infraestrutura ou watchdog foi alterado. Nenhum navegador, ingresso, alteração Beta/produção, deploy, migration hospedada ou despesa adicional. DD-01 e autonomia real continuam não concluídos.

## Aprendizado aplicado

ENG-01: o adaptador HTTP e o `StateStore` existentes foram reutilizados; não foi criado outro Journal ou mecanismo de recuperação. A camada de transporte deve preservar as categorias do serviço e só a camada do coordenador deve decidir persistência terminal. `null` reservado a ausência comprovada evita transformar divergência em espera sem fim ou transformar falha incerta em revogação.

## Retomada

Contrarrevisão focal independente pendente. Nenhuma outra ação hospedada está autorizada nesta missão. Próxima ação: revisar estes bytes e fechar somente a ressalva ou divergência nova apresentada pela revisão.
