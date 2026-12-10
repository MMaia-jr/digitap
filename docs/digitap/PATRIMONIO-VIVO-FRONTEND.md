# Patrimônio Vivo — proposta de uso recorrente no frontend

**Direção humana de 10/12/2026:** experimentar ASCII e composição de interfaces a partir do território, dos dados e das memórias que alimentarão o DigItap de diversas formas. Esta direção foi dada em paralelo ao MVP-01. Ela não comprova integração nem muda a precedência ou o estado técnico daquela execução.

## O que pode ser reaproveitado agora

- [Experimento da igreja](../../experiments/patrimonio-vivo-02/README.md): conversão de fotografia real, malha ASCII, glifos rastreáveis, exploração do acervo e evidências de reprodução.
- [Proposta de site](../../experiments/digitap-site-ascii/README.md): território como origem, memória como continuidade e cooperação como horizonte. Usa dados públicos, interpretações autorais e exemplo sintético rotulado.
- [Contrato nativo de memória](../../src/lib/memory/domain.ts): fontes/autoria/natureza/datas/licença, qualificação, limites, escolha de publicidade e contextos.
- [Leitura nativa versionada](../../src/lib/memory/read.server.ts): identidade, versão e conferência de integridade; nenhum banco histórico paralelo.
- [Importação existente](../../src/lib/memory/import.server.ts): sessão humana, titularidade, chave estável, privacidade e proteção de correções anteriores. Não deve virar ingestão automática por ter sido citado.

## Recorrência proposta, sem outro mecanismo de produto

1. Selecionar uma entrada ou versão já autorizada no domínio existente. Documentos, dados públicos, relatos, fotografias e contribuições de IA precisam conservar sua origem e natureza; não se tornam fatos pela renderização.
2. Fixar o snapshot de entrada, IDs/versões, direitos de uso, publicidade, fontes, conflitos e hash do conteúdo. Dados privados não entram por default em HTML estático ou no Git.
3. Aplicar o compositor somente ao recorte que melhora uma experiência concreta. Manter texto integral, alternativa acessível e rastreabilidade; se um glifo distorce a arquitetura ou a compreensão, deixar a informação no explorador.
4. Rever representação, consequências de cada ação, permissões e consumidor real. Importação, publicação e emissão de página continuam ações humanas distintas; o compositor não recebe credenciais permanentes.
5. Guardar resultado e aprendizagem na operação existente; só propor memória nova se houver novidade material, após curadoria. Hashes e teste não comprovam verdade, utilidade humana ou autorização.

## Critério de entrada no MVP

O Codex do MVP revisa os artefatos e decide o recorte compatível com sua candidata. A integração futura deve provar leitura autorizada de uma versão real, atualização/revogação coerentes, distinção entre fonte/fato/inferência/demonstração, jornada acessível desktop/mobile e retorno útil à pessoa. O caso sintético da proposta não substitui essas provas.

Não acrescentar tabelas, servidor de ingestão, endpoint, biblioteca gráfica, armazenamento ou camada concorrente para encaixar o conceito. Reusar primeiro os componentes e contratos existentes. Qualquer lacuna demonstrada vira uma alteração focal com RED/GREEN e revisão proporcional.

A PR é uma candidata de patrimônio técnico e linguagem visual. Não instala dependências, ativa DOG-E02, consome acervo privado, publica site ou homologa o MVP.
