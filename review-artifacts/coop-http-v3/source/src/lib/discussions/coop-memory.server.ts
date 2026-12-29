import 'server-only';
import * as z from 'zod/v4';
import { ActivityError } from '../activities/domain';
import type { Sql } from '../database.server';
import { memoryView, type MemoryRow } from '../memory/read.server';

const id = z.uuid().transform(value => value.toLowerCase());
const configuration = z.strictObject({
  groupId: id,
  projectId: id,
  codexMandateId: id,
  museMandateId: id,
  pairs: z.array(z.strictObject({ codex: id, muse: id })).length(2),
  startsAt: z.iso.datetime(),
  expiresAt: z.iso.datetime(),
});
type Access = z.infer<typeof configuration>;
export type CooperativeMemoryScope = Pick<Access, 'pairs'|'projectId'|'groupId'>;

export function memoryGrant(mandateId: string | null, agent: string | null) {
  const raw = process.env.DIGITAP_COOP_MEMORY_WINDOW;
  if (!raw || (agent !== 'Codex' && agent !== 'Muse/TxAI') || !mandateId) return;
  const grant = configuration.parse(JSON.parse(raw));
  const start = Date.parse(grant.startsAt), end = Date.parse(grant.expiresAt), now = Date.now();
  const sources = grant.pairs.flatMap(({codex,muse}) => [codex,muse]);
  if (end <= start || end - start > 3_600_000 || new Set(sources).size !== 4 ||
      grant.codexMandateId === grant.museMandateId) throw Error('INVALID_COOP_MEMORY_WINDOW');
  if (now < start || now >= end) return;
  if (mandateId !== (agent === 'Codex' ? grant.codexMandateId : grant.museMandateId)) return;
  return grant;
}

type Source = { id: string; replyTo: string | null; author: string; evidence: string | null };
export async function recoverCooperativeMemory(sql: Sql, scope: CooperativeMemoryScope) {
  const results = [];
  for (const pair of scope.pairs) {
    const {rows:[sources]} = await sql.query<{codex:Source;muse:Source;request:Source}>(`
      select jsonb_build_object('id',c.id,'author',c.autor_nome,'replyTo',h.id,'evidence',c.evidencia_commit) codex,
             jsonb_build_object('id',r.id,'author',r.autor_nome,'replyTo',c.id,'evidence',r.evidencia_commit) muse,
             jsonb_build_object('id',h.id,'author',h.autor_nome,'replyTo',null,'evidence',null) request
      from public.grupos_privados g
      join public.comentarios_grupo_privado c on c.grupo_id=g.id and c.id=$3 and c.autor_nome='Codex'
      join public.mandatos_codex_grupo cm on cm.id=c.mandato_codex_id and cm.grupo_id=g.id and cm.agente='Codex'
      join public.comentarios_grupo_privado h on h.grupo_id=g.id and h.id=cm.solicitacao_id and h.autor_sujeito_id=g.titular_id
      join public.comentarios_grupo_privado r on r.grupo_id=g.id and r.id=$4 and r.autor_nome='Muse/TxAI'
      join public.mandatos_codex_grupo rm on rm.id=r.mandato_codex_id and rm.grupo_id=g.id
       and rm.solicitacao_id=c.id and rm.agente='Muse/TxAI' and rm.finalidade='revisar'
      where g.id=$1 and g.projeto_id=$2`, [scope.groupId,scope.projectId,pair.codex,pair.muse]);
    if (!sources) throw new ActivityError(404, 'Memória cooperativa indisponível.');
    const entries = [];
    for (const source of [sources.codex, sources.muse]) {
      const {rows:[row]} = await sql.query<MemoryRow>(`
        select v.*, p.nome_publico from public.memorias_grupo_privado m
        join public.grupos_privados g on g.id=m.grupo_id
        join public.sujeitos_publicadores p on p.id=g.titular_id
        join lateral (select * from public.registros_memoria where id=m.memoria_id order by versao desc limit 1) v on true
        where m.grupo_id=$1 and m.registro_id=$2 and v.sujeito_id=g.titular_id and not v.publica
        order by m.memoria_id limit 1`, [scope.groupId,source.id]);
      if (!row) throw new ActivityError(404, 'Memória cooperativa indisponível.');
      const memory = await memoryView(sql,row);
      const provenance = memory.sources.find(item => {
        if (item.author !== source.author || !item.url) return false;
        const url = new URL(item.url);
        return url.pathname === '/dashboard/projetos/' + scope.projectId + '/conversa' &&
          url.searchParams.getAll('grupo').length === 1 && url.searchParams.get('grupo') === scope.groupId &&
          url.searchParams.getAll('registro').length === 1 && url.searchParams.get('registro') === source.id &&
          url.hash === '#registro-' + source.id;
      });
      if (!provenance || !memory.projectIds.includes(scope.projectId)) {
        throw new ActivityError(404, 'Memória cooperativa indisponível.');
      }
      entries.push({ id:memory.id, version:memory.version, title:memory.title, text:memory.text,
        source:{...source,url:provenance.url}, projectId:scope.projectId });
    }
    results.push({ request:sources.request, entries });
  }
  return results;
}
