import Link from 'next/link';
import { CARD_VIVO } from '../../lib/card-vivo-content';

export const metadata = {
  title: 'Cartão Vivo de Chegada — DigItap',
  description:
    'Um cartão de chegada simples para a comunidade DigItap: o que é, quem somos, o que sonhamos, o que já foi realizado, como participar e onde aprofundar.',
};

function Paragraphs({ items }: { items: string[] }) {
  return <>{items.map((paragraph, index) => <p key={index}>{paragraph}</p>)}</>;
}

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

      <section className="card" aria-labelledby="cartao-chegada">
        <p className="eyebrow">
          Cartão Vivo de Chegada · {CARD_VIVO.version} · {CARD_VIVO.updatedAt}
        </p>
        <h1 id="cartao-chegada">Você chegou à Praça.</h1>
        <p>
          O que você gostaria de realizar? Comece por um caminho. Você pode apenas conhecer;
          nada é registrado sem você.
        </p>
        <div className="actions">
          <Link className="button" href="/encontros">
            Pedir ajuda
          </Link>
          <Link className="button button-outline" href="/biblioteca-acoes">
            Encontrar um caminho
          </Link>
        </div>
        <p>
          <Link href="/atividades">Ver atividades</Link> ·{' '}
          <Link href="/cuidar-de-nos">Consultar o fio de Cuidar de Nós</Link> ·{' '}
          <Link href="/meu-espaco/ideia">Organizar uma ideia</Link>
        </p>
        <p className="small">
          <strong>Registro local anterior:</strong> “Cuidar de Nós — melhorias na chegada
          de novas pessoas ao DigItap.” Não é atividade pública registrada nem comprova
          trabalho recente; a página distingue o registro histórico da consulta autenticada.
        </p>
      </section>

      <details className="card" id="conhecer">
        <summary>Conhecer a comunidade</summary>
        <p>
          Você pode acompanhar publicações e conhecimentos sem assumir compromisso. Nada retoma
          sozinho; participar, recusar ou encerrar é uma escolha de quem chega.
        </p>
        <details>
          <summary>Quem somos</summary>
          <Paragraphs items={s.who.paragraphs} />
        </details>
        <details>
          <summary>O que sonhamos</summary>
          <Paragraphs items={s.dream.paragraphs} />
        </details>
        <details>
          <summary>Onde estamos</summary>
          <Paragraphs items={s.where.paragraphs} />
          {s.where.realized.length > 0 && (
            <>
              <h3>O que foi realizado</h3>
              <ul>
                {s.where.realized.map((item, index) => <li key={index}>{item}</li>)}
              </ul>
            </>
          )}
          {s.where.limits.length > 0 && (
            <>
              <h3>Limites e impedimentos</h3>
              <ul>
                {s.where.limits.map((item, index) => <li key={index}>{item}</li>)}
              </ul>
            </>
          )}
        </details>
        <details>
          <summary>O que aprendemos</summary>
          <Paragraphs items={s.learned.paragraphs} />
        </details>
        <details>
          <summary>Como contribuir</summary>
          <Paragraphs items={s.contribute.paragraphs} />
        </details>
        <details>
          <summary>Qual é o próximo passo</summary>
          <Paragraphs items={s.next.paragraphs} />
        </details>
      </details>

      <details className="card" id="aprofundar">
        <summary>Aprofundar: versões, proveniência, evidências e limites</summary>
        <details>
          <summary>Sobre esta versão</summary>
          <p>{CARD_VIVO.presentation}</p>
        </details>
        <details>
          <summary>Documento completo (A–G)</summary>
          <p>{CARD_VIVO.document}</p>
        </details>
        <details>
          <summary>Medições desta realização</summary>
          <p>
            Tempo até o artefato: {m.timeToArtifact}. Tempo humano: {m.humanTime}. Relógio do
            sistema: {m.wallClock}. Prompt inicial: {m.promptInitial}. Mensagens intermediárias
            de Marcos: {m.intermediaryMessages}. Decisões humanas legítimas: {m.humanDecisions}.
            Inferências pagas: {m.inferencesPaid}. Custo adicional: {m.additionalCost}. Trabalho
            reaproveitado: {m.reusedWork}. Dependência do GitHub no percurso operacional:{' '}
            {m.githubOperationalDependency}. Dependência de Astra: {m.astraDependency}.
            Recuperação: {m.recovery}. Autonomia: {m.autonomy}.
          </p>
          <p>
            Tempo até o artefato, tempo humano e medições ausentes ficam em{' '}
            <code>review-artifacts/dd01-vivo/evidence.json</code>; ausência de telemetria não é
            custo zero medido.
          </p>
        </details>
        <details>
          <summary>Proveniência e autoria</summary>
          <Paragraphs items={s.provenance.paragraphs} />
        </details>
        <details>
          <summary>Limites e o que não foi demonstrado</summary>
          <h3>Limites e impedimentos</h3>
          <ul>
            {s.where.limits.map((item, index) => <li key={index}>{item}</li>)}
          </ul>
        </details>
      </details>

      <section className="card" aria-labelledby="cartao-limites">
        <h2 id="cartao-limites">Como participar, recusar ou encerrar</h2>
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
