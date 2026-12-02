import 'server-only';
import {withTransaction} from '../database.server';
import {createPublicQueries} from '../queries/public.server';
import {projectRelations,relationSources,type RelationContext} from './relations';

export async function publicTerritorialRelations(context:RelationContext) {
 const sourceIds=relationSources(context);
 if(!sourceIds.length)return [];
 return withTransaction(async sql=>{
  const activities=await createPublicQueries({transaction:operation=>operation(sql)}).byIds(sourceIds);
  if(!activities.length)return [];
  const {rows}=await sql.query<{id:string;nome_publico:string}>(`
   select s.id,s.nome_publico from public.sujeitos_publicadores s
   left join public.organizacoes o on o.id=s.organizacao_legada_id
   where (
    (s.tipo='pessoa_fisica' and s.estado in ('pendente','ativo')) or
    (s.tipo='coletivo_informal' and s.estado='ativo') or
    (s.tipo='organizacao' and s.estado='ativo' and o.estado_validacao='validada')
   ) and (
    exists(select 1 from public.atividades a where a.id=any($1::uuid[]) and a.sujeito_id=s.id) or
    exists(select 1 from public.registros_autorais r where r.atividade_id=any($1::uuid[]) and r.sujeito_id=s.id and r.publica)
   )`,[activities.map(activity=>activity.id)]);
  return projectRelations(context,activities,new Map(rows.map(row=>[row.id,row.nome_publico])));
 });
}
