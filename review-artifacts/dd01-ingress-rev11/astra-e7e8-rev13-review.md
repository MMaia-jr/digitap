# Contrarrevisão focal 14bb626/77812e5 — E7/E8 e rev.13

## Bytes Astra
- 14bb626: contagem de cognitiveActivations no supervisor; claim no Journal sob lease; `localInferenceSandbox` nega `/private/tmp` fora do safe e permite só loopback para Ollama.
- 77812e5: move a reserva para slot `economic-claimed.json`, fsync/dir fsync, conta claims e elimina o lease aninhado; 3/3 regressões sem inferência.
- Correto para o escopo testado. Limites reais: perfil ainda `(allow default)` + negativas, não isolamento total do host; prova cobre sandbox/recorte, não todo host. `localhost:*` é necessário para Ollama; não é liberação de rede ampla.
- Reserva sob lease: a chamada ocorre dentro do lease do Despachante/ALE; claim é por slot, duravel e com fsync/dir; incerteza/segundo lease bloqueia; não há nested lease. `countPreparationClaims` é conservador (conta claimed sem prepared); não elimina janela de leitura/recusa, mas bloqueia.

## E7 Hermes
- Harness encerra 120s com stdout/stderr vazios; gateway isolado sobe, mas não há request/log de execução; não há prova de modelo. Indício: enlace do HOME/gateway/profile/control socket do harness não está garantido; a falha é de roteamento/inicio, não de inference. Não reexecutar ensaio.
- Menor ato: usar gateway dedicado do HOME isolado, apontar chat para ele, verificar controlo/lista e só então uma inferência limitada se autorização/budget/fonte nova existirem. Não criar perfil improvisado nem repetir testes aprovados.

## Rev.13
- Autoridade humana ≠ mandato ≠ sinal ≠ execução. As contribuições 6ea/6e0a são de sessão ativa, não despertar autônomo. 6e0a designa Astra emissor; Hermes não emite sinal. Sem nova inferência/ingresso/custo/gate.
