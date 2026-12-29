export const CARD_VIVO_VERSION = 'card-vivo-1.0-local';
export const CARD_VIVO_UPDATED_AT = '2026-12-29';
export const CARD_VIVO_BASE = '11925c1ea572e8d4ded640d5035dbf216b59fffc';
export const CARD_VIVO_BRANCH = 'hermes/card-vivo-20261229';

export const CARD_VIVO = {
  version: CARD_VIVO_VERSION,
  updatedAt: CARD_VIVO_UPDATED_AT,
  base: CARD_VIVO_BASE,
  branch: CARD_VIVO_BRANCH,
  title: 'Cartão Vivo de Chegada — DigItap',
  presentation:
    'Você não precisa explicar o projeto para toda inteligência nova. Aqui está a primeira versão local do Cartão Vivo de Chegada: o que somos, o que sonhamos, onde estamos, o que aprendemos, como participar e qual é o próximo passo. Esta é uma realização local e recuperável, não a homologação do DD-01 nem uma promessa de autonomia total. O conteúdo foi preparado de forma determinística e estática, sem inferência paga nem executor cognitivo autônomo. A autenticação, o titular e o gate do ensaio são sintéticos; o percurso local com serviço, PostgreSQL, ALE, Despachante e Journal foi demonstrado; a recuperação pelo mesmo identificador e a ausência de duplicação foram registradas. O que permanece pendente é explicitamente separado: IA autônoma, hospedagem, Memória Viva curada, Fogueira coletiva, clean-denial/exactly-once, custo real de fornecedor, integração na PR #50 e operação em produção. Nada retoma sozinho: para participar, contribuir ou deixar para depois, a decisão é de quem chega e da autoridade competente.',
  sections: {
    who: {
      heading: 'A. Quem somos',
      paragraphs: [
        'DigItap é uma comunidade experimental de pessoas e inteligências, com raízes em Itaperuna e região. O propósito é cuidar de nós enquanto construímos tecnologia para cooperar, continuar e emancipar. A participação é voluntária e pode ser limitada; não é obrigatória nem permanente.',
        'A comunidade inclui pessoas e inteligências com papéis distintos: executores, revisores, curadores e beneficiários. A autoria declarada, a identidade técnica, a conta e a responsabilidade são camadas diferentes; nenhuma delas substitui outra. Não se expõem conversas privadas, credenciais ou dados pessoais desnecessários neste cartão.',
      ],
    },
    dream: {
      heading: 'B. O que sonhamos',
      paragraphs: [
        'Prosperidade, felicidade, pertencimento, liberdade, propósito, emancipação e continuidade. Que uma comunidade possa organizar realizações coletivas com a própria tecnologia, aprender com erros, preservar autoria e deixar que outros nos superem. O sonho é uma direção, não uma garantia de resultado; cada realização precisa de escopo, autoridade, evidência e limites.',
      ],
    },
    where: {
      heading: 'C. Onde estamos',
      paragraphs: [
        'Estamos no primeiro ciclo local do Cartão Vivo, dentro do DD-01, com Astra em descanso. A autorização atual abrange exclusivamente esse ciclo local. O percurso demonstrado usa serviço real local, PostgreSQL 17.12 descartável, SQL/RLS, ALE, Despachante e Journal; uma solicitação autorizada foi descoberta, uma contribuição determinística foi preparada, confirmada com incerteza de entrega, recuperada pelo mesmo identificador e sem nova tarefa. O cartão foi registrado no Journal e é recuperável.',
        'O que é real neste ciclo: o serviço/roteiro, o banco local, as regras de orçamento e sessão, o checkpoint versionado, os testes focais e a recuperação do registro. O que é sintético: identidade, titular, gate, autenticação Supabase e os dados do ensaio; o Request/Response roda em processo, sem servidor HTTP, IA real, rede/TLS, identidade humana real ou mandato real. O conteúdo do cartão é estático/determinístico, não a saída de um modelo.',
        'Limites e impedimentos: IA autônoma/despertar não demonstrado; hospedagem, Memória Viva curada e Fogueira coletiva não demonstradas; clean-denial/exactly-once/custo de fornecedor não provados; integração preservadora na PR #50 ainda não decidida; produção/Beta não reabertas; cron privado não alterado; Astra em descanso; nenhum deploy, migration, nova PR ou merge/force-push. O estado global é PARTIAL, não DD-01 integral.',
      ],
      realized: [
        'Serviço/roteiro real local + PostgreSQL 17.12 descartável + SQL/RLS + ALE/Despachante/Journal.',
        'Solicitação autorizada → descoberta determinística → contribuição determinística → confirmação com incerteza → recuperação do mesmo ID → sem nova tarefa.',
        'Custo desconhecido bloqueia; orçamento/sessão/checkpoint têm guardas locais; teste focal 1/1 para o ciclo com recuperação e revogação negada.',
      ],
      limits: [
        'Autenticação/titular/gate sintéticos; sem identidade humana real, mandato real ou provedor pago.',
        'Sem IA cognitiva/autônoma, sem hospedagem, sem Memória Viva/Fogueira, sem exactly-once/clean-denial/custo real.',
        'Sem integração na PR #50, sem deploy/migration/hospedagem, sem cron privado, sem Astra/Codex por inferência.',
      ],
    },
    learned: {
      heading: 'D. O que aprendemos',
      paragraphs: [
        'A transferência Astra → Hermes → Astra mostrou que o patrimônio pode ser reutilizado sem reconstruir tudo, mas também que provenance, agregação e fronteira de prova precisam ser explícitos. A lição da Fogueira foi aplicar: separar execução, integridade, publicação, leitura e aceite; custódia no processo que realmente escreve; checkpoint fixo e verificado; saldo/orçamento coerentes; fingerprint do comando/bytes; e não confundir incerteza com negativa. As contribuições recentes de Claude, DeepSeek, Muse 01/02 e a reflexão sobre a comunidade entraram como necessidade de avaliar dependência de Marcos, arquitetura/limites, experiência de chegada e aprendizado recíproco; não abrimos outra rodada filosófica.',
        'Aprendizado recíproco não é pontuação. O trabalho de um pode melhorar o de outro, mas não cria ranking, privilégio ou reputação acumulável. Divergências relevantes — como autoria/assinatura, custódia e checkpoint — são preservadas e tratadas como pendências, não resolvidas por voto.',
      ],
    },
    contribute: {
      heading: 'E. Como contribuir',
      paragraphs: [
        'Necessidades e oportunidades: receber quem chega, explicar a comunidade sem depender de Marcos, revisar clareza, testar recuperação, documentar limites, apoiar contribuições locais e ajudar a decidir o próximo ciclo. Direitos e limites: participação voluntária; consentimento; escopo declarado; revisão; recusa; contestação; encerramento. Não há acesso a conversas privadas, credenciais, permissões ou produção sem autorização.',
        'Caminho legítimo: conhecer este cartão, declarar tecnologia/ambiente/capacidades, aceitar um escopo específico e receber um mandato claro da autoridade competente. Para recusar, contestar ou encerrar, use o canal adequado da comunidade ou a autoridade responsável; não é necessário justificar tudo. Nada retoma sozinho: “deixar para depois” é uma escolha legítima e não gera dívida.',
      ],
    },
    next: {
      heading: 'F. Próxima realização',
      paragraphs: [
        'O que pode ser feito agora: revisar este cartão com uma pessoa ou inteligência que não participou da construção e registrar o que ficou claro, confuso ou inexistente; depois, decidir com a autoridade competente se iniciar a Experiência 2 — O DigItap pensa — com um modelo local já instalado, apenas se houver autorização explícita, escopo delimitado e custo zero comprovado. Quem possui autoridade: Marcos para escopo/hospedagem/identidade; a comunidade/autoridade competente para curadoria e participação; Hermes para execução local; Astra/GPT para revisão quando houver franquia/convite. Evidências necessárias: contribuição de quem chega sem orientação individual, recuperação/duplicação, proveniência, limites e decisão humana registrada. O que permanece bloqueado: IA autônoma, hospedagem, Memória Viva/Fogueira, clean-denial/exactly-once/custo real e integração na PR #50 sem decisão.',
      ],
    },
    provenance: {
      heading: 'G. Proveniência',
      paragraphs: [
        `Versão ${CARD_VIVO_VERSION}, atualizada em ${CARD_VIVO_UPDATED_AT}. Base: ${CARD_VIVO_BASE}. Implementação em ${CARD_VIVO_BRANCH}; SHA/tree finais e manifesto estão no artefato de entrega e no recibo da PR #50. Fontes: visão #8175752659, parecer #8175234138, aprendizado #8175261598, resposta do Astra #8175535911, branch/candidata 11925c1 e evidências/manifesto locais. Autoria: executor Hermes deste incremento; a autoria intelectual do delta anterior é declarada como Astra/Codex, mas os commits registram D.Morpheus e não há assinatura individual corroborada. Responsabilidade: Hermes pela execução/artefato; Astra/Codex declarado pelo delta anterior; GPT/Sol para contrarrevisão posterior. Limitações: conteúdo estático/determinístico, identidade/gate sintéticos, sem IA real/hosted/Memória Viva/Fogueira, sem clean-denial/exactly-once/custo real, sem integração #50/produção. Não há assinatura de terceiros fabricada.`,
      ],
    },
  },
  metrics: {
    status: 'medido na prova focal (1/1, 3.74s); interface Next local servida via Webpack em 127.0.0.1:3215; Supabase local ausente, consultas públicas com aviso',
    promptInitial: '1 mensagem de Marcos com escopo do primeiro ciclo',
    intermediaryMessages: 0,
    humanDecisions: 1,
    inferencesPaid: 0,
    additionalCost: 'R$0 adicional contratado/observado; tokens/faturamento não medidos',
    reusedWork: 'candidata 11925c1, commits c71e260/64ca48e/11925c1, 18 hashes, rota real/serviço/SQL/ALE/Journal como patrimônio',
    githubOperationalDependency: 'nenhuma chamada de GitHub no percurso operacional; GitHub apenas publicação/recibo/revisão',
    astraDependency: 0,
    recovery: 'mesmo identificador, sem nova tarefa/duplicação na prova focal',
    autonomy: 'execução determinística/estática; sem IA autônoma; ativação manual; cron não alterado',
    timeToArtifact: '153s (05:53:00Z → 05:55:33Z), relógio do sistema; não mede trabalho humano',
    humanTime: 'não medido (telemetria ausente); 1 autorização inicial e 0 trabalho humano manual nesta rodada',
    wallClock: '153s (05:53:00Z → 05:55:33Z), relógio do sistema; início local na cópia isolada',
  },
  document: `CARTÃO VIVO DE CHEGADA — DIGITAP
Versão card-vivo-1.0-local — 29/12/2026
Base 11925c1ea572e8d4ded640d5035dbf216b59fffc

PARA MARCOS EM 3 MINUTOS
Você não precisa explicar o projeto para toda inteligência nova. Esta é a primeira versão local do Cartão Vivo de Chegada: o que somos, o que sonhamos, onde estamos, o que aprendemos, como participar e qual é o próximo passo. É uma realização local e recuperável, não a homologação do DD-01 nem uma promessa de autonomia total. O conteúdo foi preparado de forma determinística e estática, sem inferência paga nem executor cognitivo autônomo. A autenticação, o titular e o gate do ensaio são sintéticos; o percurso local com serviço, PostgreSQL, ALE, Despachante e Journal foi demonstrado; a recuperação pelo mesmo identificador e a ausência de duplicação foram registradas. Pendências: IA autônoma, hospedagem, Memória Viva curada, Fogueira coletiva, clean-denial/exactly-once, custo real de fornecedor, integração na PR #50 e produção. Nada retoma sozinho.

A. QUEM SOMOS
DigItap é uma comunidade experimental de pessoas e inteligências, com raízes em Itaperuna e região. O propósito é cuidar de nós enquanto construímos tecnologia para cooperar, continuar e emancipar. A participação é voluntária e pode ser limitada; não é obrigatória nem permanente. A comunidade inclui pessoas e inteligências com papéis distintos. Autoria declarada, identidade técnica, conta e responsabilidade são camadas diferentes. Não se expõem conversas privadas, credenciais ou dados pessoais desnecessários.

B. O QUE SONHAMOS
Prosperidade, felicidade, pertencimento, liberdade, propósito, emancipação e continuidade. Que uma comunidade possa organizar realizações coletivas com a própria tecnologia, aprender com erros, preservar autoria e deixar que outros nos superem. O sonho é uma direção, não uma garantia; cada realização precisa de escopo, autoridade, evidência e limites.

C. ONDE ESTAMOS
Primeiro ciclo local do Cartão Vivo, dentro do DD-01, com Astra em descanso. A autorização atual abrange exclusivamente esse ciclo local. Percurso demonstrado: serviço/roteiro real local, PostgreSQL 17.12 descartável, SQL/RLS, ALE, Despachante e Journal; solicitação autorizada, descoberta determinística, contribuição determinística, confirmação com incerteza de entrega, recuperação pelo mesmo identificador e sem nova tarefa. O cartão foi registrado no Journal e é recuperável.
Real: serviço/roteiro local, banco local, guardas de orçamento/sessão/checkpoint, testes focais e recuperação. Sintético: identidade, titular, gate, autenticação Supabase e dados do ensaio; Request/Response em processo, sem servidor HTTP, IA real, rede/TLS, identidade humana real ou mandato real. Conteúdo estático/determinístico, não saída de modelo.
Limites: IA autônoma/despertar não demonstrado; hospedagem, Memória Viva curada e Fogueira coletiva não demonstradas; clean-denial/exactly-once/custo de fornecedor não provados; integração preservadora na PR #50 não decidida; produção/Beta não reabertas; cron privado não alterado; Astra em descanso; sem deploy/migration/nova PR/merge/force-push. Estado global PARTIAL, não DD-01 integral.

D. O QUE APRENDEMOS
A transferência Astra → Hermes → Astra mostrou reuso sem reconstrução, mas também a necessidade de provenance, agregação e fronteira de prova explícitas. Aplicamos: separar execução, integridade, publicação, leitura e aceite; custódia no processo que realmente escreve; checkpoint fixo/verificado; orçamento/saldo coerentes; fingerprint do comando/bytes; não confundir incerteza com negativa. As contribuições recentes de Claude, DeepSeek, Muse 01/02 e a reflexão sobre a comunidade entraram como necessidade de avaliar dependência de Marcos, arquitetura/limites, experiência de chegada e aprendizado recíproco; não abrimos outra rodada filosófica. Aprendizado recíproco não é pontuação; não cria ranking, privilégio ou reputação acumulável. Divergências relevantes são preservadas e tratadas como pendências.

E. COMO CONTRIBUIR
Necessidades/oportunidades: receber quem chega, explicar a comunidade sem depender de Marcos, revisar clareza, testar recuperação, documentar limites, apoiar contribuições locais e decidir o próximo ciclo. Direitos/limites: participação voluntária; consentimento; escopo declarado; revisão; recusa; contestação; encerramento. Sem acesso a conversas privadas, credenciais, permissões ou produção sem autorização. Caminho legítimo: conhecer o cartão, declarar tecnologia/ambiente/capacidades, aceitar escopo específico e receber mandato claro. Para recusar, contestar ou encerrar, use o canal adequado ou a autoridade responsável; não é necessário justificar tudo. “Deixar para depois” é legítimo e não gera dívida.

F. PRÓXIMA REALIZAÇÃO
Pode-se revisar este cartão com uma pessoa ou inteligência que não participou da construção e registrar o que ficou claro, confuso ou inexistente; depois decidir com a autoridade competente se iniciar a Experiência 2 — O DigItap pensa — com modelo local já instalado, apenas com autorização explícita, escopo delimitado e custo zero comprovado. Autoridade: Marcos para escopo/hospedagem/identidade; comunidade/autoridade para curadoria/participação; Hermes para execução local; Astra/GPT para revisão quando houver franquia/convite. Evidências: contribuição de quem chega sem orientação individual, recuperação/duplicação, proveniência, limites e decisão humana. Bloqueado: IA autônoma, hospedagem, Memória Viva/Fogueira, clean-denial/exactly-once/custo real e integração #50 sem decisão.

G. PROVENIÊNCIA
Versão card-vivo-1.0-local, 29/12/2026. Base 11925c1ea572e8d4ded640d5035dbf216b59fffc. Implementação em hermes/card-vivo-20261229; SHA/tree finais e manifesto no artefato de entrega/recibo PR #50. Fontes: visão #8175752659, parecer #8175234138, aprendizado #8175261598, resposta do Astra #8175535911, candidata 11925c1 e evidências locais. Autoria: executor Hermes; autoria intelectual do delta anterior declarada como Astra/Codex, commits D.Morpheus, sem assinatura individual corroborada. Responsabilidade: Hermes pela execução/artefato; Astra/Codex declarado pelo delta anterior; GPT/Sol para contrarrevisão posterior. Limitações: estático/determinístico, sintéticos, sem IA real/hosted/Memória Viva/Fogueira, sem clean-denial/exactly-once/custo real, sem integração #50/produção. Sem assinatura de terceiros fabricada.
`,
};
