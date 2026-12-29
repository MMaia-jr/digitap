import Link from 'next/link';
import { REALIZACAO } from '../../lib/cuidar-de-nos-content';
import { CuidarDecision } from '../../components/CuidarDecision';
import { CuidarActivityThread } from '../../components/CuidarActivityThread';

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

      <h1>Cuidar de Nós</h1>
      <CuidarActivityThread />

      <section className="card" aria-labelledby="cuidar-titulo">
        <p className="eyebrow">Registro histórico local de desenvolvimento · primeiro caso</p>
        <h2 id="cuidar-titulo">{REALIZACAO.titulo}</h2>
        {RESULTADO_TEXTO()}
        <p>
          {REALIZACAO.escopo}
        </p>
        <p>
          <span className="pill">Estado do registro anterior: {REALIZACAO.estado.humano}</span>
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
          <Link href="/">Voltar à Praça</Link> · <Link href="#decisao">Avaliação local anterior</Link>
        </p>
        <p className="small">
          Esta é uma realização local de desenvolvimento, não uma atividade pública registrada.
          Não há pagamento, comércio ou logística. Sua decisão privada aparece abaixo após consulta autenticada.
        </p>
      </section>

      <section className="card" aria-labelledby="o-que-acontece">
        <h2 id="o-que-acontece">O que o registro anterior descreve</h2>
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
          <strong>Pendência desse registro:</strong> conferir a entrega local e, se desejar,
          registrar uma decisão privada. Isto não comprova a situação atual de uma atividade.
        </p>
      </section>

      <details className="card" id="decisao">
        <summary>Avaliação privada da entrega local anterior</summary>
        <p>Esta avaliação é separada da atividade acima. Não confirma nem substitui uma decisão
          pendente na conversa. A consulta usa sua conta e o histórico privado existente.</p>
        <CuidarDecision />
      </details>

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
          Sua decisão usa o histórico privado de ideias já existente. Não há segundo Journal ou armazenamento paralelo.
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
          Você pode alterar sua decisão privada na seção Decisão. O histórico preserva cada revisão.
          A contestação geral permanece no canal próprio.
        </p>
        <p className="small">
          <Link href="#decisao">Voltar à decisão</Link>
        </p>
      </details>

      <details className="card" id="aprofundar">
        <summary>Leitura para inteligências</summary>
        <p>
          Este bloco descreve a entrega anterior ao registro de decisões nesta página. O
          identificador da realização é <code>{REALIZACAO.id}</code>; a decisão vigente é privada
          e só aparece na seção Decisão para a conta autenticada.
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
