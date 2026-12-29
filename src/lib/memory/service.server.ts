import 'server-only';
import {randomUUID,createHash} from 'node:crypto';
import {withTransaction,type Transaction} from '../database.server';
import {profileUser,ownedProfile} from '../queries/profiles.server';
import {ActivityError} from '../activities/domain';
import {uuid} from '../activities/publication';
import {parseMemory,privateActivitySourceId} from './domain';
import {latestMemory,memoryView,memoryViews,type MemoryRow} from './read.server';
type User={id:string;email_confirmed_at?:string|null};
export function createMemoryService(options:{transaction?:Transaction;actor?:()=>Promise<User|null>}={}){
 const tx=options.transaction??withTransaction,actor=options.actor??profileUser;
 async function user(){const u=await actor();if(!u?.email_confirmed_at)throw new ActivityError(401,'Entre com sua conta confirmada.');return u;}
 return {
  async own(subjectId:string){
   const u=await user();if(!uuid(subjectId))throw new ActivityError(404,'Memória não encontrada.');
   return tx(async sql=>{
    if(!await ownedProfile(sql,u.id,subjectId))throw new ActivityError(404,'Presença indisponível.');
    const rows=(await sql.query<MemoryRow>(`${latestMemory} select m.*,s.nome_publico from latest m join public.sujeitos_publicadores s on s.id=m.sujeito_id where m.sujeito_id=$1 order by m.registrada_em desc,m.id limit 100`,[subjectId])).rows;
    return memoryViews(sql,rows);
   });
  },
  async history(id:string){const u=await user();if(!uuid(id))throw new ActivityError(404,'Memória não encontrada.');return tx(async sql=>{
   const rows=(await sql.query<MemoryRow&{registrado_por_nome:string|null}>(`select m.*,s.nome_publico,(select ps.nome_publico from public.pessoas_fisicas pf join public.sujeitos_publicadores ps on ps.id=pf.sujeito_id where pf.conta_id=m.conta_id limit 1) as registrado_por_nome from public.registros_memoria m join public.sujeitos_publicadores s on s.id=m.sujeito_id where m.id=$1 order by m.versao desc`,[id])).rows;
   if(!rows.length||!await ownedProfile(sql,u.id,rows[0].sujeito_id))throw new ActivityError(404,'Memória não encontrada.');
   return (await memoryViews(sql,rows)).map(view=>({...view,recordedBy:rows.find(row=>row.id===view.id&&row.versao===view.version)?.registrado_por_nome??'Conta autora registrada'}));
  });},
  async save(input:{id?:string;subjectId:string;expectedVersion:number;requestId:string;content:unknown}){
   const u=await user();if(!uuid(input.subjectId)||!uuid(input.requestId)||(input.id!==undefined&&!uuid(input.id))||!Number.isSafeInteger(input.expectedVersion)||input.expectedVersion<0||input.expectedVersion>=2147483646)throw new ActivityError(422,'Confira a versão e a presença.');
   const content=parseMemory(input.content),hash=createHash('sha256').update(JSON.stringify(content)).digest('hex'),id=input.id??randomUUID();
   return tx(async sql=>{
    const owner=await ownedProfile(sql,u.id,input.subjectId,true);if(!owner)throw new ActivityError(404,'Presença indisponível.');
    if(content.public&&!owner.pode_publicar_relato)throw new ActivityError(403,'Esta presença não pode publicar sua memória.');
    await sql.query('select pg_advisory_xact_lock(hashtextextended($1,0))',[input.id??input.requestId]);
    const repeated=(await sql.query<MemoryRow>('select m.*,s.nome_publico from public.registros_memoria m join public.sujeitos_publicadores s on s.id=m.sujeito_id where m.pedido_id=$1',[input.requestId])).rows[0];
    if(repeated){if(repeated.sujeito_id!==owner.id||repeated.conteudo_sha256!==hash||repeated.versao!==input.expectedVersion+1||(input.id!==undefined&&repeated.id!==input.id))throw new ActivityError(409,'Pedido já utilizado com outro conteúdo.');return {...await memoryView(sql,repeated),repeated:true};}
    const current=(await sql.query<MemoryRow>('select * from public.registros_memoria where id=$1 order by versao desc limit 1',[id])).rows[0];
    if(current&&current.sujeito_id!==owner.id)throw new ActivityError(404,'Memória não encontrada.');
    const activityIds=[...new Set(content.sources.map(item=>privateActivitySourceId(item.url)).filter(id=>id!==null))];
    const previousActivityIds=current?.fontes.map(item=>privateActivitySourceId(item.url)).filter(id=>id!==null)??[];
    if(previousActivityIds.some(id=>!activityIds.includes(id)))throw new ActivityError(422,'Preserve a referência ao registro de origem ao editar esta memória.');
    if(activityIds.length){
     const records=await sql.query<{id:string}>(`select a.id from public.atividades a
      join public.registros_realizacao r on r.atividade_id=a.id
      where a.id=any($1::uuid[]) and a.sujeito_id=$2 and a.criada_por_conta_id=$3
      and a.organizacao_id is null for share of a,r`,[activityIds,owner.id,owner.conta_id]);
     if(records.rows.length!==activityIds.length)throw new ActivityError(404,'Registro de origem indisponível.');
    }
    if((current?.versao??0)!==input.expectedVersion)throw new ActivityError(409,'A memória mudou. Reabra a versão atual antes de corrigir.');
    if(content.projectIds.length){
     const projects=(await sql.query<{id:string}>('select id from public.projetos where id=any($1::uuid[]) and sujeito_id=$2 for share',[content.projectIds,owner.id])).rows;
     if(projects.length!==content.projectIds.length)throw new ActivityError(403,'Um contexto não pertence à curadoria desta presença.');
    }
    const v=input.expectedVersion+1;
    const row=(await sql.query<MemoryRow>(`insert into public.registros_memoria(id,versao,sujeito_id,conta_id,pedido_id,titulo,texto,natureza,qualificacao,inicio,fim,precisao,fontes,limites,publica,conteudo_sha256)
      values($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13::jsonb,$14,$15,$16) returning *`,[id,v,owner.id,owner.conta_id,input.requestId,content.title,content.text,content.kind,content.qualification,content.start,content.end,content.precision,JSON.stringify(content.sources),content.limits,content.public,hash])).rows[0];
    if(content.projectIds.length)await sql.query('insert into public.contextos_memoria(registro_id,versao,sujeito_id,projeto_id) select $1,$2,$3,unnest($4::uuid[])',[id,v,owner.id,content.projectIds]);
    return {...await memoryView(sql,{...row,nome_publico:owner.nome_publico}),repeated:false};
   });
  },
 };
}
export const memory=createMemoryService();
