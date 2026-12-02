# Interpretação autorizada por operação — G5 local

G5 **PARTIAL**, interpretação contextual hospedada **BLOCKED**, G6 não iniciado.
[Contrato e homologação local — disponibilidade restrita](../../../docs/ACERVO-RESTRITO.md#ref-f8ae744f88e8).

## Percurso

1. `POST /api/propostas/interpretar` com `{action:'prepare',texto,subjectId?}`
   prepara um snapshot privado, sem inferência. A presença é opcional; a própria
   intenção pode ser privada. A pessoa confere texto, destinatário, contexto e versões.
2. `{action:'interpret',operationId,digest,confirm:true}` admite e consome uma vez
   aquela autorização, com autoridade atual, na mesma transação PostgreSQL/E4.
3. A operação admitida pode concluir o envio delimitado após revogação. Novas
   admissões e novas autorizações de divulgação são impedidas pela revogação.
4. A resposta exige admissão própria de divulgação. Ela não verifica fatos nem
   executa decisões, compromissos, representação ou publicação.
5. `{action:'cancel',operationId}` solicita cancelamento; não comprova interrupção
   do provedor. O aplicativo não reenvia a operação automaticamente.
6. `GET /api/propostas/interpretar?operationId=...` recupera recibo privado mínimo,
   com autorização atual. Não devolve prompt, resposta ou snapshot de autoridade.

O protocolo antigo `{texto,contexto?}` não concede mais autorização de envio.
A alternativa manual, decisões explícitas, atividade e planejamento permanecem.

## Política fechada por padrão

AI SDK `7.0.179`, Gateway `4.0.152`, Kimi `moonshotai/kimi-k2.6` exato, somente
`only:['moonshotai']`, ZDR e proibição de treinamento exigidos. Nenhum modelo ou
provedor alternativo é selecionado após falha. `maxRetries:0`, prazo total180.000ms
com AbortSignal. Isso não impede todas as tentativas internas de credenciais do
Gateway nem garante interrupção externa, ausência de cobrança ou retirada de bytes.

`AI_GATEWAY_API_KEY` é exclusivamente servidor. `AI_GATEWAY_MODEL`, se presente,
precisa coincidir com Kimi K2.6. A rota também exige a allowlist `AI_BETA_AUTH_USER_ID`.

O gate operacional exige `AI_GATEWAY_OPERATION_POLICY=g5-operation-2026-11-28`,
`AI_GATEWAY_SYSTEM_CREDENTIALS_ONLY=true` e `AI_GATEWAY_POLICY_EXPIRES_AT` futuro.
**Esses valores registram uma atestação operacional; não verificam sozinhos as
políticas da conta.** Não foram configurados no beta. Antes de qualquer ativação,
uma autorização própria deve cobrir a confirmação real de elegibilidade ZDR,
credenciais/BYOK, políticas e gastos. Na ausência disso, a interpretação fica negada.
O harness local usa atestação e transporte sintéticos, explicitamente identificados.

## Autoridade, persistência e limites

A migration de `interpretation_operations` foi aplicada e teve rollback ensaiado
somente no scratch local autorizado. Não está aplicada no beta nem no diretório
oficial de migrations da aplicação. Não publicar código dependente de schema
indisponível nem habilitar a interpretação por esta documentação.

IDs/donos e estado fazem parte do CAS; JWT/digest/mapa em memória não substituem
consumo durável. Verificação de sessão, conta, vínculo e presença compartilha a
transação da admissão/divulgação. Dados privados acessíveis apenas por colaboração
não ganham autorização de compartilhamento. O snapshot inclui conteúdo e versões
atuais; alteração exige nova preparação/consentimento. Projetos sem versão numérica
são comparados por conteúdo, sem inventar versão.

A preparação expira para confirmação; o registro privado permanece. Esse prazo
não é retenção/eliminação de dados nem prova de encerramento de um worker antigo.
A política ZDR do Gateway não significa que o DigItap não mantenha o recibo/snapshot
privado aprovado. Não há limpeza automática destrutiva nesta entrega.

Só metadados mínimos e ID de geração válido podem ser associados ao registro;
nunca prompt, resposta, credenciais ou texto de exceção em logs. A extração continua
com sete categorias, schema e âncoras literais, revisão humana e nenhuma ferramenta.

## Verificação

- `npm test`, `npm run typecheck`, `npm run lint`.
- `npm run test:interpretation:db`: requer o scratch existente
  `g5_operations_20261128`, em127.0.0.1:56252; não cria/aplica migrations nem usa beta.
- Navegador independente: identidades/Gateway simulados, PostgreSQL real isolado;
  isso não homologa login Supabase nativo, política efetiva do provedor ou IA real.

A descrição histórica de Kimi K2.5/Bedrock e as provas anteriores estão preservadas
nos artefatos históricos. A alteração do contrato não transforma FAIL antigo em PASS.
