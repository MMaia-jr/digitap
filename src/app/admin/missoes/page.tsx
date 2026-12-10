import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getViewer } from '../../../components/Viewer.server';
import campaign from '../../../lib/game01/campaign.json';

export const dynamic = 'force-dynamic';

export default async function Game01MissionsPage() {
  const viewer = await getViewer();
  if (viewer.kind === 'visitor') redirect('/login');
  if (viewer.kind === 'unavailable') {
    return <section className="card"><h1>Acesso indisponível</h1><p>Não foi possível verificar sua sessão.</p></section>;
  }
  if (!viewer.editorial) {
    return <section className="card"><h1>Acesso restrito</h1><p>A campanha interna exige uma conta editorial autorizada.</p></section>;
  }
  return (
    <section className="workspace-page" aria-labelledby="game01-title">
      <p className="eyebrow">Meu espaço · Campanha interna</p>
      <h1 id="game01-title">GAME-01 · Missões Vivas</h1>
      <p>Construir o DigItap com o DigItap. Este é um registro de referência em <strong>somente leitura</strong>, sem sincronização com o motor de tarefas ou a operação atual.</p>
      <p>Não confundir missão concluída, evidência disponível e realização verificada.</p>
      <section className="workspace-panel" aria-label="Missões GAME-01">
        <h2>Missões da campanha</h2>
        <ul className="activity-list">
          {campaign.missions.map(mission => (
            <li key={mission.id}>
              <article>
                <h3>{mission.id} · {mission.title}</h3>
                <dl>
                  <dt>Estado da missão</dt><dd>{mission.stateLabel}</dd>
                  <dt>Evidência disponível</dt><dd>{mission.evidence}</dd>
                  <dt>Verificação da realização</dt><dd>{mission.verification}</dd>
                  <dt>Condição para avançar</dt><dd>{mission.nextCondition}</dd>
                </dl>
              </article>
            </li>
          ))}
        </ul>
      </section>
      <section className="workspace-panel" aria-label="Critérios de aceite GAME-01">
        <h2>Verificações T01–T09</h2>
        <p>Critérios planejados para o piloto: ainda não foram executados. Marcar uma tarefa não representa comprovação de resultado.</p>
        <ul>
          {campaign.checks.map(check => <li key={check.id}><strong>{check.id} · {check.title}</strong> — <span>{check.stateLabel}</span></li>)}
        </ul>
      </section>
      <p><Link href="/admin/atividades">Voltar à área editorial</Link></p>
    </section>
  );
}
