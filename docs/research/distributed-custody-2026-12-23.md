# Custódia distribuída — proposta de investigação (23/12/2026)

Autorização do fundador: abrir PR e encaminhar contexto ao Claude. Pesquisa documental estacionável, sem alterar a prioridade única da Issue #16, sem implementação, instalação, gastos, deploy, merge ou dados privados. GPT coordena; Codex é sênior técnico; Claude contribui com investigação independente. Não há escolha tecnológica aprovada.

## Contexto e pergunta
DigItap transforma intenção em realização com memória. Memória Viva, custódia física, governança de acesso e inteligência são camadas distintas. Investigar se patrimônio autorizado pode sobreviver à perda de um provedor ou nó, preservando soberania humana, recuperação e portabilidade. Primeiro caso hipotético: patrimônio de engenharia sintético ou público, não dados pessoais. Relacionar ao Founder Absence Test somente após recuperar sua definição canônica.

Hipótese: criptografia no cliente, fragmentação com códigos de apagamento (por exemplo Reed–Solomon) e distribuição entre domínios de falha independentes podem reduzir dependência de um único custodiante. Fragmentação não equivale a criptografia; disponibilidade não equivale a descentralização; perda de chaves pode impedir recuperação; revogação não apaga cópias já divulgadas. Avaliar metadados, exclusão, recuperação de chaves, falhas correlacionadas, incentivos e custo total.

## Leitura inicial (fontes primárias a verificar)
- https://tahoe-lafs.org/ — armazenamento distribuído com criptografia e erasure coding.
- https://restic.net/ — backup criptografado; https://kopia.io/ — alternativa.
- https://syncthing.net/ — sincronização P2P, não substitui backup versionado.
- https://git-annex.branchable.com/ — gestão de conteúdo distribuído.
- https://docs.ipfs.tech/ — endereçamento por conteúdo, não garantia de persistência.
- https://www.storj.io/ — alternativa comercial/distribuída, custos a verificar.
- https://hypercore-protocol.org/ — replicação de logs.
- DropStore, FileTrust, RedundaNet e DisktroByte foram mencionados na conversa como pistas não verificadas; não assumir existência, maturidade ou adequação.

## Missão do Claude
Leia primeiro AGENTS.md, docs/00-master-context.md, sitrep/STATUS_REPORT.md, sitrep/HANDOFF.md e sitrep/PROJECT_PLAN.md (blocos vigentes). Recupere decisões anteriores de soberania, custódia, Memória Viva e recuperação antes de propor novidades. Investigue fontes primárias, compare alternativas por modelo de ameaça, recuperação, dependências, licenças, custo e manutenção. Distinga fatos, hipóteses e lacunas; preserve resultados negativos. Entregue parecer independente nesta PR, com fontes/versionamento e eventual experimento mínimo proposto (não executado). Priorize Tahoe-LAFS, Restic e Syncthing como candidatos iniciais, sem limitar a pesquisa a eles. Não crie backlog concorrente nem modifique código, infraestrutura ou documentos canônicos. Se não houver novidade material, diga isso. Codex revisará viabilidade local quando autorizado; fundador decide.

ENG pertinentes: 01 continuidade/reúso, 05 proteção, 08 revisão, 09 proveniência, 12 economia. Demais controles serão selecionados se houver execução autorizada. Estado: proposta, nenhuma homologação.
