import 'server-only';
import * as z from 'zod/v4';
import type { Sql } from '../database.server';
import { cooperationMcpEnabled } from './codex-config';

const reviewSchema = z.strictObject({
  codexMandateId: z.uuid(),
  groupId: z.uuid(),
  requestId: z.uuid().optional(),
  requestOperationId: z.uuid().optional(),
  codexContributionId: z.uuid(),
  museBindingId: z.uuid(),
  museMandateId: z.uuid(),
  credentialDigest: z.string().regex(/^[a-f0-9]{64}$/),
  expiresAt: z.iso.datetime(),
  museRegrant: z.boolean().default(false),
}).superRefine((review, context) => {
  if (review.museRegrant ? (!review.requestOperationId || review.requestId) : (!review.requestId || review.requestOperationId)) {
    context.addIssue({ code: 'custom', message: 'A revisão deve apontar para o ID resolvido ou para a chave idempotente, conforme sua fase.' });
  }
});

export type AuthorizedReview = z.infer<typeof reviewSchema>;

export function authorizedLocalReviews(): readonly AuthorizedReview[] {
  const configured = process.env.DIGITAP_COOP_LOCAL_REVIEWS;
  const cooperativeBetaProduction = process.env.NODE_ENV === 'production' && cooperationMcpEnabled();
  if (process.env.NODE_ENV !== 'development' && !cooperativeBetaProduction) return [];
  if (!configured) return [];
  const reviews = z.array(reviewSchema).max(16).parse(JSON.parse(configured));
  for (const field of ['codexMandateId', 'codexContributionId', 'museMandateId', 'credentialDigest'] as const) {
    if (new Set(reviews.map(review => review[field])).size !== reviews.length) {
      throw Error('DUPLICATE_COOP_REVIEW_AUTHORIZATION');
    }
  }
  const operationIds = reviews.filter(review => review.requestOperationId).map(review => review.requestOperationId);
  if (new Set(operationIds).size !== operationIds.length) throw Error('DUPLICATE_COOP_REVIEW_AUTHORIZATION');
  return reviews;
}

export function isAuthorizedLocalMuseRegrant(reviews: readonly AuthorizedReview[], mandateId: string | null,
  sourceId: string | null, now = Date.now()) {
  return Boolean(mandateId && sourceId && reviews.some(review => review.museRegrant &&
    review.museMandateId === mandateId && review.codexContributionId === sourceId &&
    Date.parse(review.expiresAt) > now));
}

export async function bindMuseReview(sql: Sql, review: AuthorizedReview) {
  const regrant = review.museRegrant;
  const regrantColumn = regrant ? ',reemissao_muse' : '';
  const regrantValue = regrant ? ',$9::boolean' : '';
  const bindingGuard = regrant ? 'v.revogado_em is not null' : 'v.revogado_em is null';
  const values = [review.museMandateId, review.credentialDigest, review.expiresAt,
    review.museBindingId, review.codexContributionId, review.groupId, review.codexMandateId, review.requestId,
    ...(regrant ? [true] : [])];
  const { rowCount } = await sql.query(`
    insert into public.mandatos_codex_grupo
      (id,grupo_id,solicitacao_id,credencial_sha256,expira_em,agente,finalidade,vinculo_cliente${regrantColumn})
    select $1,c.grupo_id,c.id,$2,least(m.expira_em,$3::timestamptz),'Muse/TxAI','revisar',v.id${regrantValue}
    from public.comentarios_grupo_privado c
    join public.mandatos_codex_grupo m on m.id=c.mandato_codex_id and m.grupo_id=c.grupo_id
    join public.vinculos_clientes_coop v on v.id=$4 and v.agente='Muse/TxAI'
      and ${bindingGuard}
    where c.id=$5 and c.grupo_id=$6 and c.autor_nome='Codex' and c.tipo='comentario'
      and m.id=$7 and m.solicitacao_id=$8 and m.agente='Codex' and m.finalidade='responder'
      and m.vinculo_cliente is not null and m.revogado_em is null
      and least(m.expira_em,$3::timestamptz)>clock_timestamp()
    for share of v,m`, values);
  if (rowCount !== 1) throw Error('MUSE_REVIEW_NOT_ADMITTED');
}
