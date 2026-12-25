import 'server-only';
import { createHash } from 'node:crypto';
import { ActivityError } from '../activities/domain';
import { uuid } from '../activities/publication';
import { withTransaction, type Transaction } from '../database.server';

type Mandate = {
  id: string; group_id: string; project_id: string; request_id: string; read: boolean; expires: Date; agent_name?: 'Codex' | 'GPT' | 'Muse/TxAI';
};
type SelectedRequest = { id: string; text: string; version: 1 };
type Contribution = { id: string; text: string; commit: string };
const denied = () => new ActivityError(404, 'Solicitação indisponível.');
const invalid = () => new ActivityError(422, 'Operação inválida.');

function record(input: unknown): Record<string, unknown> {
  if (!input || typeof input !== 'object' || Array.isArray(input)) throw invalid();
  return input as Record<string, unknown>;
}

function command(input: unknown) {
  const operation = record(input);
  if (operation.action === 'read' && Object.keys(operation).length === 1) return { action: 'read' as const };
  if (operation.action !== 'contribute' ||
      Object.keys(operation).some(key => !['action', 'request', 'text', 'commit'].includes(key))) throw invalid();
  const request = record(operation.request);
  if (Object.keys(request).length !== 2 || !uuid(request.id) || request.version !== 1 ||
      typeof operation.commit !== 'string' || !/^[a-f0-9]{40}$/.test(operation.commit) ||
      typeof operation.text !== 'string') throw invalid();
  const text = operation.text.trim().normalize('NFC');
  if (!text || text.length > 3800 || /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/u.test(text)) throw invalid();
  return { action: 'contribute' as const, requestId: String(request.id).toLowerCase(), text, commit: operation.commit };
}

export function createCodexGroupOperation(transaction: Transaction = withTransaction, { cooperation = false } = {}) {
  const sourcePolicy = cooperation ? `and (
    (m.finalidade='responder' and s.autor_sujeito_id=g.titular_id)
    or (m.finalidade='revisar' and s.mandato_codex_id is not null and s.autor_nome<>m.agente)
  )` : 'and s.autor_sujeito_id=g.titular_id';
  const activeBinding = cooperation ? `and (
    m.vinculo_cliente is null or exists (
      select 1 from public.vinculos_clientes_coop v
      where v.id=m.vinculo_cliente and v.agente=m.agente and v.revogado_em is null for share
    )
  )` : '';
  const authorColumn = cooperation ? ', m.agente as agent_name' : '';
  return async (authorization: string | null, input: unknown) => {
    const token = authorization?.match(/^Bearer ([a-f0-9]{64})$/)?.[1];
    if (!token) throw new ActivityError(401, 'Credencial de agente necessária.');
    const operation = command(input);
    const digest = createHash('sha256').update(token).digest('hex');
    return transaction(async db => {
      // HYLO scoped comment: serialize each contribution and read with revocation.
      const { rows: [mandate] } = await db.query<Mandate>(`
        select m.id, m.grupo_id as group_id, g.projeto_id as project_id,
          m.solicitacao_id as request_id, m.lido_em is not null as read, m.expira_em as expires${authorColumn}
        from public.mandatos_codex_grupo m
        join public.grupos_privados g on g.id=m.grupo_id
        join public.comentarios_grupo_privado s on s.grupo_id=g.id and s.id=m.solicitacao_id
          and s.tipo='comentario' ${sourcePolicy}
        where m.credencial_sha256=$1 and m.revogado_em is null ${activeBinding}
        for update of m`, [digest]);
      if (!mandate || !(mandate.expires.getTime() > Date.now())) throw denied();
      const agent = cooperation ? mandate.agent_name : 'Codex';
      if (agent === undefined) throw denied();
      if (operation.action === 'read') {
        // Human messages have immutable content in the group service.
        const { rows: [request] } = await db.query<SelectedRequest>(`
          select id,texto as text,1 as version from public.comentarios_grupo_privado
          where grupo_id=$1 and id=$2`, [mandate.group_id, mandate.request_id]);
        if (!request) throw denied();
        await db.query('update public.mandatos_codex_grupo set lido_em=coalesce(lido_em,clock_timestamp()) where id=$1', [mandate.id]);
        return { request, mandateId: mandate.id, projectId: mandate.project_id, groupId: mandate.group_id, ...(cooperation ? { agent } : {}) };
      }
      if (!mandate.read || operation.requestId !== mandate.request_id) {
        throw new ActivityError(409, 'Leia a solicitação autorizada antes de contribuir.');
      }
      // HYLO A0: one result per operation, recovered by a retry of the same payload.
      const { rows: [prior] } = await db.query<Contribution>(`
        select id, texto as text, evidencia_commit as commit
        from public.comentarios_grupo_privado where mandato_codex_id=$1`, [mandate.id]);
      if (prior) {
        if (prior.text !== operation.text || prior.commit !== operation.commit) {
          throw new ActivityError(409, 'Este mandato já registrou outra contribuição.');
        }
        return { entryId: prior.id, repeated: true };
      }
      const { rows: [entry] } = await db.query<{ id: string }>(`
        insert into public.comentarios_grupo_privado
          (grupo_id, mandato_codex_id, autor_nome, pedido_id, tipo, texto, evidencia_commit)
        values ($1,$2,${cooperation ? '$5' : "'Codex'"},$2,'comentario',$3,$4)
        returning id`, [mandate.group_id, mandate.id, operation.text, operation.commit, ...(cooperation ? [agent] : [])]);
      return { entryId: entry.id, repeated: false };
    });
  };
}
