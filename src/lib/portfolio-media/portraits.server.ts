import 'server-only';
import {withTransaction} from '../database.server';
import {publicActivities} from '../queries/public.server';
import {uuid} from '../activities/publication';
import {mediaEnabled} from './service.server';
import {kinds,type ProfileMedia} from './model';
import {identityMediaKind,publicIdentitySubjects} from './identity-publication.server';

// No bytes, storage URL or private metadata are projected. The existing byte route
// revalidates current eligibility on every request, including after withdrawal.
async function publicMedia(subjectIds:string[],portraitsOnly:boolean):Promise<Record<string,ProfileMedia[]>> {
 const ids=[...new Set(subjectIds.filter(uuid))];
 if(!ids.length||!mediaEnabled())return {};
 const requested=new Set(ids);
 const rows=await withTransaction(async sql=>(await sql.query<ProfileMedia&{sujeito_id:string}>(
  `select sujeito_id,id,tipo,descricao,publica,pronta from public.midias_portfolio where sujeito_id=any($1::uuid[]) and ${portraitsOnly?"tipo='retrato' and ":""}pronta and publica order by criada_em,id`,[ids])).rows);
 const items=rows.filter(item=>requested.has(item.sujeito_id)&&item.pronta&&item.publica&&kinds.includes(item.tipo)&&(!portraitsOnly||item.tipo==='retrato'));
 if(!items.length)return {};
 const identityIds=[...new Set(items.filter(item=>identityMediaKind(item.tipo)).map(item=>item.sujeito_id))];
 const portfolioItems=items.filter(item=>!identityMediaKind(item.tipo));
 const [identityEligible,activityEligible]=await Promise.all([
  identityIds.length?withTransaction(sql=>publicIdentitySubjects(sql,identityIds)):Promise.resolve(new Set<string>()),
  activityMediaSubjects(portfolioItems),
 ]);
 const result:Record<string,ProfileMedia[]>={};
 for(const item of items)if((identityMediaKind(item.tipo)?identityEligible:activityEligible).has(item.sujeito_id)){
  const {id,tipo,descricao,publica,pronta}=item;
  (result[item.sujeito_id]??=[]).push({id,tipo,descricao,publica,pronta});
 }
 return result;
}

async function activityMediaSubjects(items:(ProfileMedia&{sujeito_id:string})[]):Promise<Set<string>> {
 if(!items.length)return new Set();
 // Same subject/project predicate as publicActivities.byPublisher (the byte gate).
 // Do not substitute legacy organization IDs or infer eligibility from name/links.
 const candidates=await withTransaction(async sql=>(await sql.query<{id:string;sujeito_id:string}>(
  `select a.id,s.id as sujeito_id from public.sujeitos_publicadores s
   join public.atividades a on (a.sujeito_id=s.id or exists(
    select 1 from public.projetos p join public.sujeitos_publicadores ps on ps.id=p.sujeito_id
    where p.id=a.projeto_id and p.sujeito_id=s.id and ps.estado in ('pendente','ativo')
     and a.projeto_aprovacao='aprovada' and a.projeto_versao_aprovada=a.numero_versao_publicada))
   where s.id=any($1::uuid[]) and a.versao_publicada is not null`,[[...new Set(items.map(item=>item.sujeito_id))]])).rows);
 const activities=await publicActivities.byIds([...new Set(candidates.map(item=>item.id))]);
 const authorizedActivityIds=new Set(activities.map(activity=>activity.id));
 return new Set(candidates.filter(candidate=>authorizedActivityIds.has(candidate.id)).map(candidate=>candidate.sujeito_id));
}

/** Public portfolio material stays attached to its presence, never inferred as activity evidence. */
export async function publicPortfolioMedia(subjectIds:string[]):Promise<Record<string,ProfileMedia[]>> {
 return publicMedia(subjectIds,false);
}

export async function publicPortraits(subjectIds:string[]):Promise<Record<string,ProfileMedia>> {
 const media=await publicMedia(subjectIds,true);
 return Object.fromEntries(Object.entries(media).map(([subjectId,items])=>[subjectId,items[items.length-1]]));
}

/** Resolve the same stored identity alias as /perfil; this grants no media authority. */
export async function publicMediaSubjectIds(publisherIds:string[]):Promise<Record<string,string>> {
 const ids=[...new Set(publisherIds.filter(uuid))];
 if(!ids.length)return {};
 const rows=await withTransaction(async sql=>(await sql.query<{id:string;organizacao_legada_id:string|null}>(
  'select id,organizacao_legada_id from public.sujeitos_publicadores where id=any($1::uuid[]) or organizacao_legada_id=any($1::uuid[]) order by id',[ids])).rows);
 const result:Record<string,string>={};
 for(const id of ids){
  const match=rows.find(row=>row.id===id)??rows.find(row=>row.organizacao_legada_id===id);
  if(match&&uuid(match.id))result[id]=match.id;
 }
 return result;
}
