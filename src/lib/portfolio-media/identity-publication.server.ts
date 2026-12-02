import 'server-only';
import {withTransaction,type Sql} from '../database.server';
import {uuid,type PublicPublisher} from '../activities/publication';

/** Same public-presentation eligibility already used by public documentary memories. */
const eligiblePresence=`s.estado in ('pendente','ativo') and
 (s.tipo='pessoa_fisica' or (s.estado='ativo' and (s.tipo<>'organizacao' or o.estado_validacao='validada')))`;
export const identityMediaKind=(kind:string)=>kind==='retrato'||kind==='capa';
export function portfolioMediaEnabled(){
 return process.env.SUPABASE_PORTFOLIO_MEDIA_BUCKET==='digitap-portfolio-media'&&
  process.env.SUPABASE_PRIVATE_EVIDENCE_BUCKET!=='digitap-portfolio-media';
}
export async function publicIdentitySubjects(sql:Sql,subjectIds:string[]):Promise<Set<string>>{
 const ids=[...new Set(subjectIds.filter(uuid))];if(!ids.length||!portfolioMediaEnabled())return new Set();
 const rows=(await sql.query<{id:string}>(`select s.id from public.sujeitos_publicadores s
  left join public.organizacoes o on o.id=s.organizacao_legada_id
  where s.id=any($1::uuid[]) and ${eligiblePresence}`,[ids])).rows;
 return new Set(rows.filter(row=>ids.includes(row.id)).map(row=>row.id));
}
/** A ready, explicitly published identity can support its public profile without a prior activity. */
export async function hasPublicIdentity(sql:Sql,subjectId:string):Promise<boolean>{
 if(!uuid(subjectId)||!portfolioMediaEnabled())return false;
 return Boolean((await sql.query(`select s.id from public.sujeitos_publicadores s
  left join public.organizacoes o on o.id=s.organizacao_legada_id
  where s.id=$1 and ${eligiblePresence} and exists(select 1 from public.midias_portfolio m
   where m.sujeito_id=s.id and m.publica and m.pronta and m.tipo in ('retrato','capa')) limit 1`,[subjectId])).rows.length);
}
/** Only presences that expressly published identity media join the existing discovery surface. */
export async function publicIdentityPresences():Promise<PublicPublisher[]>{
 if(!portfolioMediaEnabled())return [];
 return withTransaction(async sql=>(await sql.query<PublicPublisher>(`select s.id,s.tipo,s.nome_publico
  from public.sujeitos_publicadores s left join public.organizacoes o on o.id=s.organizacao_legada_id
  where ${eligiblePresence} and exists(select 1 from public.midias_portfolio m
   where m.sujeito_id=s.id and m.publica and m.pronta and m.tipo in ('retrato','capa'))
  order by s.nome_publico,s.id limit 100`)).rows.map(({id,tipo,nome_publico})=>({id,tipo,nome_publico})));
}
