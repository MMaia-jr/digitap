import 'server-only';
import {createHash} from 'node:crypto';
import {withTransaction,type Sql,type Transaction} from '../database.server';
import type {PublicPublisher} from '../activities/publication';
import {ActivityError} from '../activities/domain';
import {uuid} from '../activities/publication';
import {parseMemory,type MemoryContent,type MemoryKind} from './domain';
export type MemoryRow={id:string;versao:number;sujeito_id:string;titulo:string;texto:string;natureza:MemoryKind;qualificacao:string;inicio:string|null;fim:string|null;precisao:string;fontes:MemoryContent['sources'];limites:string;publica:boolean;registrada_em:string|Date;nome_publico:string;tipo?:PublicPublisher['tipo'];pedido_id?:string;conteudo_sha256?:string};
export type MemoryView=MemoryContent&{id:string;version:number;subjectId:string;publisherName:string;publisherType?:PublicPublisher['tipo'];createdAt:string;projects:{id:string;title:string}[]};
export const latestMemory=`with latest as (select distinct on(id) * from public.registros_memoria order by id,versao desc)`;
export async function memoryView(sql:Sql,row:MemoryRow,suppliedProjects?:{id:string;title:string}[]):Promise<MemoryView>{
 const projects=suppliedProjects??(await sql.query<{id:string;title:string}>(`select p.id,p.titulo as title from public.contextos_memoria c join public.projetos p on p.id=c.projeto_id and p.sujeito_id=c.sujeito_id where c.registro_id=$1 and c.versao=$2 order by p.titulo,p.id`,[row.id,row.versao])).rows;
 const content=parseMemory({title:row.titulo,text:row.texto,kind:row.natureza,qualification:row.qualificacao,start:row.inicio,end:row.fim,precision:row.precisao,sources:row.fontes,limits:row.limites,public:row.publica,projectIds:projects.map(p=>p.id)});
 if(createHash('sha256').update(JSON.stringify(content)).digest('hex')!==row.conteudo_sha256)throw new ActivityError(409,'Memória inconsistente.');
 return {...content,id:row.id,version:row.versao,subjectId:row.sujeito_id,publisherName:row.nome_publico,publisherType:row.tipo,createdAt:new Date(row.registrada_em).toISOString(),projects};
}
export async function memoryViews(sql:Sql,rows:MemoryRow[]):Promise<MemoryView[]>{
 if(!rows.length)return [];
 const contexts=(await sql.query<{registro_id:string;versao:number;id:string;title:string}>(`select c.registro_id,c.versao,p.id,p.titulo as title from public.contextos_memoria c join jsonb_to_recordset($1::jsonb) as k(id uuid,versao integer) on c.registro_id=k.id and c.versao=k.versao join public.projetos p on p.id=c.projeto_id and p.sujeito_id=c.sujeito_id order by c.registro_id,p.titulo,p.id`,[JSON.stringify(rows.map(r=>({id:r.id,versao:r.versao})))])).rows;
 const result:MemoryView[]=[];
 for(const row of rows){try{result.push(await memoryView(sql,row,contexts.filter(c=>c.registro_id===row.id&&c.versao===row.versao).map(c=>({id:c.id,title:c.title}))));}catch(error){if(!(error instanceof ActivityError&&[409,422].includes(error.status)))throw error;}}
 return result;
}
export function createPublicMemory(transaction:Transaction=withTransaction){
 const service={
  async list(scope:{subjectId?:string;projectId?:string;id?:string;search?:string}={}):Promise<MemoryView[]>{
   for(const value of [scope.subjectId,scope.projectId,scope.id])if(value!==undefined&&!uuid(value))throw new ActivityError(404,'Memória não encontrada.');
   return transaction(async sql=>{
    const rows=(await sql.query<MemoryRow>(`${latestMemory}
      select m.*,s.nome_publico,s.tipo from latest m join public.sujeitos_publicadores s on s.id=m.sujeito_id
      left join public.organizacoes o on o.id=s.organizacao_legada_id
      where m.publica and s.estado in ('pendente','ativo')
       and (s.tipo='pessoa_fisica' or (s.estado='ativo' and (s.tipo<>'organizacao' or o.estado_validacao='validada')))
       and ($1::uuid is null or m.sujeito_id=$1) and ($2::uuid is null or exists(select 1 from public.contextos_memoria c where c.registro_id=m.id and c.versao=m.versao and c.projeto_id=$2))
       and ($3::uuid is null or m.id=$3)
       and ($4::text='' or position(lower($4) in lower(m.titulo||' '||m.texto||' '||m.fontes::text))>0)
      order by m.registrada_em desc,m.id limit 100`,[scope.subjectId??null,scope.projectId??null,scope.id??null,(scope.search??'').trim().slice(0,160)])).rows;
    return memoryViews(sql,rows);
   });
  },
  async subjects(ids:string[]):Promise<Set<string>>{
   if(!ids.length)return new Set();if(ids.some(id=>!uuid(id)))throw new ActivityError(404,'Presença indisponível.');
   return transaction(async sql=>{
    const rows=(await sql.query<MemoryRow>(`${latestMemory} select m.*,s.nome_publico,s.tipo from latest m
     join public.sujeitos_publicadores s on s.id=m.sujeito_id left join public.organizacoes o on o.id=s.organizacao_legada_id
     where m.sujeito_id=any($1::uuid[]) and m.publica and s.estado in ('pendente','ativo')
      and (s.tipo='pessoa_fisica' or (s.estado='ativo' and (s.tipo<>'organizacao' or o.estado_validacao='validada')))`,[[...new Set(ids)]])).rows;
    return new Set((await memoryViews(sql,rows)).map(r=>r.subjectId));
   });
  },
  async get(id:string):Promise<MemoryView>{const records=await service.list({id});if(!records[0])throw new ActivityError(404,'Memória não encontrada.');return records[0];},
 };
 return service;
}
export const publicMemory=createPublicMemory();
