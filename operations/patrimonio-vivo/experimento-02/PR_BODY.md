## Problema e resultado

O experimento ASCII da Matriz São José do Avahy foi produzido em paralelo ao MVP-01 e precisava chegar à revisão do produto com fontes, código e limites recuperáveis. Esta candidata preserva o experimento offline, corrige seu launcher de QA e sanitiza a seleção pública. Acrescenta a proposta local **DigItap — uma internet com endereço**, com paisagem territorial ASCII, dados públicos contextualizados e cenário sintético identificado.

A proposta de uso recorrente reutiliza os contratos nativos de memória, com versões, fontes, qualificação, permissões e revisão humana. Não integra os protótipos às rotas/build do aplicativo nem cria banco, endpoint, importador ou dependência.

## Escopo de revisão

- `experiments/patrimonio-vivo-02/`: compositor, fontes/entradas públicas, TXT/SVG/HTML/PNG e evidência selecionada; sem logs privados ou caches volumosos.
- `experiments/digitap-site-ascii/`: paisagem interpretativa, gerador e proposta estática navegável; referências fotográficas só como inspiração, exceto o cameo ASCII da igreja já derivado da referência autorizada.
- `operations/patrimonio-vivo/experimento-02/`: ENG-01–12 proporcional, parecer independente, recibo e handoff para o MVP.
- Referências seletivas em contexto/SitRep/plano e contrato de consumo proposto.

## Verificação

18 testes de código/política e testes funcionais DOM do site/igreja aprovados no recorte revisado. O validador da igreja compara TXT/HTML/SVG, ASCII, fontes, bordas, conflitos e JSON/SQLite. O recibo final registra a reprodução Swift efetivamente executada e o gate ENG-09, com hashes do recorte.

O launcher original sem sandbox explícito foi rejeitado na revisão e corrigido por RED/GREEN. O teste não foi executado fisicamente depois para simular um PASS. Não há homologação de navegador real/leitor de tela, de marca, de utilidade humana, de integração ou do MVP.

## Revisão pedida ao Codex do MVP

Revisar a seleção e a compatibilidade dos contratos existentes; comparar a proposta com a referência visual aprovada, com foco nas consequências reais das ações. Qualquer adoção futura deve usar versões autorizadas e demonstrar consumidor real, privacidade/revogação, acessibilidade e resultado útil. A direção de alimentar o frontend por múltiplas formas não autoriza ingestão/publicação automática.

## Limites de publicação

Draft experimental; sem pedido de merge ou deploy. A foto da igreja foi autorizada pelo autor segundo declaração do fundador; autoria nominal/instrumento escrito não foram fornecidos. Imagens externas novas não foram copiadas. Dados de teste e visão de futuro não são métricas de adoção.

A candidata parte de `origin/main` local `787832d218410f1578898b11d4adc76ee95838fa`; a atualidade remota e o guard de eventos Git precisam ser revalidados antes do push. O checkout paralelo MVP e suas pendências não estão nesta ancestralidade.
