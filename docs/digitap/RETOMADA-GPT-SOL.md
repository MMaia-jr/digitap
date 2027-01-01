# Retomar Cuidar de Nós em uma conversa nova

Roteiro de verificação de 01/01/2027 · GPT 6.2 Sol Instant após a cota da Astra · teste entre conversas pendente.

## Mensagem para iniciar

> Retome Cuidar de Nós pelo cliente GPT já instalado. Execute `digitap retomar --cuidar-de-nos --diagnostico` uma vez. Se confirmar a autoridade, use `digitap retomar --cuidar-de-nos` para recuperar as demandas e resuma a última pendência verificável. Se falhar, identifique a etapa e pare. Sem novo ingresso, troca de identidade, navegador, escrita na Beta, gasto ou exposição de segredos.

## Procedimento para o executor

1. Na conversa nova do mesmo projeto, registre hora UTC, modelo informado e disponibilidade de terminal. Sem terminal, registre “execução indisponível”. Não simule resultado. GitHub fornece este roteiro. A atividade vem da Beta.
2. Confira `command -v digitap`. Se estiver fora do PATH, verifique o executável próprio em `$HOME/.local/bin/digitap` e use esse caminho nos comandos. Se ausente ou de origem incerta, pare. O roteiro não instala o cliente. O executável desta experiência é local.
3. Execute o diagnóstico acima. Ele usa o localizador privado `$HOME/.local/share/digitap-gpt/cuidar.json` e a custódia GPT original. O localizador aponta para um diretório de trabalho anterior. Ele sozinho não restaura o estado. Não imprima arquivos, cookies, variáveis de ambiente ou caminhos privados. Não importe credenciais de outra IA.
4. O diagnóstico já faz uma chamada autenticada de leitura, POST `/api/beta/codex`, ação `list`, contrato diário. Só avance se houver HTTP 200 com autoridade confirmada pelo cliente. O comando normal recupera a lista e admite uma repetição interna em 503. Não acrescente laços. Resuma apenas o necessário ao titular.
5. Compare o resultado com a atividade e a finalidade esperadas (GPT, Cuidar de Nós, solicitar). Lista vazia confirma acesso se validada, mas não demonstra recuperação de uma demanda. O cliente valida mandato, escopo, participante e prazo. Não use histórico local como resposta atual.

## Como classificar uma parada

- Falta de ferramenta, executável, localizador ou custódia são situações distintas. Registre a primeira comprovada. Não procure credenciais fora da custódia autorizada.
- Prazo vencido, escopo divergente ou posse não confirmada impedem a prova. Não altere estado, não renove e não solicite ingresso neste teste.
- Se houver falha de transporte, registre somente presença de proxy HTTPS e exceção para o host (sim, não ou desconhecido). Se necessário, teste uma vez a rota pública sem credencial, sem seguir redirecionamentos e sem salvar cookies:
  `curl -q -sS --max-time 15 -o /dev/null -w '%{http_code}' https://beta-homolog.digitap.com.br/api/beta/coop-ingress`.
  Registre também o código de saída. Não altere proxy, DNS, TLS ou isolamento. Falha de resolução local isolada não conclui falha HTTPS.
- HTTP 200 no ingresso só prova alcance da página. HTTP 401/403/404 no list não confirma autoridade. HTTP 503 no list comprova resposta HTTP, com causa e autoridade ainda indeterminadas. Preserve o identificador de requisição quando disponível.

## Recibo mínimo na conversa

UTC | modelo informado | terminal | CLI | proxy configurado/exceção | custódia validada | HTTP list | ID de requisição se disponível | autoridade confirmada | número de demandas | retomada comprovada ou etapa bloqueada | novo ingresso não realizado.

**Critério de sucesso** — a nova conversa recupera uma demanda reconhecível na lista atual sob o mesmo mandato vigente, sem transportar segredo ou conteúdo e sem nova aprovação. Um sucesso vale para o ambiente testado.

## Referência da Astra

Em 01/01, o ingresso respondeu 200 e a custódia passou nas verificações locais. O list retornou 503. O prazo local observado terminava em 02/01/2027 às 15h08 BRT, sujeito a revogação anterior. Se a troca ocorrer depois, a expiração impede testar aquele mandato. Não atribua a falha ao Sol. No episódio anterior do Sol houve relato de curl 6, sem registro conclusivo do proxy ou do acesso ao mesmo diretório privado.
