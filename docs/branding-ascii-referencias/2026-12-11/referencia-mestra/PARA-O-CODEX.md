# Codex — completar a referência-mestra na PR #20

A documentação deste diretório registra a decisão humana posterior ao lote anterior de referências. Leia [README.md](README.md) e [manifesto-ativos.json](manifesto-ativos.json). A decisão de branding foi aprovada; a implementação visual anterior, não.

## Pendência objetiva: originais da referência

O ChatGPT conferiu o ZIP e os hashes dos seis PNGs no ambiente preparador. O conector remoto não disponibilizou seus bytes para transferência direta. Os binários ainda não foram gravados. O arquivo local de origem é `DigItap_Branding_2026-12-11.zip`, fornecido ao fundador. Procure-o somente na área de trabalho/Downloads autorizada, sem vasculhar arquivos pessoais. Se não estiver acessível, solicite apenas esse pacote.

1. Reconcilie a branch existente `docs/branding-ascii-referencias-20261211` e o HEAD atual da PR #20, preservando alterações concorrentes. Use o checkout autorizado já existente da branch documental, sem trocar a candidata do MVP, criar worktree nova ou fazer reset.
2. Leia o manifesto local do ZIP e confira SHA-256, tamanho, dimensões e identidade dos três originais canônicos com o manifesto publicado. Não usar imagens parecidas, WebP históricos ou regeneração. Confirme também a integridade do ZIP.
3. Incorpore apenas os três originais byte a byte sob `referencia-mestra/referencias/` deste diretório; derivados de inspeção permanecem disponíveis no pacote e podem ser reproduzidos com os parâmetros do manifesto. Não versionar o registro de Memória Viva privada, ZIP bruto, logs, capturas com dados pessoais ou fontes fotográficas adicionais. O pacote completo não é asset de runtime.
4. Antes de qualquer escrita/push, confira autoridade aplicável e escopo de arquivos. Se o ambiente exigir grant local, respeite-o. Faça um único incremento documental verificável, com Conventional Commit, sem autoria adicional. Não tocar main, código, PR #19 ou outras branches. Não fazer merge. Após transferência, confira o SHA de cada blob publicado, atualize o recibo da seleção e registre o resultado na PR #20. Se houver conflito, pare e reconcilie.
5. Abra visualmente os três originais; use a ampliação para detalhes. Só então compare o estado da mesma BETA INTEGRADA 01. A prancha é um sistema visual, não uma home inteira. Rejeição anterior da arte e da logo permanece. Não iniciar nova exploração de branding.

## Critério de fechamento da pendência documental

Três originais remotos com bytes e hashes idênticos ao manifesto, sem arquivos privados, sem mudança de produto, recibo com commit e seleção publicada na PR existente. O campo statusAtRecord do manifesto conserva o estado histórico desta passagem; não é evidência de presença remota.

A seguir, somente leitura da candidata e identificação das divergências concretas de marca/arte. Apresentar delta mínimo, testes primeiro, preimages/hashes, comparação visual e rollback. Não alterar produto ou infraestrutura sem autorização específica. A conclusão da Beta Integral continua sendo a missão.
