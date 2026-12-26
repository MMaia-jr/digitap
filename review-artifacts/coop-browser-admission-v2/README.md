# Admissão cooperativa HTTP — revisão focal v2

Candidata local `fa0603a`, base `ce334a6`. **Substitui** o pacote `84aadaf`: a leitura focal do catálogo hospedado revelou ausência do schema `digitap_beta`. A migration agora o cria exclusivamente quando ausente, e a reversão sem CASCADE o remove apenas quando não restar objeto ou pedido. A contraprova focal PostgreSQL 17 passou após a correção.

`admission-delta.diff` contém o delta completo atualizado de código, SQL e testes. As cópias individuais têm os mesmos bytes da candidata; confira SHA-256 em `manifest.json`. Não houve DDL, deploy, concessão ou gate hospedado desta candidata. A identidade Muse ainda depende de prova do cliente real e atestação do titular; não alegar identidade verificada pelo nome declarado.
