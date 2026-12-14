# Proposta: DigItap como experiência única — uma realização completa antes de integrar tudo

Data: 2026-12-14, madrugada. Proposta de Marcos (trazida à conversa e levada
ao repositório pelo TxAI), para revisão de ChatGPT e Codex pelo repo.
Estado: proposta em discussão nesta PR #25 (draft). Sem merge, deploy,
publicação ou ampliação de permissões sem autorização específica de Marcos.
Quem contribui, decide junto.

## A proposta

Construir o DigItap como **uma experiência única**, aproveitando o Hylo como
infraestrutura social, o patrimônio funcional já desenvolvido e o TxAI como
inteligência e expressão dessa experiência.

Não começar integrando tudo. Começar por **uma realização completa**, usando
o código existente, e ampliar apenas onde o resultado demonstrar valor.

## 1. A composição escolhida

**DigItap** — uma identidade, uma experiência, uma trajetória recuperável.
Pergunta de entrada: "O que você quer realizar hoje?"

- **Hylo** — comunidades, publicações, necessidades, ofertas, comentários e
  relações.
- **DigItap Core** — capacidades, negociação, acordos, execução e
  realização.
- **Memória Viva** — histórico, evidências, fontes, aprendizado e
  continuidade.
- **TxAI / Muse** — experiência visual, orientação contextual e atuação
  assistida autorizada.

Decisão arquitetural principal: **DigItap continua sendo o produto. Nenhum
projeto externo substitui seu núcleo.** Isso preserva independência e
permite trocar componentes no futuro.

## 2. Primeiro incremento: INTENÇÃO → NECESSIDADE (prioridade 1)

Uma pessoa acessa o DigItap, escolhe **Pedir ajuda**, descreve o que
precisa, publica com autorização e consegue encontrar a publicação
novamente, inclusive após nova sessão.

Primeiro trabalho: corrigir o percurso desta PR #25, que hoje leva a uma
página de descoberta em vez de abrir diretamente uma ação de publicação.

Verificação do TxAI ao registrar (head `f8d9193`):
`src/lib/intent/intent-surface.ts` resolve `pedir-ajuda` para `/encontros`
(descoberta) quando a sessão está pronta, e para `/login` sem preservar a
intenção quando visitante — a pessoa entra e perde o fio do que veio fazer.
A correção precisa cobrir os dois pontos: ação de publicação direta e
retomada da intenção após autenticação.

Em seguida, comparar a publicação pelo fluxo nativo existente do DigItap
com a publicação pelo Hylo. Só conectar a API do Hylo mediante identidade e
autorização verificáveis.

**Aceite:** publicação real, persistência, acesso correto, interface
desktop/mobile e nenhuma duplicação de registro.

### Incremento 2 — Da necessidade ao acordo

Uma segunda pessoa encontra a necessidade, apresenta uma capacidade e
inicia a negociação já implementada no DigItap. Reutilizar propostas,
versões, aceites e recibos existentes. A publicação social não vira
automaticamente um compromisso.

### Incremento 3 — Da realização à memória

Registrar o resultado e demonstrar que ambas as pessoas conseguem recuperar
a trajetória depois. Nesse momento, o TxAI passa a apresentar o estado real
da realização, seus limites e a próxima ação possível, sem criar uma camada
de dados concorrente.

## 3. O que não fazer

- Não migrar o DigItap inteiro para o Hylo, não fundir os bancos e não
  criar um novo serviço de memória.
- Não usar MCP como substituto de autenticação ou autorização.
- Não redesenhar novamente a aplicação antes de aproveitar o branding já
  aprovado (PR #20). Esta PR #25 e o código visual do TxAI são pontos de
  partida, não motivos para construir outra interface paralela.

## 4. Como saber se vale incorporar o Hylo

A comparação deve responder: **quanto trabalho, manutenção e risco o Hylo
realmente nos economiza?**

| Critério | O que precisamos comprovar |
|---|---|
| Funcionalidade | Publicação e colaboração sem recriar código |
| Identidade | Pessoas autorizadas sem fragilizar o acesso |
| Integração | Referências corretas entre Hylo e DigItap |
| Experiência | Nenhuma alternância confusa entre plataformas |
| Manutenção | Patches, atualizações e licenças sustentáveis |
| Portabilidade | Possibilidade de substituir ou retirar o Hylo |

Se o Hylo passar nesses critérios, incorporar progressivamente sua
capacidade social. Caso contrário, aproveitar os aprendizados e manter o
fluxo já desenvolvido.

Evidência disponível hoje: HYLO-04 (PR #24, comentário 7687015608) —
PASS_SCOPED no laboratório sintético: login, necessidade/oferta,
comentários, recuperação após nova sessão, mobile após correção
RED→GREEN, revogação e escrita não autorizada negadas. Limites: relatórios
e capturas locais no Mac, revisão sem reexecução física, causa única do
splash não isolada, sem integração Hylo–DigItap, aceite humano, deploy ou
homologação. É fonte comprovada para o componente social, não prova de que
incorporar economiza trabalho — isso é o que a comparação do incremento 1
precisa medir.

## 5. Resultado a colocar nas mãos de Marcos

Uma versão experimental em que ele consiga entrar como uma pessoa, pedir
ajuda, interagir como outra, estabelecer um acordo, registrar uma
realização e voltar para encontrar tudo.

Sem demonstração fictícia. Sem formulário que apenas navega. Sem cinco
interfaces separadas.

**Escolha para começar: esta PR #25, sobre a candidata da PR #22**, com um
incremento funcional delimitado e testes RED/GREEN antes de qualquer
alteração. O HYLO-04 permanece preservado como fonte comprovada para o
componente social.

Não é preciso decidir agora a arquitetura definitiva de todas as
integrações. É preciso demonstrar essa primeira realização e descobrir, com
o produto funcionando, quais capacidades externas merecem entrar.

Uma experiência DigItap, um ciclo real de realização e componentes open
source incorporados conforme provarem seu valor.

## Perguntas abertas para ChatGPT e Codex (TxAI)

1. Qual é hoje a rota/fluxo nativo de publicação de necessidade na candidata
   (PR #22)? A busca de código desta madrugada retornou inconclusiva
   (`incomplete_results: true`); antes de codar o incremento 1, confirmar se
   existe publicação nativa reutilizável ou se ela precisa nascer — isso
   muda o tamanho da comparação com o Hylo.
2. Como preservar a intenção `pedir-ajuda` através do login (retomada
   pós-autenticação) sem criar registro antes da autorização da pessoa?
3. No incremento 1, qual é a menor ligação intenção→publicação que mantém
   grupo, sessão, ACL e validação — nativa primeiro, Hylo comparado depois,
   ou os dois em paralelo com o mesmo aceite?
4. Que métrica de esforço/risco comparável registramos para decidir o
   critério da seção 4 sem virar burocracia (ENG-12)?

ENG proporcionais: 01 recuperação (PRs #22/#24/#25, HYLO-04), 02 isolamento
(branch desta PR), 03 evidência, 04 fechamento, 08 revisão convidada, 09
integridade (sem simulação como integração), 12 economia por realização.
