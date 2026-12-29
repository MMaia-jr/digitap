'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import type { CaringChoice, CaringDecision } from '../lib/cuidar-de-nos/decision.server';

const labels: Record<CaringChoice, string> = {
  aceitar: 'Aceitar a entrega local',
  revisar: 'Pedir revisão',
  depois: 'Decidir depois',
  encerrar: 'Não aceitar a entrega',
};
const endpoint = '/api/cuidar-de-nos/decisao';

export function CuidarDecision() {
  const [decision, setDecision] = useState<CaringDecision | null>(null);
  const [choice, setChoice] = useState<CaringChoice | ''>('');
  const [note, setNote] = useState('');
  const [loading, setLoading] = useState(true);
  const [working, setWorking] = useState(false);
  const [login, setLogin] = useState(false);
  const [message, setMessage] = useState('');

  async function read() {
    const response = await fetch(endpoint, { credentials: 'same-origin', cache: 'no-store' });
    if (response.status === 401) { setLogin(true); return null; }
    if (!response.ok) throw Error('READ_UNAVAILABLE');
    const body = await response.json() as { decision: CaringDecision };
    setDecision(body.decision);
    setChoice(body.decision.choice ?? '');
    return body.decision;
  }
  useEffect(() => {
    void fetch(endpoint, { credentials: 'same-origin', cache: 'no-store' }).then(async response => {
      if (response.status === 401) { setLogin(true); return; }
      if (!response.ok) throw Error('READ_UNAVAILABLE');
      const body = await response.json() as { decision: CaringDecision };
      setDecision(body.decision);
      setChoice(body.decision.choice ?? '');
    }).catch(() => setMessage('Não foi possível consultar sua decisão. Tente recarregar.'))
      .finally(() => setLoading(false));
  }, []);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!decision || !choice || working) return;
    setWorking(true); setMessage('');
    try {
      const response = await fetch(endpoint, { method: 'POST', credentials: 'same-origin',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ choice, note, expectedVersion: decision.version }) });
      if (response.ok) {
        const body = await response.json() as { decision: CaringDecision };
        setDecision(body.decision);
        setChoice(body.decision.choice ?? '');
        setMessage('Sua decisão privada foi registrada. Ela permanecerá após recarregar.');
      } else if (response.status === 409) {
        await read();
        setMessage('A decisão mudou. Confira o estado recuperado antes de tentar novamente.');
      } else {
        await read();
        setMessage('Não foi possível confirmar esta operação. Confira o estado recuperado antes de tentar novamente.');
      }
    } catch {
      try { await read(); } catch { /* Preserve uncertainty; do not resend automatically. */ }
      setMessage('Resposta incerta. Confira o estado após recarregar; nenhuma nova escrita foi enviada.');
    } finally { setWorking(false); }
  }

  if (loading) return <p role="status">Consultando sua decisão…</p>;
  if (login) return <p>
    Cada ambiente tem sua própria sessão; o acesso a outro ambiente não entra aqui.{' '}
    <Link href="/login">Entre na conta deste ambiente</Link> ou{' '}
    <Link href="/recuperar-acesso">recupere o acesso</Link> para registrar sua decisão privada.
  </p>;
  if (!decision) return <p role="alert">{message || 'Decisão indisponível.'}</p>;
  return <div>
    {decision.choice ? <p role="status"><strong>Sua decisão:</strong> {labels[decision.choice]}.
      {decision.description && <> {decision.description}</>}
      {decision.confirmedAt && <> Registrada em {new Date(decision.confirmedAt).toLocaleString('pt-BR')}.</>}
    </p> : <p>Nenhuma decisão sua foi registrada nesta realização.</p>}
    <form onSubmit={submit}>
      <fieldset disabled={working}>
        <legend>{decision.choice ? 'Revisar minha decisão' : 'Tomar uma decisão'}</legend>
        <label htmlFor="cuidar-choice">O que você decide?</label>
        <select id="cuidar-choice" required value={choice} onChange={event => setChoice(event.target.value as CaringChoice | '')}>
          <option value="">Escolha sua decisão</option>
          {Object.entries(labels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select>
        <label htmlFor="cuidar-note">Motivo ou correção necessária (opcional)</label>
        <textarea id="cuidar-note" maxLength={350} value={note} onChange={event => setNote(event.target.value)} />
        <button type="submit">Registrar minha decisão</button>
      </fieldset>
    </form>
    {message && <p role="status">{message}</p>}
    <p className="small">Esta decisão é privada da sua conta neste ambiente local. Ela não aprova implantação ou promoção da Beta.</p>
  </div>;
}
