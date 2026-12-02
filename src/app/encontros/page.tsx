import styles from '../../components/PublicDiscovery.module.css';
import {publicPortraits} from '../../lib/portfolio-media/portraits.server';
import Link from 'next/link';
import { EncountersWorkspace } from '../../components/E4Workspaces';
import { e4Service, E4Error } from '../../lib/capabilities/service.server';

export const dynamic = 'force-dynamic';

async function participation(params?:Record<string,string|string[]|undefined>) {
  try {
    const subjects = await e4Service.subjects();
    const requested=subjects.find(subject=>subject.id===params?.presenca);
    const selected=requested??subjects[0];
    const [interests,capabilities]=await Promise.all([
      selected?e4Service.myInterests(selected.id):[],
      requested&&typeof params?.capacidade==='string'?e4Service.listCapabilities(requested.id):[],
    ]);
    const capacity=capabilities.find(item=>item.id===params?.capacidade&&item.origin&&item.visibility==='publica'&&item.status==='ativa');
    return { subjects, interests, unavailable: false, selected:selected?.id, capability:capacity?.id };
  } catch (error) {
    const unavailable = !(error instanceof E4Error && [401, 403].includes(error.status));
    return { subjects: [], interests: [], unavailable };
  }
}

export default async function EncountersPage({searchParams}: {searchParams?:Promise<Record<string,string|string[]|undefined>>}) {
  const params=await searchParams;
  const [publicMatches, publicNeeds, viewer] = await Promise.all([
    e4Service.discover().then(matches => ({ matches, unavailable: false })).catch(() => ({ matches: [], unavailable: true })),
    e4Service.discoverActivityNeeds().then(needs => ({ needs, unavailable: false })).catch(() => ({ needs: [], unavailable: true })),
    participation(params),
  ]);

  const portraits=await publicPortraits([...publicMatches.matches.flatMap(item=>[item.subjectId,item.needOwnerSubjectId].filter((id):id is string=>Boolean(id))),...publicNeeds.needs.map(item=>item.publicador_id)]).catch(():Awaited<ReturnType<typeof publicPortraits>>=>({}));
  return <>
    <nav className={styles.back} aria-label="Caminho da página"><Link href="/">DigItap</Link><span aria-hidden="true">/</span><span>Encontros</span></nav>
    {viewer.unavailable && <p role="status">As ações de participação estão indisponíveis no momento. Você pode explorar os resultados públicos.</p>}
    <EncountersWorkspace key={(viewer.selected??'')+':'+(viewer.capability??'')} subjects={viewer.subjects} interests={viewer.interests}
      portraits={portraits} matches={publicMatches.matches} matchesUnavailable={publicMatches.unavailable}
      activityNeeds={publicNeeds.needs} activityNeedsUnavailable={publicNeeds.unavailable} initialSubject={viewer.selected} sourceCapability={viewer.capability}/>
  </>;
}
