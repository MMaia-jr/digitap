'use client';
import Link from 'next/link';
import { useState } from 'react';
import type { IdeaView } from '../lib/ideas/service.server';

const fold = (value: string) => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const stopwords = new Set(['como', 'para', 'sobre', 'quais', 'qual', 'esta', 'estao', 'uma', 'uns', 'que', 'nos', 'por', 'com', 'aprendemos']);
function relevant(idea: IdeaView, question: string) {
  const words = fold(question).match(/[a-z0-9]{3,}/g)?.filter(word => !stopwords.has(word)) ?? [];
  const text = fold(idea.title + ' ' + (idea.revised_text ?? idea.original_text));
  return words.length > 0 && words.every(word => text.includes(word));
}
export function IdeaKnowledgeRecall({ ideas, onReference, disabled = false }: { ideas: IdeaView[]; onReference: (text: string) => boolean; disabled?: boolean }) {
  const [question, setQuestion] = useState('');
  const [source, setSource] = useState<IdeaView | null>(null);
  const [working, setWorking] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const matches = question.trim() ? ideas.filter(idea => relevant(idea, question)).slice(0, 8) : [];
  async function consult(id: string) {
    if (disabled || working) return;
    setSource(null); setWorking(true); setError(''); setNotice('');
    try {
      const response = await fetch('/api/ideias?conhecimento=1&id=' + encodeURIComponent(id), { credentials: 'same-origin', cache: 'no-store' });
      if (!response.ok) throw new Error('unavailable');
      const { ideia } = await response.json() as { ideia: IdeaView };
      if (ideia.id !== id || !Number.isSafeInteger(ideia.version) || !Array.isArray(ideia.decisions)) throw new Error('invalid');
      setSource(ideia);
    } catch { setError('A origem não está disponível para esta conta. Recarregue para atualizar suas anotações.'); }
    finally { setWorking(false); }
  }
  return <details className="workspace-panel">
    <summary>Consultar experiências e conhecimentos anteriores</summary>
    <p>Consulta por palavras nas anotações da sua conta pessoal, sem IA. Não consulta o acervo de outras presenças nem o repositório automaticamente.</p>
    <label htmlFor="knowledge-question">Questão para consultar minhas anotações</label>
    <input id="knowledge-question" maxLength={200} value={question} disabled={working || disabled} onChange={event => { setQuestion(event.target.value); setSource(null); setError(''); setNotice(''); }} />
    {!question.trim() ? <p>Experimente um tema que você já registrou, como memória, formação ou logística. Você também pode escrever uma ideia sem consultar fontes.</p>
      : matches.length === 0 ? <p role="status">Nenhuma anotação corresponde às palavras. Tente menos palavras ou registre uma fonte manualmente; isso não prova ausência de conhecimento.</p>
      : <ul>{matches.map(idea => <li key={idea.id}><button type="button" disabled={working || disabled} onClick={() => void consult(idea.id)}>Consultar {idea.title}</button></li>)}</ul>}
    {working && <p role="status">Recuperando a origem autorizada…</p>}
    {error && <p role="alert">{error}</p>}
    {notice && <p role="status">{notice}</p>}
    {source && <section aria-label="Conhecimento recuperado">
      <h3>{source.title}</h3>
      <p>Registro privado da sua conta · versão {source.version}. O registro não autentica a autoria das fontes citadas nem verifica suas afirmações.</p>
      <p>Registrado em <time dateTime={source.created_at}>{new Date(source.created_at).toLocaleString('pt-BR')}</time> · atualizado em <time dateTime={source.updated_at}>{new Date(source.updated_at).toLocaleString('pt-BR')}</time>.</p>
      <h4>Texto declarado, sujeito a interpretação e revisão</h4>
      <blockquote style={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>{source.revised_text ?? source.original_text}</blockquote>
      <h4>Decisões confirmadas separadamente</h4>
      {source.decisions?.length ? <ul>{source.decisions.map(decision => <li key={decision.chave}>
        <strong>{decision.estado}</strong> <span>{decision.descricao}</span> · versão {decision.versao_ideia} · <time dateTime={decision.confirmada_em}>{new Date(decision.confirmada_em).toLocaleString('pt-BR')}</time>
      </li>)}</ul> : <p>Nenhuma decisão confirmada nesta versão. Propostas no texto não são decisões registradas.</p>}
      <p>O que esta experiência ajuda a compreender? Que necessidade permanece? Quais alternativas existem, inclusive conversar, usar papel ou uma ferramenta externa? Você pode discordar ou continuar sem esta referência.</p>
      <p><Link prefetch={false} href={`/meu-espaco/ideia?ideia=${source.id}&versao=${source.version}`}>Abrir origem privada</Link></p>
      <p>A referência leva à versão atual autorizada. Uma revisão será indicada; o sistema não guarda todas as versões anteriores do texto revisado. Excluir a origem interrompe sua recuperação.</p>
      <button type="button" disabled={disabled} onClick={() => {
        if (disabled) return;
        const added = onReference(`\n\nReferência privada declarada: ${source.title}\nOrigem: /meu-espaco/ideia?ideia=${source.id}&versao=${source.version}\nVersão consultada: ${source.version}; atualização: ${source.updated_at}\nAprendizado que considero pertinente: \nNecessidade ainda aberta: \nAlternativas (incluindo não usar software): \nMinha escolha: ainda não registrada.\n`);
        if (!added) return;
        setNotice('Referência acrescentada ao texto, sem copiar o conteúdo da origem. Revise e salve somente se desejar.');
        setSource(null);
      }}>Adicionar referência à proposta</button>
    </section>}
  </details>;
}
