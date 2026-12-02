// Projection of explicitly published synthetic episodes. Private exercise values live outside the runtime.
export const territoryId = (family: string, n: number) =>
  'e' + family + '00000-0000-4000-8000-' + String(n).padStart(12, '0');

const existing = (n: number) => 'd0200000-0000-4000-8000-' + String(n).padStart(12, '0');
const forum = (n: number) => 'f0200000-0000-4000-8000-' + String(n).padStart(12, '0');
export const actors = {
  casa: existing(2), lia: existing(1), oficina: existing(3), rota: forum(10),
  artesao: territoryId('20', 6), tecnico: territoryId('20', 7), loja: territoryId('20', 8),
  distribuidora: territoryId('20', 9), cozinha: territoryId('20', 10), agricultora: forum(5),
  recuperacao: territoryId('20', 12), audiovisual: forum(4), cozinheira: forum(6),
} as const;

type Actor = keyof typeof actors;
type Episode = {
  number: number; title: string; category: string; state: string; owner: Actor;
  from: string; until: string; project?: number; roles: [Actor, string][];
  summary: string; next: number[]; future?: boolean; learning?: boolean;
};

export const forumReview = 'f0400000-0000-4000-8000-000000000013';
export const recordedAt = '2026-11-26';
export const episodes: Episode[] = [
  {number:1,title:'Materiais para produzir peças',category:'Compra de insumos',state:'Entrega e pagamento declarados',owner:'artesao',
   from:'2026-11-03',until:'2026-11-05',roles:[['artesao','Compra'],['loja','Fornecimento']],next:[2,3],
   summary:'A pessoa artesã adquiriu materiais para iniciar as peças. Comprador e loja registraram declarações independentes no exercício. Dados da compra são restritos.'},
  {number:2,title:'Acabamento artesanal e reparo entre pares',category:'Intercâmbio de saberes',state:'Intercâmbio declarado por duas pessoas',owner:'artesao',
   from:'2026-11-06',until:'2026-11-08',roles:[['artesao','Ensino de acabamento'],['tecnico','Reparo da ferramenta']],next:[3,12],
   summary:'Cada pessoa dedicou duas horas. A pessoa artesã ensinou acabamento. A pessoa técnica ajudou a recuperar uma ferramenta. O intercâmbio permite continuar a produção.'},
  {number:3,title:'Peças artesanais para a Casa Horizonte',category:'Fornecimento local',state:'Recebimento e pagamento declarados',owner:'casa',project:1,
   from:'2026-11-10',until:'2026-11-12',roles:[['artesao','Produção e entrega'],['casa','Recebimento']],next:[4],
   summary:'A Casa declarou o recebimento das peças no exercício. O portfólio da pessoa artesã liga a entrega à compra de materiais e ao aprendizado anterior.'},
  {number:4,title:'Divulgação e audiovisual para a atividade cultural',category:'Prestação de serviços',state:'Entregas declaradas · pagamento declarado parcialmente na divulgação',owner:'casa',project:1,
   from:'2026-11-13',until:'2026-11-15',roles:[['casa','Solicitação'],['oficina','Arte e divulgação'],['audiovisual','Registro audiovisual']],next:[5],
   summary:'A Oficina Nascente apresentou a arte. A fotógrafa declarou a entrega audiovisual, com pagamento declarado no exercício. A divulgação registra pagamento parcial e diferença pendente no registro restrito.'},
  {number:5,title:'Oficina de reaproveitamento e memória',category:'Colaboração e cessão de espaço',state:'Realização declarada · perspectivas independentes',owner:'casa',project:1,
   from:'2026-11-16',until:'2026-11-18',roles:[['casa','Espaço e organização'],['artesao','Facilitação em nome próprio'],['lia','Aprendizagem em nome próprio'],['audiovisual','Registro próprio']],next:[9,11],
   summary:'A Casa cedeu espaço e pessoas colaboraram durante três horas. O exercício cita saberes da Roda do Papel. Sua representação permanece pendente e os relatos têm autoria própria.'},
  {number:6,title:'Reposição de estoque da loja',category:'Compra e fornecimento regional',state:'Entrega declarada · pagamento parcial declarado',owner:'loja',project:2,
   from:'2026-11-18',until:'2026-11-21',roles:[['loja','Pedido e recebimento'],['distribuidora','Fornecimento']],next:[7],
   summary:'A encomenda foi recebida segundo a declaração do exercício. O adiantamento foi declarado e a diferença tem prazo restrito entre as partes.'},
  {number:7,title:'Transporte da reposição de estoque',category:'Logística regional',state:'Entrega declarada com atraso',owner:'distribuidora',project:3,
   from:'2026-11-19',until:'2026-11-21',roles:[['distribuidora','Contratação declarada no exercício'],['rota','Transporte declarado']],next:[10],
   summary:'Previsão de chegada em 20/11 e entrega declarada em 21/11. A distribuidora registrou o atraso e declarou pagamento integral. A rota será reavaliada antes de uma nova oferta.'},
  {number:8,title:'Fornecimento de alimentos para a cozinha',category:'Compra local de alimentos',state:'Entrega parcial declarada',owner:'cozinha',project:4,
   from:'2026-11-20',until:'2026-11-23',roles:[['cozinha','Compra e revisão da quantidade'],['agricultora','Fornecimento'],['cozinheira','Organização da cozinha']],next:[9],
   summary:'A cozinha declarou recebimento parcial. A parcela entregue teve pagamento declarado. A parcela cancelada ficou fora do valor executado e do saldo do exercício.'},
  {number:9,title:'Triagem e destinação de excedentes',category:'Recuperação de materiais',state:'Recebimento e destinação declarados',owner:'cozinha',project:4,
   from:'2026-11-23',until:'2026-11-24',roles:[['cozinha','Entrega de excedentes'],['recuperacao','Pesagem e destinação'],['artesao','Contribuição a partir da oficina']],next:[11],
   summary:'No exercício, 24 kg foram recebidos, 18 kg destinados e 6 kg aguardam triagem. O registro conserva o que ainda precisa de trabalho.'},
  {number:10,title:'Propostas para uma rota regional recorrente',category:'Necessidade de logística',state:'Negociação aberta',owner:'distribuidora',project:3,
   from:'2026-11-24',until:'2026-11-26',roles:[['distribuidora','Solicitação aberta'],['rota','Oferta de capacidade']],next:[],future:true,
   summary:'Uma rota recorrente ficou em estudo. A distribuidora pediu condições e a Rota do Vale apresentou disponibilidade. Proposta, aceite, execução e pagamento são etapas distintas.'},
  {number:11,title:'Próxima formação em reaproveitamento',category:'Formação e chamada de colaboração',state:'Atividade futura · necessidades abertas',owner:'casa',project:1,
   from:'2026-11-25',until:'2026-12-05',roles:[['casa','Planejamento'],['artesao','Facilitação em conversa'],['recuperacao','Materiais a confirmar']],next:[],future:true,learning:true,
   summary:'A formação retoma a oficina, a triagem e o roteiro de organização coletiva. A Casa procura material e facilitador. O apoio voluntário ainda depende de confirmação.'},
  {number:12,title:'Pedido de reparo de equipamento da loja',category:'Necessidade de reparo',state:'Oferta aberta · aceite pendente',owner:'loja',project:2,
   from:'2026-11-25',until:'2026-11-26',roles:[['loja','Solicitação aberta'],['tecnico','Oferta de reparo']],next:[],future:true,
   summary:'A loja precisa retomar o uso do equipamento. A pessoa técnica ofereceu avaliação e serviço. A proposta detalhada permanece restrita e o reparo ainda aguarda aceite.'},
  {number:14,title:'Roteiro de escalas entre a Casa e a cozinha',category:'Aprendizagem entre organizações',state:'Referência compartilhada · adaptação futura',owner:'casa',project:1,
   from:'2026-11-26',until:'2026-11-26',roles:[['casa','Compartilhamento do roteiro'],['cozinha','Adaptação em planejamento']],next:[11],learning:true,
   summary:'A Casa e a cozinha usam a avaliação S13 do Fórum e o roteiro da Biblioteca para conversar sobre distribuição de tarefas. A próxima aplicação e sua avaliação seguem abertas.'},
];
