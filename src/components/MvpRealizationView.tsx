import 'server-only';
import {ProductPage} from './ProductPage';
import styles from './MvpRealizationView.module.css';

type Snapshot = typeof import('../lib/mvp-01.snapshot.json');
const dimensions: Record<string, string> = {
  prepared: 'Preparação', executed: 'Execução', technical: 'Verificação técnica',
  main: 'Integração na main', human: 'Aceite humano', usage: 'Resultado em uso',
};
const statuses: Record<string, string> = {
  verificado: 'Verificado neste recorte', parcial: 'Parcial', pendente: 'Pendente',
  bloqueado: 'Bloqueado', 'nao-confirmado': 'Não confirmado',
};

/** Documentary projection only: no domain mutation, inferred states or live synchronization. */
export function MvpRealizationView({snapshot}: {snapshot: Snapshot}) {
  const validSource = (id: string) => snapshot.sources.find(s => s.id === id && /^[a-f0-9]{64}$/.test(s.sha256) && s.path && s.locator && s.version);
  const sourced = (ids: string[]) => ids.length > 0 && ids.every(id => Boolean(validSource(id)));
  const references = (ids: string[]) => <p className={styles.references}>Fontes: {ids.map((id, i) => <span key={id}>{i > 0 ? ' · ' : ''}{validSource(id) ? <a href={`#fonte-${id}`}>{validSource(id)!.label}</a> : 'não confirmado'}</span>)}</p>;
  const claim = (text: string, ids: string[]) => sourced(ids) ? <>{text}</> : <>Não confirmado — fonte ausente ou inválida.</>;
  const stateConfirmed = (state: Snapshot['fronts'][number]['states'][number]) => {
    if (!sourced(state.sources) || !statuses[state.status] || !dimensions[state.dimension]) return false;
    if (state.status !== 'verificado') return true;
    const required: Record<string, string> = {main: 'integracao', human: 'aceite-humano', usage: 'uso-observado'};
    return !required[state.dimension] || state.sources.some(id => validSource(id)?.kind === required[state.dimension]);
  };
  return <ProductPage eyebrow="Meu espaço / projeção documental" title="Realização do MVP-01"
    description={<><p>Como as frentes contribuem para o mesmo trabalho — com evidências, limites e condições para avançar.</p><p>Atualização manual · recorte de <time dateTime={snapshot.asOf}>{snapshot.asOf.slice(0, 10)}</time>. Esta projeção não substitui as fontes canônicas nem sincroniza estados.</p></>}
    actions={<a href="/meu-espaco">Voltar ao meu espaço</a>}>
    <div className={styles.view}>
      <nav className={styles.navigation} aria-label="Nesta realização"><a href="#objetivo">Objetivo e decisão</a><a href="#bloqueios">Bloqueios</a><a href="#proxima-acao">Próxima ação</a><a href="#frentes">Frentes</a><a href="#fontes">Fontes</a></nav>
      <section id="objetivo" className={styles.panel} aria-labelledby="objetivo-titulo"><h2 id="objetivo-titulo">Objetivo atual</h2><p className={styles.lead}>{claim(snapshot.objective.text, snapshot.objective.sources)}</p>{references(snapshot.objective.sources)}
        <h2>Decisão humana deste recorte</h2><p>{claim(snapshot.decision.text, snapshot.decision.sources)}</p>
        {sourced(snapshot.decision.sources) && <><p>{snapshot.decision.authorRole} · {snapshot.decision.date}</p><p>{snapshot.decision.scope}</p></>}
        {references(snapshot.decision.sources)}
      </section>
      <section id="bloqueios" aria-labelledby="bloqueios-titulo"><h2 id="bloqueios-titulo">O que impede avançar</h2><div className={styles.grid}>{snapshot.blockers.map(b => <article key={b.id} className={styles.panel}><h3>{claim(b.title, b.sources)}</h3><p>{claim(b.consequence, b.sources)}</p>{references(b.sources)}</article>)}</div></section>
      <section id="proxima-acao" className={styles.panel} aria-labelledby="proxima-titulo"><h2 id="proxima-titulo">Próxima ação possível</h2>{snapshot.nextActions.map(a => <article key={a.id}><h3>{claim(a.title, a.sources)}</h3>{sourced(a.sources) && <><p className={styles.status}>{a.permission}</p><p>{a.detail}</p></>}{references(a.sources)}</article>)}<p>Somente consulta: nenhuma ação é executada, autorizada ou gravada por esta tela.</p></section>
      <section id="frentes" aria-labelledby="frentes-titulo"><h2 id="frentes-titulo">Frentes que convergem</h2><p>Os estados são independentes. Um teste aprovado não significa integração, aceite humano ou resultado em uso.</p><div className={styles.grid}>{snapshot.fronts.map(front => <section key={front.id} id={`frente-${front.id}`} className={styles.panel} aria-labelledby={`titulo-${front.id}`}><h3 id={`titulo-${front.id}`}>{front.title}</h3><p>{claim(front.summary, front.sources)}</p><dl className={styles.states}>{front.states.map(state => <div key={state.dimension}><dt>{dimensions[state.dimension] ?? 'Dimensão não confirmada'}</dt><dd><span className={styles.status}>{stateConfirmed(state) ? statuses[state.status] : 'Não confirmado'}</span><p>{stateConfirmed(state) ? state.detail : 'Fonte adequada não confirmada para este estado.'}</p></dd></div>)}</dl><details><summary>Evidências desta frente</summary>{front.states.map(state => <div key={state.dimension}><p>{dimensions[state.dimension]}</p>{references(state.sources)}</div>)}</details></section>)}</div></section>
      <section className={styles.panel} aria-labelledby="dependencias-titulo"><h2 id="dependencias-titulo">Condições e dependências</h2><ul>{snapshot.dependencies.map(d => <li key={d.id}>{sourced(d.sources) ? <><a href={`#frente-${d.from}`}>{snapshot.fronts.find(f => f.id === d.from)?.title ?? 'Frente não confirmada'}</a> depende de <a href={`#frente-${d.to}`}>{snapshot.fronts.find(f => f.id === d.to)?.title ?? 'Frente não confirmada'}</a><p>{d.reason}</p></> : 'Relação não confirmada.'}{references(d.sources)}</li>)}</ul></section>
      <section id="fontes" className={styles.panel} aria-labelledby="fontes-titulo"><h2 id="fontes-titulo">Fontes e versões</h2><p>Referências documentais locais, recuperáveis no checkout. Hashes identificam o recorte consultado; não comprovam autoridade nem atualidade permanente. Reconsultar antes de uma nova execução.</p>{snapshot.sources.map(source => <div id={`fonte-${source.id}`} key={source.id} className={styles.source}><h3>{source.label}</h3><details><summary>Consultar identificação da fonte</summary><dl><dt>Arquivo no repositório</dt><dd><code>{source.path}</code></dd><dt>Trecho</dt><dd>{source.locator}</dd><dt>Versão ou observação</dt><dd>{source.version}</dd><dt>SHA-256</dt><dd><code>{source.sha256}</code></dd><dt>Natureza</dt><dd>{source.kind}</dd></dl></details></div>)}</section>
    </div>
  </ProductPage>;
}
