import Link from 'next/link';
import { REALIZACAO } from '../../lib/cuidar-de-nos-content';

export const metadata = {
  title: 'Cuidar de Nós — DigItap',
  description:
    'Realização local de desenvolvimento: melhorar a chegada e a experiência das pessoas no DigItap, com leitura humana e leitura para inteligências.',
};

function Paragraphs({ items }: { items: string[] }) {
  return <>{items.map((item, index) => <p key={index}>{item}</p>)}</>;
}

export default function CuidarDeNosPage() {
  return (
    <div className="workspace-page">
      <nav className="breadcrumbs" aria-label="Caminho da página">
        <Link href="/">DigItap</Link>
        <span aria-hidden="true">/</span>
        <span>Cuidar de Nós</span>
      </nav>

      <section className="card" aria-labelledby="cuidar-titulo">
        <p className="eyebrow">Realização local de desenvolvimento · primeiro caso</p>
        <h1 id="cuidar-titulo">{REALIZACAO.titulo}</h1>
        <p>{RESULTADO_TEXTO()}</p>
        <p>
          {REALIZACAO.escopo}
        </p>
        <p>
          <span className="pill">{REALIZACAO.estado.humano}</span>{' '}
          <span className="pill">{REALIZACAO.decisao.humana}</span>
        </p>
        <div className="actions">
          <Link className="button" href="#entrega">
            Conferir a entrega
          </Link>
          <Link className="button button-outline" href="/cartao-vivo">
            Voltar ao cartão
          </Link>
        </div>
        <p>
          <Link href="/">Voltar à Praça</Link> ·{' '}
          <Link href="/meu-espaco/ideia">Fluxo existente de decisões</Link>
        </p>
        <p className="small">
          Esta é uma realização local de desenvolvimento, não uma atividade pública registrada.
          Não há pagamento, comércio, logística, confirmação de resultado ou decisão registrada.
        </p>
      </section>

      <section className="card" aria-labelledby="o-que-acontece">
        <h2 id="o-que-acontece">O que está acontecendo</h2>
        <p>
          <strong>Necessidade:</strong> {REALIZACAO.necessidade}
        </p>
        <p>
          <strong>O que mudou:</strong> a Praça ganhou uma seção “Chegada” com a pergunta e
          caminhos; o Cartão Vivo ganhou uma primeira tela de acolhimento, níveis progressivos
          e a associação de acessibilidade corrigida; o servidor local passou a servir a Praça
          sem erro. Esta página resume a realização.
        </p>
        <p>
          <strong>Custo:</strong> R$0 adicional contratado/observado; tokens, faturamento e
          medições ausentes não foram medidos. Ausência de telemetria não é custo zero medido.
        </p>
        <p>
          <strong>Próximo passo:</strong> Marcos confere a entrega. Se concordar, a decisão
          deve ser registrada pelo fluxo existente de decisões; se não, pedir revisão ou
          recusar/encerrar. A observação humana de 5/15/30/180 s é pendente.
        </p>
      </section>

      <section className="card" aria-labelledby="decisao">
        <h2 id="decisao">Decisão</h2>
        <p>
          <span className="pill">{REALIZACAO.decisao.humana}</span>
        </p>
        <p>
          <strong>Precisa decidir:</strong> {REALIZACAO.decisao.necessidade}
        </p>
        <p>{REALIZACAO.decisao.mecanismo}</p>
        <p>
          <Link href="/meu-espaco/ideia">
            Abrir o fluxo existente de decisões (exige login/banco)
          </Link>
        </p>
        <p className="small">
          Este cartão não registra a decisão e não cria segundo mecanismo. Se o fluxo existente
          estiver disponível, a decisão da ideia persistiria e reapareceria após recarregar;
          aqui não há registro para este cartão.
        </p>
      </section>

      <details className="card" id="mudancas">
        <summary>O que mudou na Praça</summary>
        <Paragraphs items={REALIZACAO.mudancas} />
      </details>

      <details className="card" id="contribuicoes">
        <summary>Quem contribuiu</summary>
        <ul>
          {REALIZACAO.contribuicoes.map((item, index) => (
            <li key={index}>
              <strong>{item.quem}</strong> — {item.papel} {item.status === 'pendente' ? '(pendente)' : ''}
              <br />
              <span className="small">Fonte: {item.fonte}</span>
            </li>
          ))}
        </ul>
        <p className="small">
          Não foram simuladas contribuições novas. A contrarrevisão do GPT/Sol é solicitada e
          permanece pendente.
        </p>
      </details>

      <details className="card" id="entrega">
        <summary>A entrega disponível para conferir</summary>
        <Paragraphs items={REALIZACAO.entrega} />
        <p>
          <a href="https://github.com/MMaia-jr/digitap/pull/50#issuecomment-8176756253">
            Abrir o registro sanitizado na PR #50
          </a>
        </p>
        <p className="small">
          Recuperação: este cartão não registra decisão; o fluxo existente de ideias é o único.
          Não há segundo Journal ou armazenamento paralelo.
        </p>
      </details>

      <details className="card" id="avaliacao">
        <summary>Como confirmo que o resultado me ajudou?</summary>
        <Paragraphs items={REALIZACAO.avaliacao} />
        <p className="small">
          A observação humana e a avaliação da Muse/Marcos são pendentes. Não há resultado de
          utilidade a declarar.
        </p>
      </details>

      <details className="card" id="alteracoes">
        <summary>Como altero, recuso, contesto ou encerro?</summary>
        <p>
          Você pode recusar, contestar, pedir revisão ou encerrar. O fluxo existente de decisões
          de ideias é o mecanismo legítimo; este cartão não registra a ação e não cria botão
          decorativo. Se o fluxo não estiver disponível, não há decisão a registrar.
        </p>
        <p className="small">
          <Link href="/meu-espaco/ideia">Abrir o fluxo existente de decisões</Link>
        </p>
      </details>

      <details className="card" id="aprofundar">
        <summary>Leitura para inteligências</summary>
        <p>
          Mesmo estado autorizado, sem segunda verdade. O identificador persistente é{' '}
          <code>{REALIZACAO.id}</code>; o estado é <code>{REALIZACAO.estado.tecnico}</code>.
          A decisão é <code>null</code>; o mecanismo é o fluxo existente de ideias, indisponível
          nesta sessão.
        </p>
        <pre>{JSON.stringify(REALIZACAO.machine, null, 2)}</pre>
        <p className="small">
          Leitura técnica sob demanda; a leitura humana acima não expõe dados restritos.
        </p>
      </details>

      <details className="card" id="tecnicos">
        <summary>Detalhes técnicos</summary>
        <Paragraphs items={REALIZACAO.tecnicas} />
      </details>

      <details className="card" id="limites">
        <summary>Limites, proveniência e referência visual</summary>
        <Paragraphs items={REALIZACAO.limites} />
        <p className="small">
          Referência visual Muse: <code>review-artifacts/dd01-vivo/cartao-vivo-muse.png</code>,
          SHA-256 <code>6726c22d1ed51ec34cc122a03f782aed4d07738f75b9411c5fdf1a5d2faa57ae</code>.
          A imagem é uma demonstração de feira; não autoriza comércio, pagamentos ou logística.
        </p>
        <p className="small">
          Autoria declarada: Marcos (avaliação), Muse/TxAI (exame/proposta/visual), Hermes
          (execução/correções) e GPT/Sol (contrarrevisão solicitada, pendente). Não há assinatura
          individual nem contribuição simulada.
        </p>
      </details>
    </div>
  );
}

function RESULTADO_TEXTO() {
  return (
    <p>
      {REALIZACAO.resultado}. O cartão acompanha a necessidade, as contribuições, o que mudou,
      o que falta decidir e a entrega disponível para Marcos conferir.
    </p>
  );
}