import 'server-only';
import * as z from 'zod/v4';
import { ActivityError } from '../activities/domain';
import type { Sql } from '../database.server';
import { appOrigin } from '../supabase/config.server';
import { cooperationMcpEnabled } from './codex-config';
import { authorizedLocalReviews, type AuthorizedReview } from './coop-handoff.server';

const digest = z.string().regex(/^[a-f0-9]{64}$/);
const identifier = z.uuid().transform(value => value.toLowerCase());
const slotSchema = z.strictObject({
  requestOperationId: identifier, codexMandateId: identifier, codexDigest: digest, codexContributionId: identifier,
  museMandateId: identifier, museDigest: digest, museContributionId: identifier.optional(),
});
const windowSchema = z.strictObject({
  ownerId: identifier, projectId: identifier, groupId: identifier, codexBindingId: identifier, museBindingId: identifier,
  startsAt: z.iso.datetime(), expiresAt: z.iso.datetime(), museFirst: z.boolean().optional(),
  slots: z.array(slotSchema).min(2).max(2),
});
type Window = z.infer<typeof windowSchema>;

export function cooperationWindow(): Window | undefined {
  const raw = process.env.DIGITAP_COOP_ADMISSION_WINDOW;
  if (!raw || !cooperationMcpEnabled()) return;
  if (process.env.NODE_ENV !== 'development') appOrigin();
  const window = windowSchema.parse(JSON.parse(raw));
  const pinnedOwner = process.env.DIGITAP_BETA_OWNER_ID?.toLowerCase();
  if (pinnedOwner && window.ownerId !== pinnedOwner) throw Error('ADMISSION_OWNER_MISMATCH');
  const starts = Date.parse(window.startsAt);
  const ends = Date.parse(window.expiresAt);
  const now = Date.now();
  const ids = window.slots.flatMap(slot => [slot.requestOperationId, slot.codexMandateId, slot.museMandateId,
    slot.codexContributionId, ...(slot.museContributionId ? [slot.museContributionId] : [])]);
  const digests = window.slots.flatMap(slot => [slot.codexDigest, slot.museDigest]);
  if (ends <= starts || ends - starts > 3_600_000 ||
      window.slots.some(slot => Boolean(slot.museContributionId) !== Boolean(window.museFirst)) ||
      new Set(ids).size !== ids.length ||
      new Set(digests).size !== digests.length || window.codexBindingId === window.museBindingId) {
    throw Error('INVALID_COOP_ADMISSION_WINDOW');
  }
  if (starts <= now && now < ends) return window;
}

export function mayRequestCooperation(window: Window | undefined, actor: string, project: string, group?: string) {
  return Boolean(window && window.ownerId === actor && window.projectId === project && window.groupId === group);
}

export function reviewForAdmittedMandate(window: Window | undefined, mandateId: string, groupId: string,
  projectId: string, requestId: string): AuthorizedReview | undefined {
  if (window?.museFirst || window?.groupId !== groupId || window.projectId !== projectId) return;
  const slot = window.slots.find(item => item.codexMandateId === mandateId);
  if (!slot) return;
  return { codexMandateId: mandateId, groupId, requestId, codexContributionId: slot.codexContributionId,
    museMandateId: slot.museMandateId, museBindingId: window.museBindingId,
    credentialDigest: slot.museDigest, expiresAt: window.expiresAt, museRegrant: false };
}

export function museFirstSlot(window: Window | undefined, mandateId: string, groupId: string,
  projectId: string) {
  if (!window?.museFirst || window.groupId !== groupId || window.projectId !== projectId) return;
  return window.slots.find(slot => slot.museMandateId === mandateId || slot.codexMandateId === mandateId);
}

export function isAuthorizedMuseFirst(window: Window | undefined, mandateId: string | null,
  requestOperationId: string | null) {
  return Boolean(window?.museFirst && mandateId && requestOperationId && window.slots.some(slot =>
    slot.museMandateId === mandateId && slot.requestOperationId === requestOperationId));
}

export async function bindCodexAfterMuse(sql: Sql, window: Window, slot: Window['slots'][number],
  museContributionId: string) {
  if (!window.museFirst || !slot.museContributionId || museContributionId !== slot.museContributionId) {
    throw new ActivityError(422, 'A solicitação Muse não corresponde à reserva.');
  }
  const { rowCount } = await sql.query(`
    insert into public.mandatos_codex_grupo
      (id,grupo_id,solicitacao_id,credencial_sha256,expira_em,agente,finalidade,vinculo_cliente)
    select $1,c.grupo_id,c.id,$2,least($3::timestamptz,m.expira_em),'Codex','responder',v.id
    from public.comentarios_grupo_privado c
    join public.mandatos_codex_grupo m on m.id=c.mandato_codex_id and m.grupo_id=c.grupo_id
    join public.vinculos_clientes_coop v on v.id=$4 and v.agente='Codex' and v.revogado_em is null
    where c.id=$5 and c.grupo_id=$6 and c.autor_nome='Muse/TxAI' and c.tipo='comentario'
      and m.id=$7 and m.agente='Muse/TxAI' and m.finalidade='solicitar'
      and m.revogado_em is null and m.expira_em>clock_timestamp()
      and least($3::timestamptz,m.expira_em)>clock_timestamp()
    for share of v,m`, [slot.codexMandateId,slot.codexDigest,window.expiresAt,window.codexBindingId,
    museContributionId,window.groupId,slot.museMandateId]);
  if (rowCount !== 1) throw new ActivityError(422, 'O Codex não foi admitido para esta solicitação.');
}

export async function admitCooperation(sql: Sql, window: Window, requestId: string,
  requestOperationId: string, localReviews: readonly AuthorizedReview[] = authorizedLocalReviews()) {
  await sql.query('select pg_advisory_xact_lock(hashtextextended($1,0))', ['coop-admission:' + window.groupId]);
  const ids = window.slots.map(slot => window.museFirst ? slot.museMandateId : slot.codexMandateId);
  const { rows } = await sql.query<{id: string; solicitacao_id: string; pedido_id: string}>(`
    select m.id,m.solicitacao_id,c.pedido_id from public.mandatos_codex_grupo m
    join public.comentarios_grupo_privado c on c.id=m.solicitacao_id and c.grupo_id=m.grupo_id
    where m.id=any($1::uuid[])`, [ids]);
  const repeated = rows.find(row => row.solicitacao_id === requestId);
  if (repeated) {
    if (repeated.pedido_id !== requestOperationId) throw new ActivityError(409, 'A chave idempotente não corresponde à solicitação já admitida.');
    return;
  }
  const slot = window.slots.find(item => item.requestOperationId === requestOperationId);
  if (!slot) throw new ActivityError(422, 'A fonte desta solicitação não corresponde à autorização local.');
  if (rows.some(row => row.id === slot.museMandateId || row.id === slot.codexMandateId)) {
    throw new ActivityError(409, 'A reserva desta solicitação já foi utilizada.');
  }
  // A revoked Muse identity may proceed only when this development-only
  // authorization names this exact Codex/Muse pair and the exact source.
  const authorizedRegrant = localReviews.find(review => review.museRegrant &&
    review.codexMandateId === slot.codexMandateId && review.groupId === window.groupId &&
    review.requestOperationId === requestOperationId && review.codexContributionId === slot.codexContributionId &&
    review.museBindingId === window.museBindingId && review.museMandateId === slot.museMandateId &&
    review.credentialDigest === slot.museDigest && Date.parse(review.expiresAt) > Date.now());
  const localRegrant = Boolean(authorizedRegrant);
  if (window.museFirst) {
    const museBindingRevoked = await sql.query<{ revogado_em: Date | null }>(`
      select revogado_em from public.vinculos_clientes_coop where id=$1 and agente='Muse/TxAI' for share`,
    [window.museBindingId]);
    const binding = museBindingRevoked.rows[0];
    if (!binding || (binding.revogado_em !== null && !localRegrant)) {
      throw new ActivityError(422, 'A readmissão Muse exige autorização exata para esta identidade e fonte.');
    }
    const effectiveExpiry = authorizedRegrant
      ? new Date(Math.min(Date.parse(window.expiresAt), Date.parse(authorizedRegrant.expiresAt))).toISOString()
      : window.expiresAt;
    const { rowCount } = await sql.query(`
      insert into public.mandatos_codex_grupo
        (id,grupo_id,solicitacao_id,credencial_sha256,expira_em,agente,finalidade,vinculo_cliente,reemissao_muse)
      select $1,c.grupo_id,c.id,$2,$3,'Muse/TxAI','solicitar',v.id,(v.revogado_em is not null)
      from public.comentarios_grupo_privado c
      join public.grupos_privados g on g.id=c.grupo_id and g.projeto_id=$8 and g.titular_id=c.autor_sujeito_id
      join public.contas_acesso a on a.id=c.autor_conta_id and a.auth_user_id=$9
      join public.vinculos_clientes_coop v on v.id=$4 and v.agente='Muse/TxAI'
      join public.vinculos_clientes_coop codex on codex.id=$5 and codex.agente='Codex' and codex.revogado_em is null
      where c.id=$6 and c.grupo_id=$7 and c.pedido_id=$10 and c.tipo='comentario'
        and c.criado_em>coalesce(v.revogado_em,'-infinity'::timestamptz)
        and $3::timestamptz>clock_timestamp() and (v.revogado_em is null or $11::boolean)
      for share of v,codex`, [slot.museMandateId,slot.museDigest,effectiveExpiry,
      window.museBindingId,window.codexBindingId,requestId,window.groupId,window.projectId,window.ownerId,
      requestOperationId,localRegrant]);
    if (rowCount !== 1) throw new ActivityError(422, 'A solicitação Muse não foi admitida.');
    return;
  }
  const { rowCount } = await sql.query(`
    insert into public.mandatos_codex_grupo
      (id,grupo_id,solicitacao_id,credencial_sha256,expira_em,agente,finalidade,vinculo_cliente)
    select $1,c.grupo_id,c.id,$2,$3,'Codex','responder',v.id
    from public.comentarios_grupo_privado c
    join public.grupos_privados g on g.id=c.grupo_id and g.projeto_id=$8 and g.titular_id=c.autor_sujeito_id
    join public.contas_acesso a on a.id=c.autor_conta_id and a.auth_user_id=$9
    join public.vinculos_clientes_coop v on v.id=$4 and v.agente='Codex' and v.revogado_em is null
    join public.vinculos_clientes_coop m on m.id=$5 and m.agente='Muse/TxAI'
      and (m.revogado_em is null or $10::boolean)
    where c.id=$6 and c.grupo_id=$7 and c.pedido_id=$11 and c.tipo='comentario'
      and $3::timestamptz > clock_timestamp()
    for share of v,m`, [slot.codexMandateId, slot.codexDigest, window.expiresAt,
    window.codexBindingId, window.museBindingId, requestId, window.groupId, window.projectId, window.ownerId,
    localRegrant, requestOperationId]);
  if (rowCount !== 1) throw new ActivityError(422, 'A cooperação está indisponível nesta janela.');
}
