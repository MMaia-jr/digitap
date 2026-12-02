# DIGITAP — Caso de referência XII Fórum

**Data:** 26/11/2026 · **Natureza:** especificação de experiência e corpus demonstrativo para execução incremental no beta.

## 1. Autoridade e limites

Continuação de DIGITAP-BETA-EVOLUTION-01, não uma reconstrução nem uma nova auditoria. Preservar a produção `81ea4dbb32f04206a42292dfecf850a87215176a`, o beta hospedado `729735e152a9ebca5cbffd7a7c83762e58da47ec` e o checkpoint local reportado `7824236`. Confirmar apenas o estado corrente da worktree `~/projects/digitap-dev`, branch `dev/digitap`, antes de trabalhar. Beta: Supabase `looaneeqzxikneophzlv`, Vercel `digitap-beta-fechado-20261116`. Reutilizar o território e os serviços existentes. Não apagar exemplos anteriores.

Fonte primária: MARTINS, Bruna Alves Prado. Desafios da Autogestão e da Metodologia Participativa para Organização do XII Fórum Regional de Agroecologia, no IF Sudeste MG campus Rio Pomba. In: GAZZANO, I.; GARCÍA, G. (org. editorial). VIII Congreso Latinoamericano de Agroecología 2020: Memorias, vol. II. Montevideo, 2021, pp. 446–451, ISBN 978-9974-0-1873-0. Arquivo `AE2020_Memorias_Volumen_II_compressed.pdf`. A Figura 1 da p. 447 foi inspecionada visualmente. A fonte é um relato de experiência, não uma avaliação causal de software.

Separar obrigatoriamente três níveis: **F** = fato relatado, com página; **S** = situação demonstrativa sintética inspirada na fonte; **R** = requisito candidato de produto derivado de F e exercitado em S. Nada sintético constitui fato histórico, adesão real, parceria, prova de impacto ou manifestação de pessoa real. Não cadastrar contas, contatos, fotografias ou representação das pessoas/instituições reais citadas no artigo. Não publicar o PDF integral ou dados pessoais. O título e referência bibliográfica podem identificar a fonte de inspiração, não uma parceria. Não chamar o cenário fictício de edição real do XII Fórum.

## 2. Registro factual — fonte de aceitação

| ID | Evidência do relato | Página |
|---|---|---|
| F01 | Fórum anual desde 2008, iniciativa estudantil com apoio e colaboração de diversos setores. XII edição de 8 a 12/10/2019. Aproximadamente 300 pessoas; 43 na organização, 126 colaboradores e cerca de 133 inscritos. Não inferir unicidade nem somar categorias como total exato. | 446–447 |
| F02 | 3 mesas, 1 cine-debate, 4 minicursos, 11 oficinas, 7 grupos de discussão, 12 apresentações de trabalhos científicos/relatos, 4 relatos convidados, 12 terapias de saúde integral; cobertura colaborativa, ciranda infantil, apresentações culturais, banquete. | 446 |
| F03 | Avaliação coletiva da edição anterior com metodologia “que bom, que pena e que tal”; apenas cinco participantes nessa avaliação. | 447–448 |
| F04 | Organograma: 11 áreas em 7 comissões: coordenação geral; alimentação; divulgação; científico/relatoria; mística/ciranda; credenciamento/financeiro; infraestrutura/decoração. Cada comissão com cronograma e autonomia operacional; reuniões gerais abertas e decisões essenciais priorizando consenso. | 447, figura 1 |
| F05 | Tema, planejamento estratégico, cronograma, reuniões com professores, capacitações, programação, festas, editais, lotes promocionais, cotas/cartas de patrocínio, convites, parcerias, pré-Fórum e Fórum. | 447–448 |
| F06 | Programação coerente com tema, valorização de experiências locais, interdisciplinaridade, qualidade em vez de quantidade, mobilização de agricultores com transporte e gratuidade, diálogo com lideranças e instituições. | 448 |
| F07 | Divulgação e infraestrutura/decoração com muitos interessados; financeiro/credenciamento sem representação. Falta de diálogo, registros internos e cooperação, ociosidade coexistindo com sobrecarga. Demandas das comissões variam no tempo. | 448–449 |
| F08 | Festa da Primavera com saldo positivo mas rendimento inferior às expectativas, trabalho voluntário e espaço cedido contribuindo para o saldo; imprevistos e preparação insuficiente. | 449 |
| F09 | Baixa participação no pré-Fórum, trabalho concentrado, cerca de dez dias intensos e 16 horas diárias para os mais comprometidos. Pós-Fórum com pendências e conflitos decorrentes do esgotamento. | 449 |
| F10 | Banquete: dimensionamento, infraestrutura e escalas deficientes, atraso, desperdício; restos compostados. Expressões culturais espontâneas interferiram na programação. | 449 |
| F11 | Capacitações propostas, algumas realizadas, adesão inferior à esperada. Participação docente/discente abaixo da expectativa, embora alguns docentes tenham contribuído efetivamente. | 450 |
| F12 | Aprimoramento de banco de dados online anterior: documentos, requerimentos, modelos, editais, atas e registros de atividades. | 450 |
| F13 | Desafios: ausência de cultura de planejamento e pensamento sistêmico, concentração de responsabilidades, desgaste, dificuldade de diálogo e afinidade, necessidade de protagonismo, liderança distribuída e profissionalismo. | 450–451 |

## 3. Corpus demonstrativo integrado

Nome público sugerido: **Fórum de Agroecologia e Vida Comunitária — demonstração DigItap**. Cenário fictício territorial inspirado no relato; sem associação institucional real. Usar IDs estáveis com prefixo `forum-demo-` no manifesto (mapear aos IDs nativos do domínio; não impor formato incompatível). Reaproveitar sujeitos demonstrativos existentes quando seus atributos e vínculos forem coerentes, sem alterar indevidamente suas histórias. Os nomes abaixo são rótulos de papéis sintéticos, não identidades de pessoas reais.

### 3.1 Sujeitos e relações

| ID lógico | Presença demonstrativa | Capacidade e relação |
|---|---|---|
| P01 | Pessoa articuladora | Coordenação, facilitação de reunião; acumula compromissos. |
| P02 | Pessoa educadora | Metodologias participativas e oficina de relatoria. |
| P03 | Pessoa comunicadora | Design, redação e mobilização. |
| P04 | Pessoa fotógrafa | Cobertura colaborativa e registro de portfólio autorizado. |
| P05 | Pessoa agricultora | Produção de alimentos e intercâmbio de saberes; precisa de transporte. |
| P06 | Pessoa cozinheira | Alimentação, planejamento de porções e compostagem. |
| P07 | Pessoa com capacidade administrativa | Organização financeira; disponibilidade parcial; oferece ajuda voluntária. |
| P08 | Pessoa participante | Interesse em formação; relata aprendizado e dificuldade de acesso. |
| P09 | Pessoa de produção cultural | Expressões culturais, articulação de horários. |
| O01 | Organização anfitriã fictícia | Cede espaço e apoia a realização, sem presumir que representa todas as pessoas. |
| O02 | Empresa demonstrativa de comunicação visual | Capacidade de impressão de cartazes; oferta ainda não contratada. |
| O03 | Empresa demonstrativa de transporte | Oferta condicionada a confirmação de rota e recursos. |
| C01 | Coletivo demonstrativo de agroecologia | Mobilização e formação; não presumir representação ativa ou atestações inexistentes. |

Comissões/frentes a representar usando o domínio existente: coordenação, alimentação, divulgação, científico/relatoria, mística/ciranda, credenciamento/financeiro, infraestrutura/decoração (F04). Elas são frentes de trabalho de uma iniciativa, não necessariamente sete novas entidades jurídicas nem sete coletivos independentes. Se o domínio não suportar um vínculo estruturado, não maquiar a relação com mera descrição e chamá-la de funcional.

### 3.2 Linha do tempo e registros de ação

Todos os itens abaixo são **S**, inclusive os textos de perspectivas, decisões e estados. Datas relativas à realização T0 são parâmetros do cenário, não datas históricas. Usar datas coerentes com o beta, distinguindo passado e futuro. Não importar números históricos como métricas desta simulação.

| ID | Momento | Registro demonstrativo | Relações e estado |
|---|---|---|---|
| S01 | T−90 | Avaliação de encontro anterior: boa troca de saberes, organização concentrada, proposta de distribuir responsabilidades. | P01/P02/P08; relatório e sugestões separadas da decisão. F03/F13. |
| S02 | T−80 | Reunião geral: intenção de organizar fórum, definição provisória de tema, formação das frentes. | Projeto comum; reunião aberta; tema definido, programação provisória, transporte pendente. F04–F06. |
| S03 | T−70 | Necessidade de apoio financeiro/credenciamento sem responsável confirmado. | P01 solicita; P07 oferece capacidade, mas ainda não aceitou compromisso. F07. |
| S04 | T−60 | Oficina de metodologia e relatoria. | P02 facilita; P03 participa; atividade realizada, participação abaixo da expectativa sem inventar número. Material demonstrativo reutilizável. F11. |
| S05 | T−50 | Preparação de chamada para oficinas e feira; mobilização de agricultores. | P03, P05, O02. Cartão de divulgação fictício, texto de chamada, link da atividade. Transporte pendente em O03. F05–F06. |
| S06 | T−40 | Festa de mobilização e captação com saldo positivo abaixo da meta. | P01/P07/O01; trabalho voluntário e espaço cedido separados de desembolso monetário. F08. |
| S07 | T−20 | Programação densa: proposta de reduzir espaços simultâneos; alternativa de manter programação completa. | P02/P09; decisão essencial pendente da reunião geral; não fabricar consenso. F06/F13. |
| S08 | T−7 | Pré-Fórum: preparação atrasada e responsáveis concentrados. | P01 possui múltiplas responsabilidades; P03 terminou material, pode oferecer apoio; redistribuição só mediante aceite. F07/F09. |
| S09 | T0 | Oficina de práticas agroecológicas realizada; cobertura colaborativa. | P02 facilitadora, P05 contribui com saberes, P04 registra trabalho, P08 participa. Um único evento, registros independentes. F02/F06. |
| S10 | T0 | Banquete: atraso, dificuldade de escalas, sobras, compostagem. | P06 e P05; relato de ocorrência e mitigação; sem métricas de desperdício inventadas. F10. |
| S11 | T0 | Expressão cultural conflita com horário de grupo de discussão. | P09 e P02; perspectivas diferentes e proposta de coordenação futura. F10. |
| S12 | T+3 | Pós-Fórum: resultado realizado e pendências de devolução de materiais, documentação e avaliação. | P01 e O01, obrigações em aberto; não marcar prestação de contas concluída automaticamente. F09/F12. |
| S13 | T+10 | Avaliação participativa e aprendizado para edição seguinte. | P08 propõe programação com intervalos; P06 sugere dimensionamento e escala; P02 propõe oficina prática de relatoria. F03/F10/F13. |
| S14 | T+30 | Nova iniciativa: formação em organização comunitária e reaproveitamento de materiais. | P02/C01; atividade futura, necessidades, referências autorizadas e convite a conhecer/participar. F12/F13. |

### 3.3 Múltiplos registros da mesma oficina (S09)

| Autor sintético | Texto demonstrativo | Destino/visibilidade pretendida |
|---|---|---|
| P02 | Facilitei a oficina; a discussão sobre saberes locais exigiu mais tempo do que prevíamos. Quero revisar a metodologia com o grupo. | Registro autoral; resumo público somente se publicado pelo titular. |
| P05 | Compartilhei uma prática de cultivo e trouxe uma questão sobre transporte para os encontros seguintes. | Contribuição pessoal; necessidade de transporte somente pública por opção do titular. |
| P04 | Produzi uma série de registros visuais da oficina. A imagem ilustrativa do material está no meu portfólio. | Portfólio público demonstrativo com mídia fictícia/autorizada e autoria; evidências privadas separadas. |
| P08 | Aprendi uma prática que quero experimentar. A programação simultânea me impediu de participar de outro espaço. | Relato próprio; não precisa concordar com o relatório do organizador. |
| O01 | A oficina prevista aconteceu. A revisão do material e a avaliação coletiva continuam pendentes. | Declaração institucional de representante autorizado, sem apropriar autoria individual. |

Um registro de participação não confere representação, edição do evento ou leitura dos anexos privados alheios. Não transformar interesse, inscrição, colaboração, realização e atestação em um único estado.

### 3.4 Finanças, comunicação e aprendizagem

Exercício financeiro exclusivamente sintético S06: previsão de receita R$ 800 e despesa R$ 500 (saldo planejado R$ 300); declaração demonstrativa de receita R$ 650 e despesa R$ 500 (saldo declarado R$ 150). Diferença de saldo R$ −150. O espaço cedido e o trabalho voluntário ficam em itens não monetários, sem valorar arbitrariamente. Se o TAP08 não suportar algum tipo de item, preservar a distinção na forma suportada e registrar a lacuna. Não gerar recibo, nota fiscal ou comprovante bancário falso. Anexo de exercício pode ser um texto marcado SIMULAÇÃO SEM VALIDADE COMPROBATÓRIA, com visibilidade privada.

Comunicação S05/S09/S13: produzir uma chamada fictícia, uma peça visual demonstrativa sem marcas reais, um resumo de realização autorizado e um convite para S14. Reutilizar mídias já autorizadas ou criar peças tipográficas originais; não copiar fotos de pessoas reais. Permitir compartilhar a página pública correspondente, sem disparar mensagens, publicar redes sociais ou afirmar publicação efetiva. Diferenciar peça preparada, link compartilhável e campanha efetivamente realizada. Não criar perfis sociais ou contatos externos falsamente atribuídos a terceiros.

Educação: recuperar S01 e S13 pela Biblioteca ou pelos mecanismos existentes; transformar lições em um roteiro reutilizável de organização (quem precisa participar, objetivos, dependências, responsabilidades, revisão, comunicação, fechamento). O roteiro serve ao trabalho, não é curso obrigatório. Exemplo: necessidade financeira S03 pode motivar formação em orçamento; P07 decide se pode ajudar, não recebe atribuição automática. A assistência contextual, se disponível sem custo, apresenta fontes autorizadas e alternativas; se inferência real continuar desabilitada, manter alternativa manual utilizável e informar limitação. Não inventar resultado de IA.

## 4. Critérios de aceite outside-in

Escrever testes de cenário antes de modificar código funcional. Exercitar o que já existe primeiro, classificar cada cenário como suportado, parcial ou ausente; implementar somente lacunas necessárias à experiência. Não transformar cada critério em módulo novo. Não ampliar schema remotamente sem autorização específica.

| ID | Jornada observável no beta |
|---|---|
| R01 | Visitante sem conta DigItap encontra a iniciativa pela Praça, compreende finalidade, percorre atividades, pessoas, organizações, necessidades e aprendizados autorizados e retorna ao contexto. Não expõe dados privados. |
| R02 | A mesma atividade S09 é recuperável pelos contextos autorizados de participantes diferentes sem duplicar evento como se fossem cinco eventos. Registros têm autoria e visibilidade próprias; outro titular não pode editar ou ler conteúdo privado não autorizado. |
| R03 | S03 aparece como necessidade não atendida; oferta de P07 é distinguível de compromisso confirmado; aceitar/recusar, se suportado, preserva autorização e persistência. Sem atribuição automática. |
| R04 | Reuniões e frentes exibem responsáveis, estado e dependências disponíveis. Decisão operacional não se confunde com decisão geral; S07 permanece pendente sem consenso inventado. Não presumir votação, mandato ou mecanismo não existente. |
| R05 | S08 permite reconhecer concentração de compromissos e necessidade de apoio a partir de registros explícitos; nenhuma classificação de pessoas ou vigilância de produtividade. |
| R06 | S06 e S12 distinguem previsão, declaração, evidência, recursos não monetários e pendências; leitura/escrita somente autorizadas; saldo consistente; sem afirmar conformidade oficial. |
| R07 | S04/S13/S14 mostram aprendizagem e continuidade: uma pessoa encontra uma lição anterior, a utiliza como referência e retoma uma iniciativa depois de nova sessão. |
| R08 | S05 oferece peça de divulgação e link direto ao conteúdo; metadados públicos adequados, alternativa copiar link; conteúdo privado nunca vaza em prévia. |
| R09 | Uma atividade realizada com resultado incompleto (S10/S11) pode coexistir com uma crítica e um encaminhamento; não confundir declaração de ocorrência com prova verificada. |
| R10 | QA independente em navegador, desktop/mobile, com identidades sintéticas distintas e nova sessão, percorre R01–R09, registra evidência focal, nega acesso indevido e remove exclusivamente fixtures de QA. Os exemplos persistentes permanecem. |
| R11 | Fundador abre URL estável, explora o cenário sem conta DigItap e consegue compreender a complexidade sem tutorial. Participação autenticada segue controle de acesso vigente e preserva intenção. Aceite humano não substituído por teste. |

## 5. Execução, dados e entrega

1. Preservar a versão estável atual e o ponto de recuperação proporcional ao delta. Usar scripts de povoamento existentes, extensão idempotente e manifesto de IDs estáveis, autoria e visibilidade. Separar material factual, registro demonstrativo e fixture transitória de QA. Não gravar credenciais no corpus. Não excluir dados anteriores nem limpar tabelas globalmente.
2. Mapear cada registro do corpus aos serviços reais enquanto o materializa. Não produzir auditoria geral. Priorizar o caso S09 (múltiplos autores), S03/S08 (necessidades e colaboração), S06/S12 (prestação), S13/S14 (memória e educação) e S05 (circulação). Acrescentar os demais itens coerentemente. Aproveitar One Tap, E4, TAP08, portfólios, biblioteca, ideias, atividades e mecanismos de autorização. Não presumir suporte sem teste. Caso haja lacuna que exija migração, custo, exposição de dados ou mudança relevante de infraestrutura, delimitar a autorização e avançar com os recortes independentes.
3. TDD, commits pequenos, QA independente proporcional ao delta e deploy no beta somente após aprovação técnica. Não repetir homologações que o delta não invalida; verificar o alias estável e manter rollback para candidata anterior. Nenhuma promoção da produção. Sem inferência paga, gastos, convites, publicação externa ou mudanças destrutivas.
4. Entregar URL navegável com o cenário interligado, SHA, caminho simples de exploração, mapa dos cenários aprovados/parciais/ausentes, limitações e checkpoint atualizado. Não entregar só texto longo, telas estáticas, indicadores fictícios ou suíte verde. A experiência deve demonstrar como agir, aprender, contribuir, comunicar e retomar trabalho. Não afirmar que o software resolve a autogestão: avaliar se facilita atividades observáveis sem substituir decisão humana.

**Critério de sucesso:** o visitante percebe que a iniciativa é uma construção coletiva, e os participantes conseguem encontrar oportunidades de contribuição, registrar perspectivas próprias, reconhecer compromissos e aproveitar aprendizagens anteriores com menos trabalho de coordenação. A redução efetiva de sobrecarga e o impacto territorial permanecem hipóteses a avaliar com uso real.
