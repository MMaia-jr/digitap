'use client';
import { useRef, useState, useSyncExternalStore, type FormEvent } from 'react';
import type { ProposalInterpretation } from '../lib/proposals/interpret.server';
import type { PreparedInterpretation } from '../lib/proposals/operations.server';
import type { IdeaView } from '../lib/ideas/service.server';
import { IdeaKnowledgeRecall } from './IdeaKnowledgeRecall';
import { DocumentaryMemoryRecall } from './DocumentaryMemoryRecall';
const subscribe = () => () => {};
const emptyInterpretation: ProposalInterpretation = {
  estado: 'revisao_humana_pendente', verificacao: 'nao_verificada',
  dados: {sujeitos: [], projetos: [], atividades: [], capacidades: [], relacoes: [], fontes: [], informacoes_nao_verificadas: []},
};
const labels = {
  sujeitos: 'Possíveis sujeitos', projetos: 'Possíveis projetos', atividades: 'Atividades propostas',
  capacidades: 'Capacidades declaradas', fontes: 'Fontes citadas', informacoes_nao_verificadas: 'Informações não verificadas',
};
type DescriptionCategory = keyof typeof labels;
type Category = keyof ProposalInterpretation['dados'];
type SubjectType = ProposalInterpretation['dados']['sujeitos'][number]['tipo'];
export type ProposalDraft = { title: string; originalText: string; originalInterpretation: ProposalInterpretation; revisedInterpretation: ProposalInterpretation | null; expectedVersion?: number; id?: string };
type ContextSubjectOption = { id: string; name: string; type: string };
const subjectLabels: Record<SubjectType, string> = {
  pessoa_fisica: 'Pessoa física', coletivo_informal: 'Coletivo informal',
  organizacao: 'Organização', nao_informado: 'Não informado',
};
export function ProposalForm({ initialIdea, initialReference, onSave, canInterpret = true, referenceIdeas = [] }: {
  initialIdea?: IdeaView;
  initialReference?: string;
  onSave?: (draft: ProposalDraft) => Promise<void>;
  canInterpret?: boolean;
  referenceIdeas?: IdeaView[];
}) {
  const ready = useSyncExternalStore(subscribe, () => true, () => false);
  const [text, setText] = useState(initialIdea?.revised_text ?? initialIdea?.original_text ??
    (initialReference ? 'Mensagem de origem: '+initialReference+'\n\n' : ''));
  const textRef = useRef(text);
  const [title, setTitle] = useState(initialIdea?.title ?? '');
  const [operation, setOperation] = useState<PreparedInterpretation | null>(null);
  const [receiptId, setReceiptId] = useState('');
  const [operationConsent, setOperationConsent] = useState(false);
  const operationRef = useRef<PreparedInterpretation | null>(null);
  function invalidateOperation() { setOperation(null); setOperationConsent(false); operationRef.current = null; }
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const initialInterpretation = initialIdea?.revised_interpretation ?? initialIdea?.original_interpretation;
  const manualIdea = Boolean(initialInterpretation && Object.values(initialInterpretation.dados).every(items => items.length === 0));
  const [preview, setPreview] = useState<ProposalInterpretation | null>(
    manualIdea || (initialIdea && initialIdea.revised_text !== null && initialIdea.revised_interpretation === null)
      ? null : initialIdea?.revised_interpretation ?? initialIdea?.original_interpretation ?? null,
  );
  const [original, setOriginal] = useState<ProposalInterpretation | null>(
    initialIdea && initialIdea.revised_text !== null
      ? initialIdea.revised_interpretation : initialIdea?.original_interpretation ?? null,
  );
  const [saving, setSaving] = useState(false);
  const [contextEnabled, setContextEnabled] = useState(false);
  const [contextSubjects, setContextSubjects] = useState<ContextSubjectOption[] | null>(null);
  const [contextSubjectId, setContextSubjectId] = useState('');
  const [contextConsent, setContextConsent] = useState(false);
  const [contextLoading, setContextLoading] = useState(false);
  const [contextLoadError, setContextLoadError] = useState('');
  const restoreButton = useRef<HTMLButtonElement>(null);
  const inFlight = useRef<AbortController | null>(null);
  const [cancelled, setCancelled] = useState(false);
  const [betaAccessDenied, setBetaAccessDenied] = useState(false);
  const interpretationAvailable = canInterpret && !betaAccessDenied;
  const hasPrivateReference = text.includes('/meu-espaco/ideia?ideia=');
  const textChanged = Boolean(initialIdea && text !== (initialIdea.revised_text ?? initialIdea.original_text));
  // A manually revised idea can be saved without another paid interpretation.
  // Null means there is no interpretation for this version, not that the old one is current.
  const manualRevision = Boolean(initialIdea && !preview && (textChanged || title !== initialIdea.title));
  // The documentary authority recheck is asynchronous. Read and append against
  // the same current text, even when the user edits while that recheck runs.
  function appendReference(reference: string) {
    if (inFlight.current || saving) return false;
    const next = textRef.current + reference;
    if (next.length > 20000) { setError('O texto excederia 20.000 caracteres. Reduza-o antes de acrescentar a referência.'); return false; }
    textRef.current = next;
    invalidateOperation(); setText(next); setPreview(null); setOriginal(null); setError('');
    return true;
  }
  async function toggleContext(enabled: boolean) {
    invalidateOperation(); setContextEnabled(enabled); setContextConsent(false); setContextSubjectId(''); setContextLoadError('');
    // A preview belongs to the context used for its inference; never reuse it after a scope change.
    setPreview(null); setOriginal(null);
    if (!enabled || contextSubjects !== null) return;
    setContextLoading(true);
    try {
      const response = await fetch('/api/e4?action=subjects', { credentials: 'same-origin' });
      if (!response.ok) throw new Error('context unavailable');
      const body = await response.json() as { subjects?: unknown };
      const subjects = Array.isArray(body.subjects) ? body.subjects.filter((item): item is ContextSubjectOption =>
        item !== null && typeof item === 'object' && typeof item.id === 'string' && typeof item.name === 'string' && typeof item.type === 'string',
      ).map(({ id, name, type }) => ({ id, name, type })) : [];
      setContextSubjects(subjects);
    } catch {
      setContextSubjects([]); setContextLoadError('Não foi possível carregar os sujeitos autorizados. Você pode continuar sem contexto.');
    } finally { setContextLoading(false); }
  }
  function editDescription(category: DescriptionCategory, index: number, value: string) {
    setPreview(current => current && ({ ...current, dados: { ...current.dados,
      [category]: current.dados[category].map((item, i) => i === index ? { ...item, descricao: value.slice(0, 1000) } : item),
    } }));
  }
  function editSubject(index: number, value: string) {
    if (!Object.hasOwn(subjectLabels, value)) return;
    setPreview(current => current && ({ ...current, dados: { ...current.dados,
      sujeitos: current.dados.sujeitos.map((item, i) => i === index ? { ...item, tipo: value as SubjectType } : item),
    } }));
  }
  function editRelation(index: number, field: 'origem' | 'destino' | 'tipo', value: string) {
    setPreview(current => current && ({ ...current, dados: { ...current.dados,
      relacoes: current.dados.relacoes.map((item, i) => i === index ? { ...item, [field]: value.slice(0, 1000) } : item),
    } }));
  }
  function discard(category: Category, index: number) {
    setPreview(current => current && ({ ...current, dados: { ...current.dados,
      [category]: current.dados[category].filter((_, i) => i !== index),
    } }));
    restoreButton.current?.focus();
  }
  async function submit(event: FormEvent<HTMLElement>) {
    event.preventDefault();
    if (!ready || !interpretationAvailable || inFlight.current) return;
    if (hasPrivateReference) { setError('As referências pessoais permanecem na consulta manual. Prepare uma pergunta sem esses identificadores para usar IA.'); return; }
    setPreview(null); setOriginal(null); setError(''); setCancelled(false);
    if (!text.trim() || text.length > 2000) { setError('Escreva uma proposta de até 2.000 caracteres.'); return; }
    if (contextEnabled && (!contextSubjectId || !contextConsent)) { setError('Escolha um sujeito e autorize explicitamente o envio do contexto, ou interprete sem contexto.'); return; }
    const executing = operation !== null;
    if (executing && !operationConsent) return;
    const selected = operation;
    if (executing) { setOperation(null); setOperationConsent(false); }
    const controller = new AbortController();
    inFlight.current = controller; setPending(true);
    try {
      const response = await fetch('/api/propostas/interpretar', {
        method: 'POST', credentials: 'same-origin', signal: controller.signal, headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(executing && selected ? { action: 'interpret', operationId: selected.id, digest: selected.digest, confirm: true } : { action: 'prepare', texto: text, ...(contextEnabled ? { subjectId: contextSubjectId } : {}) }),
      });
      if (controller.signal.aborted) return;
      if (!response.ok) {
        if (response.status === 403) {
          const body = await response.json().catch(() => null);
          if (body?.fields?.interpretationAccess === 'beta') {
            setBetaAccessDenied(true);
          } else {
            setError('A conta ou o contexto selecionado não tem autorização para esta interpretação.');
          }
          return;
        }
        if (response.status === 402) {
          setError('O orçamento de interpretação está indisponível. As demais funcionalidades continuam disponíveis.');
          return;
        }
        setError(response.status === 401 ? 'Entre novamente com uma conta confirmada.' : response.status === 429 ? 'Limite temporário atingido. Tente novamente mais tarde.' : 'Não foi possível interpretar agora. Tente novamente mais tarde.');
        return;
      }
      // Server validates the full schema. Never render provider error messages.
      const body = await response.json();
      if (controller.signal.aborted) return;
      if (!executing) {
        const prepared = body.operation as PreparedInterpretation;
        if (!prepared || typeof prepared.id !== 'string' || !/^[0-9a-f]{64}$/.test(prepared.digest) || prepared.payload?.text !== text || typeof prepared.recipient !== 'string') throw new Error('invalid operation');
        setOperation(prepared); setReceiptId(prepared.id); setOperationConsent(false); operationRef.current = prepared; return;
      }
      operationRef.current = null;
      const value = body.interpretacao as ProposalInterpretation;
      if (value?.estado !== 'revisao_humana_pendente' || value.verificacao !== 'nao_verificada' || !value.dados || ![...Object.keys(labels), 'relacoes'].every(key => Array.isArray(value.dados[key as keyof typeof value.dados]))) throw new Error('invalid preview');
      setOriginal(value); setPreview(value);
    } catch {
      if (!controller.signal.aborted) setError('Não foi possível interpretar agora. Tente novamente mais tarde.');
    } finally {
      inFlight.current = null;
      setPending(false);
      if (controller.signal.aborted) setCancelled(true);
      if (contextEnabled && executing) setContextConsent(false);
    }
  }
  async function saveDraft() {
    const manualCreation = !initialIdea && !preview;
    const originalInterpretation = initialIdea?.original_interpretation ?? original ?? emptyInterpretation;
    if (!onSave || saving || !originalInterpretation || (!manualCreation && !manualRevision && (!preview || !original))) return;
    if (!title.trim() || title.length > 160) { setError('Informe um título de até 160 caracteres.'); return; }
    if (!text.trim() || text.length > 20000) { setError('Informe um texto de até 20.000 caracteres.'); return; }
    setSaving(true); setError('');
    try {
      await onSave({ title, originalText: text, originalInterpretation, revisedInterpretation: manualCreation ? emptyInterpretation : preview, ...(initialIdea ? { id: initialIdea.id, expectedVersion: initialIdea.version } : {}) });
    } catch (cause) {
      setError(cause instanceof Error && cause.message === 'conflict' ? 'Este rascunho foi alterado em outra sessão. Reabra a versão atual antes de salvar.' : 'Não foi possível salvar o rascunho. Tente novamente.');
    } finally { setSaving(false); }
  }
  const Editor = interpretationAvailable ? 'form' : 'div';
  const editorProps = interpretationAvailable
    ? { action: '/api/propostas/interpretar', method: 'post', onSubmit: submit, 'aria-busy': pending }
    : {};
  return <>
    {onSave && <IdeaKnowledgeRecall disabled={pending || saving} ideas={referenceIdeas.filter(idea => idea.id !== initialIdea?.id)} onReference={appendReference} />}
    {onSave && <DocumentaryMemoryRecall disabled={pending || saving} onReference={appendReference} />}
    {interpretationAvailable && <p>Descreva a proposta sem senhas, documentos ou dados pessoais desnecessários. Primeiro você confere uma preparação privada. Só após sua confirmação o texto será enviado à IA. A preparação e sua autorização serão registradas privadamente; nada será publicado automaticamente.</p>}
    {betaAccessDenied && <p role="alert">A interpretação com IA é reservada às contas autorizadas no beta. O texto continua no formulário.</p>}
    <Editor {...editorProps}>
      <label htmlFor="idea-title">Título do rascunho</label>
      <input id="idea-title" name="titulo" maxLength={160} value={title} onChange={event => setTitle(event.target.value)} />
      <label htmlFor="proposal-text">Sua proposta</label>
      <textarea id="proposal-text" name="texto" rows={8} required maxLength={onSave ? 20000 : 2000} disabled={pending} value={text} aria-describedby="proposal-limit" onChange={event => { invalidateOperation(); textRef.current = event.target.value; setText(event.target.value); setPreview(null); setOriginal(null); setError(''); }} />
      <p id="proposal-limit">Até {onSave ? '20.000' : '2.000'} caracteres para o texto. A interpretação aceita até 2.000. Reveja as sugestões: fontes e trechos não comprovam os fatos.</p>
      {interpretationAvailable && <><fieldset className="proposal-context">
        <legend>Contexto opcional</legend>
        <label htmlFor="use-authorized-context"><input id="use-authorized-context" type="checkbox" checked={contextEnabled} disabled={pending || contextLoading} onChange={event => void toggleContext(event.target.checked)} /> Usar contexto autorizado</label>
        {contextEnabled && <>
          <p id="context-disclosure">O contexto selecionado poderá conter dados privados do sujeito escolhido e será enviado a um provedor externo de IA para gerar sugestões. A preparação será registrada privadamente para esta operação. Projetos privados de terceiros não são incluídos por simples colaboração. Você pode continuar sem contexto.</p>
          {contextLoading && <p role="status">Carregando sujeitos autorizados…</p>}
          {contextLoadError && <p role="alert">{contextLoadError}</p>}
          {contextSubjects && contextSubjects.length > 0 && <label htmlFor="context-subject">Sujeito do contexto
            <select id="context-subject" value={contextSubjectId} disabled={pending || contextLoading} aria-describedby="context-disclosure" onChange={event => { invalidateOperation(); setContextSubjectId(event.target.value); setContextConsent(false); setPreview(null); setOriginal(null); }}>
              <option value="">Escolha explicitamente um sujeito</option>
              {contextSubjects.map(subject => <option key={subject.id} value={subject.id}>{subject.name} — {subject.type}</option>)}
            </select>
          </label>}
          {contextSubjects?.length === 0 && !contextLoading && <p>Nenhum sujeito autorizado disponível para contextualizar. Você pode continuar sem contexto.</p>}
          {contextSubjectId && <label htmlFor="context-consent"><input id="context-consent" type="checkbox" checked={contextConsent} disabled={pending} onChange={event => { invalidateOperation(); setContextConsent(event.target.checked); }} /> Autorizo o envio do contexto selecionado ao provedor de IA</label>}
        </>}
      </fieldset>
      {hasPrivateReference && <p>As referências pessoais permanecem nesta consulta manual e não são enviadas automaticamente à IA. Você pode salvar e decidir sem inferência. Para interpretar, prepare uma pergunta sem esses identificadores.</p>}
      {operation && <section aria-label="Dados desta operação" className="workspace-panel">
        <h2>Confira antes de autorizar</h2>
        <p>{operation.recipient}</p><p>{operation.purpose}</p>
        <p>Modelo Kimi K2.6 · somente Moonshot AI · retenção zero e proibição de treinamento exigidas.</p>
        <h3>Texto que será enviado</h3><pre style={{whiteSpace:'pre-wrap',overflowWrap:'anywhere'}}>{operation.payload.text}</pre>
        <h3>Contexto e versões desta preparação</h3>
        {!operation.payload.context && <p>Somente o texto acima; nenhum contexto recuperado será enviado.</p>}
        {Array.isArray(operation.sources) && operation.sources.length>0
          ? <ul>{operation.sources.map((source,index)=><li key={index}><strong>{source.kind}</strong>: {source.label}{source.version ? ` · versão ${source.version}` : ' · conteúdo conferido, sem versão numérica disponível'}</li>)}</ul>
          : operation.payload.context && <p>Nenhum conhecimento próprio incluído nesta preparação.</p>}
        <details><summary>Conferir os dados exatos de contexto que serão enviados</summary><pre style={{whiteSpace:'pre-wrap',overflowWrap:'anywhere'}}>{JSON.stringify(operation.payload.context??null,null,2)}</pre></details>
        <p>Confirme até <time dateTime={operation.expiresAt}>{new Date(operation.expiresAt).toLocaleString('pt-BR')}</time>. Editar o texto ou a presença exige nova preparação.</p>
        <p>Uma operação admitida pode concluir o envio mesmo após revogação. Novos usos e divulgações exigem autorização. Cancelamento será tentado; bytes enviados e processamento externo não podem ser desfeitos por promessa do DigItap.</p>
        <label><input type="checkbox" checked={operationConsent} disabled={pending} onChange={event=>setOperationConsent(event.target.checked)}/> Conferi os dados e autorizo somente esta operação de interpretação</label>
      </section>}
      <button type="submit" disabled={pending || !ready || hasPrivateReference || Boolean(operation && !operationConsent)}>{pending ? 'Aguarde…' : operation ? 'Autorizar esta operação e interpretar' : 'Interpretar proposta'}</button></>}
    </Editor>
    {pending && <>
      <p role="status">Aguarde a interpretação.</p>
      <button type="button" onClick={() => { inFlight.current?.abort(); const op = operationRef.current; if (op) void fetch('/api/propostas/interpretar', {method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'cancel',operationId:op.id})}).catch(()=>{}); invalidateOperation(); }}>Cancelar interpretação</button>
    </>}
    {receiptId && <p><a href={`/api/propostas/interpretar?operationId=${encodeURIComponent(receiptId)}`}>Consultar autorização desta operação</a> · recibo privado, sem publicação.</p>}
    {cancelled && <p role="status">Cancelamento solicitado. O envio ou processamento externo pode ter ocorrido; você pode continuar manualmente.</p>}
    {error && <p role="alert">{error}</p>}
    {!initialIdea && !preview && onSave && <section aria-label="Ideia manual">
      <p>Guarde seu texto como rascunho privado para organizar os próximos passos.</p>
      <button type="button" onClick={saveDraft} disabled={!ready || saving || pending || !title.trim() || !text.trim()}>{saving ? 'Salvando…' : 'Salvar rascunho'}</button>
    </section>}
    {manualRevision && onSave && <section aria-label="Revisão manual da ideia">
      <p>{manualIdea ? 'Você pode salvar as alterações do seu rascunho privado.' : 'A interpretação anterior não vale para este texto revisado. Você pode salvar suas alterações sem novas sugestões de IA.'}{interpretationAvailable && ' Também pode interpretar novamente depois.'}</p>
      <button type="button" onClick={saveDraft} disabled={saving || pending || !title.trim() || !text.trim()}>{saving ? 'Salvando…' : 'Salvar alterações'}</button>
    </section>}
    {preview && <section aria-label="Prévia da proposta" aria-live="polite">
      <h2>Prévia para revisão humana</h2>
      <p>Interpretação não verificada. Revise cada sugestão e seu trecho de origem. Ela não cria titularidade, representação institucional, vínculo de confiança ou publicação.</p>
      <p>As correções são temporárias e desaparecerão ao sair da página. Restaurar recupera somente a resposta original desta interpretação.</p>
      {onSave ? <p>Esta prévia e quaisquer alterações ainda não estão salvas. Use “Salvar rascunho” para mantê-las privadamente.</p> : <p>Nada será salvo ou publicado por este formulário.</p>}
      <p id="review-limit">Até 1.000 caracteres por campo. Campos vazios precisam de revisão. Os trechos de origem não podem ser editados e não comprovam os fatos.</p>
      <button ref={restoreButton} type="button" onClick={() => setPreview(original)}>Restaurar prévia original</button>
      {(Object.keys(labels) as DescriptionCategory[]).map(category => <section key={category}>
        <h3>{labels[category]}</h3>
        {preview.dados[category].length ? <ul>{preview.dados[category].map((item, index) => <li key={index}>
          <p>{item.descricao}</p><p>Trecho de origem:</p><blockquote>{item.trecho}</blockquote>
          <label>Descrição — {labels[category]} {index + 1}
            <input type="text" maxLength={1000} value={item.descricao} aria-invalid={!item.descricao.trim()} aria-describedby="review-limit" onChange={event => editDescription(category, index, event.target.value)} />
          </label>
          {category === 'sujeitos' && <label>Tipo de sujeito — {labels[category]} {index + 1}
            <select value={preview.dados.sujeitos[index].tipo} onChange={event => editSubject(index, event.target.value)}>
              {(Object.keys(subjectLabels) as SubjectType[]).map(type => <option key={type} value={type}>{subjectLabels[type]}</option>)}
            </select>
          </label>}
          <button type="button" onClick={() => discard(category, index)}>Descartar {labels[category]} {index + 1}</button>
        </li>)}</ul> : <p>Nenhuma menção identificada.</p>}
      </section>)}
      <section><h3>Relações alegadas</h3>
        {preview.dados.relacoes.length ? <ul>{preview.dados.relacoes.map((item, index) => <li key={index}>
          <p>{item.origem} → {item.destino}: {item.tipo}</p><p>Trecho de origem:</p><blockquote>{item.trecho}</blockquote>
          {(['origem', 'destino', 'tipo'] as const).map(field => <label key={field}>
            {{ origem: 'Origem', destino: 'Destino', tipo: 'Tipo' }[field]} — Relações alegadas {index + 1}
            <input type="text" maxLength={1000} value={item[field]} aria-invalid={!item[field].trim()} aria-describedby="review-limit" onChange={event => editRelation(index, field, event.target.value)} />
          </label>)}
          <button type="button" onClick={() => discard('relacoes', index)}>Descartar Relações alegadas {index + 1}</button>
        </li>)}</ul> : <p>Nenhuma relação identificada.</p>}
      </section>
      {onSave && <button type="button" onClick={saveDraft} disabled={saving || pending || !title.trim() || !text.trim()}>{saving ? 'Salvando…' : initialIdea ? 'Salvar alterações' : 'Salvar rascunho'}</button>}
    </section>}
  </>;
}
