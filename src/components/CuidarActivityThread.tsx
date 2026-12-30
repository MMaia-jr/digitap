'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import type { PrivateActivity } from '../lib/activities/domain';
import styles from './CuidarActivityThread.module.css';

type Load = { kind: 'loading' | 'login' | 'unavailable' | 'ready'; activities: PrivateActivity[] };
type Entry = { id: string; order: string; kind: string; text: string; author: string; createdAt: string };
type Thread = { publication?: 'review' | 'publish' | 'published' | 'coordination' | 'unknown';
  activity: { id: string; title: string; state: string; version: number; projectId: string };
  entries: Entry[]; older: string | null; conversation: string; decision?: Entry | null };

function matchesActivity({ conversation, activity }: Thread) {
  if (!activity.projectId || !conversation.startsWith('/dashboard/projetos/')) return false;
  const url = new URL(conversation, 'http://localhost');
  const params = url.searchParams;
  return url.pathname === `/dashboard/projetos/${activity.projectId}/conversa`
    && params.getAll('atividade').length === 1 && params.get('atividade') === activity.id
    && params.getAll('grupo').length === 1 && Boolean(params.get('grupo')?.trim());
}

function when(value: string) {
  const date = new Date(value.replace(' ', 'T').replace(/([+-]\d{2})$/, '$1:00'));
  return Number.isNaN(date.getTime()) ? value : date.toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo' }) + ' BRT';
}
function recordHref(conversation: string, entryId: string) {
  const url = new URL(conversation, 'http://localhost');
  url.searchParams.set('registro', entryId);
  url.hash = 'registro-' + entryId;
  return url.pathname + url.search + url.hash;
}
function stateLabel(state: string) {
  const labels: Record<string, string> = { rascunho: 'Em preparação', enviada: 'Enviada para avaliação',
    em_revisao: 'Em revisão', aprovada: 'Aprovada', devolvida: 'Devolvida', rejeitada: 'Rejeitada', retirada: 'Retirada',
    publicada: 'Publicada', arquivada: 'Arquivada', cancelada: 'Cancelada' };
  return labels[state] ?? 'Estado a conferir';
}

export function CuidarActivityThread() {
  const [load, setLoad] = useState<Load>({ kind: 'loading', activities: [] });
  const [thread, setThread] = useState<Thread | null>(null);
  useEffect(() => {
    const controller = new AbortController();
    const options = { credentials: 'same-origin' as const, cache: 'no-store' as const, signal: controller.signal };
    async function read() {
      const source = await fetch('/api/cuidar-de-nos/fio', options);
      if (source.status === 401) return { kind: 'login', activities: [] } as Load;
      if (source.ok) {
        const body = await source.json() as Thread;
        if (!body.activity?.id || !Array.isArray(body.entries) || typeof body.conversation !== 'string' || !matchesActivity(body))
          return { kind: 'unavailable', activities: [] } as Load;
        setThread(body);
        return { kind: 'ready', activities: [] } as Load;
      }
      if (source.status !== 404) return { kind: 'unavailable', activities: [] } as Load;
      const response = await fetch('/api/atividades?retomada=1', options);
        if (response.status === 401) return { kind: 'login', activities: [] } as Load;
        if (!response.ok) return { kind: 'unavailable', activities: [] } as Load;
        const body = await response.json() as { atividades?: PrivateActivity[] };
        return Array.isArray(body.atividades)
          ? { kind: 'ready', activities: body.atividades } as Load
          : { kind: 'unavailable', activities: [] } as Load;
    }
    read().then(result => setLoad(result))
      .catch(error => { if (error?.name !== 'AbortError') setLoad({ kind: 'unavailable', activities: [] }); });
    return () => controller.abort();
  }, []);
  const titles = load.activities.map(item => (item.titulo ?? '').trim().normalize('NFC').toLocaleLowerCase('pt-BR'));
  const repeated = new Set(titles).size < titles.length;
  const step = thread?.publication;
  const last = thread?.entries.at(-1);

  return <section className={`card ${styles.thread}`} aria-labelledby="fio-atividade">
    <p className="eyebrow">Sua atividade</p>
    <h2 id="fio-atividade">{load.kind === 'ready' && thread ? thread.activity.title : 'Retomar Cuidar de Nós'}</h2>
    {load.kind === 'loading' && <p role="status">Consultando as atividades autorizadas neste ambiente…</p>}
    {load.kind === 'login' && <p role="status">Entre com sua conta para ver esta atividade privada. <Link href="/login?continuar=%2Fcuidar-de-nos">Entrar e voltar aqui</Link> · <Link href="/recuperar-acesso">Recuperar acesso</Link>.</p>}
    {load.kind === 'unavailable' && <p role="alert">Não conseguimos consultar a atividade agora. <button type="button" onClick={() => window.location.reload()}>Tentar novamente</button></p>}
    {load.kind === 'ready' && thread && <>
      <p className="pill">{stateLabel(thread.activity.state)}</p>
      <div className={styles.summary}>
        <h3>Onde paramos</h3>
        {last ? <p>Último registro de <strong>{last.author}</strong>, {when(last.createdAt)}: “{last.text.length > 90 ? last.text.slice(0, 90) + '…' : last.text}”</p>
          : <p>Nenhum registro vinculado foi recuperado.</p>}
      </div>
      <div className={styles.decision}>
        <h3>Preciso fazer algo agora?</h3>
        <p>Para retomar, você não precisa enviar nem autorizar nada.</p>
        {step === 'published' && thread.activity.state === 'publicada' ? <p>Esta versão já foi publicada. Não há aprovação de publicação pendente.</p>
          : step === 'coordination' ? <p>A aprovação da coordenação está pendente. Não sabemos se cabe a você.</p>
          : step === 'review' || step === 'publish' ? <>
            <p>{step === 'review' ? 'Você pode revisar esta versão.' : 'Você pode avaliar se quer publicar esta versão.'}</p>
            <Link className="button" href={'/dashboard/atividade/' + thread.activity.id}>Ver atividade</Link>
          </> : <p>Não conseguimos confirmar se a publicação depende de você.</p>}
        {thread.decision && <p>Última decisão registrada por sua conta nesta atividade, em {when(thread.decision.createdAt)}: “{thread.decision.text.length > 280 ? thread.decision.text.slice(0, 280) + '…' : thread.decision.text}”. Isto não confirma se há uma nova decisão pendente.</p>}
        <Link href={thread.conversation}>Conferir a conversa (opcional)</Link>
      </div>
      <div className={styles.records}>
        <h3>Registros recentes</h3>
        <p className="small">A data do seu último acesso não está disponível. Estes registros podem ser anteriores à sua ausência.</p>
        {thread.entries.length ? <ol>{thread.entries.slice(-3).reverse().map(entry => <li key={entry.id} className={styles.record}>
          <strong>{entry.author}</strong> <time className="small">{when(entry.createdAt)}</time>
          <p>{entry.text.length > 280 ? entry.text.slice(0, 280) + '…' : entry.text}</p>
        </li>)}</ol> : <p>Nenhuma contribuição vinculada foi recuperada.</p>}
        {thread.older && <p className="small">Há registros anteriores na conversa.</p>}
      </div>
      <details className={styles.sources}>
        <summary>Ver fontes e detalhes</summary>
        <p>Atividade {thread.activity.id}; projeto {thread.activity.projectId}; estado registrado {thread.activity.state}; versão {thread.activity.version}.</p>
        <ul>{thread.entries.slice(-3).reverse().map(entry => <li key={entry.id}>
          Contribuição {entry.id}, ordem {entry.order}, tipo {entry.kind}.{' '}
          <Link href={recordHref(thread.conversation, entry.id)}>Ler registro completo de {entry.author}</Link>
        </li>)}</ul>
        {thread.decision && <p>Decisão {thread.decision.id}, ordem {thread.decision.order}.{' '}
          <Link href={recordHref(thread.conversation, thread.decision.id)}>Ler decisão integral</Link></p>}
      </details>
    </>}
    {load.kind === 'ready' && !thread && <>
      <p><strong>Onde paramos?</strong> Não conseguimos confirmar qual atividade está ligada a Cuidar de Nós. O histórico abaixo pode estar desatualizado.</p>
      <p><strong>O que mudou?</strong> Sem confirmar a atividade e a data do seu último acesso, não sabemos o que mudou desde a sua visita.</p>
      <p><strong>Preciso decidir algo?</strong> Não conseguimos confirmar se há uma decisão sua pendente nesta atividade. A avaliação na seção Decisão é separada.</p>
      {load.activities.length > 0 && <p>{repeated && 'Há atividades com o mesmo nome. '}Consultar a lista não escolhe uma atividade e não aprova nada.</p>}
      {load.activities.length > 0 ? <details>
        <summary>Consultar atividades ({load.activities.length})</summary>
        <p>Estas atividades vêm do serviço autenticado; a lista não afirma que alguma seja Cuidar de Nós.</p>
        <ul>{load.activities.map(activity => <li key={activity.id}>
          <Link href={'/dashboard/atividade/' + activity.id}>{activity.titulo}</Link> · {activity.estado_editorial}
          {activity.criada_em && <> · criada em <time dateTime={activity.criada_em}>{new Date(activity.criada_em).toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo' })} BRT</time></>}
          <br /><span className="small">Fonte: atividade {activity.id}, versão {activity.versao_submetida}.</span>
        </li>)}</ul>
      </details> : <p>Nenhuma atividade foi retornada para esta conta neste ambiente.</p>}
    </>}
  </section>;
}
