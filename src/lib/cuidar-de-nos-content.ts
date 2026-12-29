export const REALIZACAO = {
  id: 'cuidar-de-nos',
  titulo: 'Cuidar de Nós',
  resultado: 'Melhorar a chegada e a experiência das pessoas no DigItap.',
  escopo:
    'Primeiro ciclo local, exclusivamente no ambiente local autorizado. Não é atividade pública, produção/Beta, integração preservadora ou compromisso de autonomia.',
  estado: {
    tecnico: 'pronto_para_conferir',
    humano: 'Pronto para conferir',
    historia: ['Chegou', 'Estamos combinando', 'Em realização', 'Pronto para conferir']
  },
  decisao: {
    registrada: false,
    humana: 'Nenhuma decisão registrada.',
    necessidade: 'Confirmar a entrega, pedir revisão ou recusar/encerrar.',
    mecanismo:
      'O fluxo existente de decisões privadas de ideias está em /meu-espaco/ideia. Ele exige login e banco. Nesta sessão local, Supabase/auth/banco não estão configurados; portanto não há botão operacional e não há segundo mecanismo.',
    persistencia:
      'Se o fluxo existente estiver disponível, a decisão da ideia persistiria e reapareceria após recarregar. Aqui não há registro para este cartão.'
  },
  contribuicoes: [
    {
      quem: 'Marcos',
      papel: 'Avaliação da experiência; autoridade do primeiro ciclo.',
      fonte: 'Feedback de Marcos nesta rodada; escopo do DD-01.',
      status: 'registrado'
    },
    {
      quem: 'Muse/TxAI',
      papel: 'Exame, proposta visual e funcional, referência visual.',
      fonte: 'Issue #16 8176416780, 8176588892 e 8176699014.',
      status: 'registrado'
    },
    {
      quem: 'Hermes',
      papel: 'Execução, correções e atualização da Praça/Cartão Vivo.',
      fonte: 'Commits 394899c e 5f41f00; PR #50 comentário 8176756253.',
      status: 'registrado'
    },
    {
      quem: 'GPT/Sol',
      papel: 'Contrarrevisão focal.',
      fonte: 'Solicitado nesta rodada; pendente.',
      status: 'pendente'
    }
  ],
  necessidade:
    'Marcos avaliou que a primeira versão do Cartão Vivo parecia feita para IAs: tinha muito texto e informação, e faltava uma experiência intuitiva para humanos, especialmente no celular.',
  mudancas: [
    'Praça: nova seção “Chegada” com a pergunta “O que você gostaria de realizar?” e caminhos para conhecer, pedir ajuda e encontrar um caminho.',
    'Cartão Vivo: primeira tela de acolhimento, níveis progressivos e `aria-labelledby="cartao-limites"` corrigido.',
    'Servidor local: a Praça passou a ser servida sem erro, sem alterar autenticação ou RLS.',
    'Realização: esta página `/cuidar-de-nos`, que resume necessidade, contribuições, mudanças, decisão pendente e entrega.'
  ],
  tecnicas: [
    'HTTP 500 anterior: o resolvedor Turbopack falhou em next/package.json com node_modules symlink fora do workspace; corrigido com o perfil Webpack existente. Não era falha de autenticação/RLS.',
    'Commits 394899c (código) e 5f41f00 (evidências/manifesto/docs), sobre 9df1cc5; branch hermes/card-vivo-20261229.',
    'Registro na PR #50, comentário 8176756253; evidências/manifesto/close atualizados. node_modules é symlink local não versionado.',
    'Sem novas dependências, migrations, PR nova, merge, deploy, Beta/produção ou alteração de cron.'
  ],
  entrega: [
    'Aplicação Next.js local em 127.0.0.1:3215, com `/cuidar-de-nos` e o Cartão Vivo em `/cartao-vivo`.',
    'Registro sanitizado na PR #50, comentário 8176756253, com SHA/árvore, evidências e limites.',
    'Commits 394899c (código) e 5f41f00 (evidências/manifesto/docs), sobre 9df1cc5.',
    '`evidence.json`, `manifest.json` e `sitrep/CARD_VIVO_CLOSE.md` atualizados nesta rodada.',
    'Representação estática `cartao-vivo.html` atualizada; a aplicação servida é a experiência principal.'
  ],
  avaliacao: [
    'Hipóteses de design: 5 s para compreender onde chegou, 15 s para identificar uma intenção, 30 s para iniciar uma ação e até 3 min para uma primeira ação útil, quando aplicável.',
    'Não há observação humana, tempo medido ou resultado de utilidade confirmado nesta rodada.',
    'A Muse pode julgar a experiência humana; Marcos decide a utilidade. A decisão continua pendente até haver observação julgável.'
  ],
  limites: [
    'Não há DD-01 integral, autonomia, utilidade humana confirmada, avaliação visual/a11y manual ou prova de UI servida por navegador.',
    'IA autônoma, hospedagem, Memória Viva curada, Fogueira coletiva, exactly-once/clean-denial, custo real de fornecedor e assinatura individual não foram demonstrados.',
    'Não houve PR nova, merge, deploy, migration, Beta/produção, alteração de cron ou segundo Journal/motor.',
    'A referência visual de feira é uma demonstração; não autoriza comércio eletrônico, pagamentos ou logística.'
  ],
  proximo: [
    'Marcos abre a Praça e confere a entrega.',
    'Se concordar, a decisão deve ser registrada pelo fluxo existente de decisões; se não, pedir revisão ou recusar/encerrar.',
    'Após isso, uma observação humana registra os marcos de 5/15/30/180 s e a utilidade. Só então decidir sobre a Experiência 2, com autorização explícita, escopo delimitado e custo zero comprovado.'
  ],
  machine: {
    id: 'cuidar-de-nos',
    estado: 'pronto_para_conferir',
    decisao: null,
    mecanismo: 'ideia_decisoes (existente; indisponível sem Supabase/auth/banco local)',
    contexto:
      'Primeiro ciclo local de desenvolvimento; escopo exclusivamente autorizado; não é atividade pública.',
    participantes: [
      { quem: 'Marcos', papel: 'avaliacao/autoridade', status: 'registrado' },
      { quem: 'Muse/TxAI', papel: 'exame/proposta/visual', status: 'registrado' },
      { quem: 'Hermes', papel: 'execucao/correcao', status: 'registrado' },
      { quem: 'GPT/Sol', papel: 'contrarrevisao', status: 'pendente' }
    ],
    custo: { adicional: 0, medido: false, tokens: null, faturamento: null },
    evidencias: [
      'PR #50 comentário 8176756253',
      'commits 394899c e 5f41f00',
      'Issue #16 8176416780, 8176588892, 8176699014',
      'review-artifacts/dd01-vivo/cartao-vivo-muse.png'
    ],
    divergencias: [
      'mecanismo de decisão indisponível nesta sessão; nenhuma decisão registrada',
      'avaliação visual/a11y e observação humana pendentes',
      'GPT/Sol contrarrevisão pendente'
    ],
    proxima_acao: {
      quem: 'Marcos',
      o_que: 'Conferir a entrega e, se adequado, registrar a decisão no fluxo existente',
      prazo: 'pendente de observação humana'
    },
    contestar: '/meu-espaco/ideia (fluxo existente; exige login/banco)',
    sair: 'sem registro automático; encerrar localmente',
    journal: 'sem entrada de decisão; o fluxo existente de ideias é o único',
    escopo: 'primeiro ciclo local; sem Beta/produção/deploy/migration/PR nova/merge/cron'
  }
};