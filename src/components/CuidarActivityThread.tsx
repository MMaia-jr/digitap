'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import type { PrivateActivity } from '../lib/activities/domain';

type Load = { kind: 'loading' | 'login' | 'unavailable' | 'ready'; activities: PrivateActivity[] };
type Entry = { id: string; order: string; kind: string; text: string; author: string; createdAt: string };
type Thread = { activity: { id: string; title: string; state: string; version: number; projectId: string };
  entries: Entry[]; older: string | null; conversation: string };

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
        if (!body.activity?.id || !Array.isArray(body.entries) || typeof body.conversation !== 'string')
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
  const last = thread?.entries.at(-1);

  return <section className="card" aria-labelledby="fio-atividade">
    <p className="eyebrow">Retomada da atividade · consulta autenticada</p>
    <h2 id="fio-atividade">Onde está o fio de Cuidar de Nós?</h2>
    {load.kind === 'loading' && <p role="status">Consultando as atividades autorizadas neste ambiente…</p>}
    {load.kind === 'login' && <p role="status">Entre com sua conta deste ambiente para consultar atividades privadas. A sessão da Beta não vale no LocalRuntime. <Link href="/login?continuar=%2Fcuidar-de-nos">Entrar e voltar aqui</Link> · <Link href="/recuperar-acesso">Recuperar acesso</Link>.</p>}
    {load.kind === 'unavailable' && <p role="alert">A consulta autenticada não pôde ser confirmada. Não há estado recente a apresentar como fato.</p>}
    {load.kind === 'ready' && thread && <>
      <p><strong>Onde paramos?</strong> Atividade “{thread.activity.title}”, estado {thread.activity.state}, versão {thread.activity.version}. {last ? <>Último registro persistido: {last.author}, {when(last.createdAt)} (contribuição {last.id}).</> : 'Nenhum registro vinculado foi recuperado.'} Fonte: atividade {thread.activity.id}, projeto {thread.activity.projectId}.</p>
      <p><strong>O que aconteceu enquanto eu estava ausente?</strong> Sem registro confiável do seu último acesso, não é possível delimitar esse intervalo. Estes são os últimos registros persistidos na conversa vinculada:</p>
      {thread.entries.length ? <ol>{thread.entries.slice(-3).reverse().map(entry => <li key={entry.id}>
        <strong>{entry.author}</strong> · {when(entry.createdAt)} · {entry.kind}<br />
        {entry.text.length > 280 ? entry.text.slice(0, 280) + '…' : entry.text}<br />
        <span className="small">Fonte: contribuição {entry.id}, ordem {entry.order}.{' '}
          <Link href={recordHref(thread.conversation, entry.id)}>Ler registro completo</Link>
        </span>
      </li>)}</ol> : <p>Nenhuma contribuição vinculada foi recuperada.</p>}
      {thread.older && <p>Há registros anteriores. Esta vista não é o histórico completo.</p>}
      <p><strong>O que depende da minha decisão?</strong> A decisão privada abaixo é independente deste fio até existir vínculo estruturado. A conversa pode conter pedidos de decisão; eles não são aceites automáticos.</p>
      <p><Link href={thread.conversation}>Abrir a conversa e conferir o histórico</Link></p>
    </>}
    {load.kind === 'ready' && !thread && <>
      <p><strong>Onde paramos ontem?</strong> Ainda não existe nesta página uma associação por identificador entre Cuidar de Nós e uma atividade autorizada. O texto histórico abaixo não é o último estado da atividade.</p>
      <p><strong>O que aconteceu enquanto eu estava ausente?</strong> Sem atividade vinculada e referência temporal confirmada, não é possível atribuir eventos a este fio.</p>
      <p><strong>O que depende da minha decisão?</strong> A avaliação privada da entrega local aparece na seção Decisão. Ela não está vinculada a uma atividade por dado estruturado.</p>
      {load.activities.length > 0 ? <details>
        <summary>Atividades acessíveis à sua conta ({load.activities.length})</summary>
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
