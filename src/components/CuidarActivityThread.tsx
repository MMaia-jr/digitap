'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import type { PrivateActivity } from '../lib/activities/domain';

type Load = { kind: 'loading' | 'login' | 'unavailable' | 'ready'; activities: PrivateActivity[] };

export function CuidarActivityThread() {
  const [load, setLoad] = useState<Load>({ kind: 'loading', activities: [] });
  useEffect(() => {
    const controller = new AbortController();
    fetch('/api/atividades?retomada=1', { credentials: 'same-origin', cache: 'no-store', signal: controller.signal })
      .then(async response => {
        if (response.status === 401) return { kind: 'login', activities: [] } as Load;
        if (!response.ok) return { kind: 'unavailable', activities: [] } as Load;
        const body = await response.json() as { atividades?: PrivateActivity[] };
        return Array.isArray(body.atividades)
          ? { kind: 'ready', activities: body.atividades } as Load
          : { kind: 'unavailable', activities: [] } as Load;
      })
      .then(result => setLoad(result))
      .catch(error => { if (error?.name !== 'AbortError') setLoad({ kind: 'unavailable', activities: [] }); });
    return () => controller.abort();
  }, []);

  return <section className="card" aria-labelledby="fio-atividade">
    <p className="eyebrow">Retomada da atividade · consulta autenticada</p>
    <h2 id="fio-atividade">Onde está o fio de Cuidar de Nós?</h2>
    {load.kind === 'loading' && <p role="status">Consultando as atividades autorizadas neste ambiente…</p>}
    {load.kind === 'login' && <p role="status">Entre com sua conta deste ambiente para consultar atividades privadas. A sessão da Beta não vale no LocalRuntime. <Link href="/login?continuar=%2Fcuidar-de-nos">Entrar e voltar aqui</Link> · <Link href="/recuperar-acesso">Recuperar acesso</Link>.</p>}
    {load.kind === 'unavailable' && <p role="alert">A consulta autenticada não pôde ser confirmada. Não há estado recente a apresentar como fato.</p>}
    {load.kind === 'ready' && <>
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
