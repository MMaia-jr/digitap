import 'server-only';
import {createPublicMemory} from '../memory/read.server';
import {withTransaction} from '../database.server';
import {createPublicQueries} from './public.server';
import {uuid} from '../activities/publication';
import {ActivityError} from '../activities/domain';

export async function publicInitiative(id:string) {
 if(!uuid(id)) throw new ActivityError(404,'Iniciativa não encontrada.');
 return withTransaction(async sql=>{
  const row=(await sql.query<{id:string;sujeito_id:string;nome_publico:string;tipo:string;titulo:string;descricao:string;ano:number}>(`
   select p.id,p.sujeito_id,p.titulo,p.descricao,p.ano,s.nome_publico,s.tipo from public.projetos p
   join public.sujeitos_publicadores s on s.id=p.sujeito_id
   where p.id=$1 and s.estado in ('pendente','ativo')`,[id])).rows[0];
  if(!row)throw new ActivityError(404,'Iniciativa não encontrada.');
  const {sujeito_id,nome_publico,tipo,...project}=row;
  const activities=await createPublicQueries({transaction:operation=>operation(sql)}).byPublisher(sujeito_id,id);
  const memories=await createPublicMemory(operation=>operation(sql)).list({projectId:id});
  if(!activities.length&&!memories.length)throw new ActivityError(404,'Iniciativa não encontrada.');
  const needs=(await sql.query<{id:string;descricao:string;condicoes:string}>(`
   select id,descricao,condicoes from public.necessidades_projeto
   where projeto_id=$1 and visibilidade='visivel' and estado='aberta' order by criada_em,id`,[id])).rows;
  return {project:{...project,activities},subject:{id:sujeito_id,nome_publico,tipo},needs,memories};
 });
}


export async function publicInitiativeLinks(activityIds:string[]) {
 if(!activityIds.length)return [];
 return withTransaction(async sql=>(await sql.query<{id:string;titulo:string}>(`
  select distinct p.id,p.titulo from public.projetos p
  join public.atividades a on a.projeto_id=p.id
  where a.id=any($1::uuid[])
    and (a.sujeito_id=p.sujeito_id or
      (a.projeto_aprovacao='aprovada' and a.projeto_versao_aprovada=a.numero_versao_publicada))
    and exists(
   select 1 from public.sujeitos_publicadores s where s.id=p.sujeito_id and s.estado in ('pendente','ativo'))
  order by p.titulo,p.id`,[activityIds])).rows);
}
