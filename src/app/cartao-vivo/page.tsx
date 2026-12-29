import Link from 'next/link';
import { CARD_VIVO } from '../../lib/card-vivo-content';

export const metadata = {
  title: 'Cartão Vivo de Chegada — DigItap',
  description:
    'Primeira versão local do Cartão Vivo de Chegada da comunidade DigItap: quem somos, sonho, estado, aprendizado, contribuição, próxima realização e proveniência.',
};

export default function CardVivoPage() {
  const s = CARD_VIVO.sections;
  const m = CARD_VIVO.metrics;

  return (
    <div className="workspace-page">
      <nav className="breadcrumbs" aria-label="Caminho da página">
        <Link href="/">DigItap</Link>
        <span aria-hidden="true">/</span>
        <span>Cartão Vivo de Chegada</span>
      </nav>

      <section className="card" aria-labelledby="cartao-titulo">
        <p className="eyebrow">
          {CARD_VIVO.version} · {CARD_VIVO.updatedAt} · primeira versão local
        </p>
        <h1 id="cartao-titulo">{CARD_VIVO.title}</h1>
        <p>{CARD_VIVO.presentation}</p>
        <div className="actions">
          <Link className="button" href="/atividades">
            Ver atividades
          </Link>
          <Link className="button button-outline" href="/">
            Voltar ao início
          </Link>
        </div>
      </section>

      <section className="card" aria-labelledby="cartao-quem">
        <p className="eyebrow">Cartão Vivo</p>
        <h2 id="cartao-quem">{s.who.heading}</h2>
        {s.who.paragraphs.map((paragraph, index) => (
          <p key={index}>{paragraph}</p>
        ))}
      </section>

      <section className="card" aria-labelledby="cartao-sonho">
        <h2 id="cartao-sonho">{s.dream.heading}</h2>
        {s.dream.paragraphs.map((paragraph, index) => (
          <p key={index}>{paragraph}</p>
        ))}
      </section>

      <section className="card" aria-labelledby="cartao-onde">
        <h2 id="cartao-onde">{s.where.heading}</h2>
        {s.where.paragraphs.map((paragraph, index) => (
          <p key={index}>{paragraph}</p>
        ))}
        {s.where.realized.length > 0 && (
          <>
            <h3>O que foi realizado</h3>
            <ul>
              {s.where.realized.map((item, index) => (
                <li key={index}>{item}</li>
              ))}
            </ul>
          </>
        )}
        {s.where.limits.length > 0 && (
          <>
            <h3>Limites e impedimentos</h3>
            <ul>
              {s.where.limits.map((item, index) => (
                <li key={index}>{item}</li>
              ))}
            </ul>
          </>
        )}
      </section>

      <section className="card" aria-labelledby="cartao-aprendizado">
        <h2 id="cartao-aprendizado">{s.learned.heading}</h2>
        {s.learned.paragraphs.map((paragraph, index) => (
          <p key={index}>{paragraph}</p>
        ))}
      </section>

      <section className="card" aria-labelledby="cartao-contribuir">
        <h2 id="cartao-contribuir">{s.contribute.heading}</h2>
        {s.contribute.paragraphs.map((paragraph, index) => (
          <p key={index}>{paragraph}</p>
        ))}
      </section>

      <section className="card" aria-labelledby="cartao-proxima">
        <h2 id="cartao-proxima">{s.next.heading}</h2>
        {s.next.paragraphs.map((paragraph, index) => (
          <p key={index}>{paragraph}</p>
        ))}
      </section>

      <section className="card" aria-labelledby="cartao-metricas">
        <h2 id="cartao-metricas">Medições desta realização</h2>
        <p>
          Tempo até o artefato: {m.timeToArtifact}. Tempo humano: {m.humanTime}. Relógio do
          sistema: {m.wallClock}. Prompt inicial: {m.promptInitial}. Mensagens
          intermediárias de Marcos: {m.intermediaryMessages}. Decisões humanas legítimas:{' '}
          {m.humanDecisions}. Inferências pagas: {m.inferencesPaid}. Custo adicional:{' '}
          {m.additionalCost}. Trabalho reaproveitado: {m.reusedWork}. Dependência do GitHub no
          percurso operacional: {m.githubOperationalDependency}. Dependência de Astra:{' '}
          {m.astraDependency}. Recuperação: {m.recovery}. Autonomia: {m.autonomy}.
        </p>
        <p>
          Tempo até o artefato, tempo humano e medições ausentes ficam em{' '}
          <code>review-artifacts/dd01-vivo/evidence.json</code>; ausência de telemetria não é
          custo zero medido.
        </p>
      </section>

      <section className="card" aria-labelledby="cartao-proveniencia">
        <h2 id="cartao-proveniencia">{s.provenance.heading}</h2>
        {s.provenance.paragraphs.map((paragraph, index) => (
          <p key={index}>{paragraph}</p>
        ))}
      </section>

      <section className="card" aria-labelledby="cartao-limites">
        <h2>Como participar, recusar ou encerrar</h2>
        <p>
          Participação é voluntária e por escopo. Você pode recusar, contestar, pedir revisão ou
          encerrar. Nada retoma sozinho; “deixar para depois” é uma escolha legítima. Não
          informe credenciais ou dados pessoais desnecessários. O conteúdo deste cartão é
          local, estático/determinístico e não substitui autorização, curadoria ou homologação.
        </p>
      </section>
    </div>
  );
}
