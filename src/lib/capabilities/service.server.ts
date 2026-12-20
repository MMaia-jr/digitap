import 'server-only';
import {isDemonstrationSubject} from '../territory/demonstration';
import {createPublicMemory} from '../memory/read.server';
import {parseMemoryOrigin,type MemoryOrigin} from '../cooperation/origin';
import { createHash } from 'node:crypto';
import { ActivityError } from '../activities/domain';
import { createPublicQueries } from '../queries/public.server';
import { createPublicRecords } from '../queries/records.server';
import { ownedProfile } from '../queries/profiles.server';
import { ownedProject } from '../queries/collaboration.server';
import { withTransaction, type Sql, type Transaction } from '../database.server';
import { capabilityCategories, findCapabilityMatches, type CapabilityCategory } from './matching';
import { publicPublisher, uuid } from '../activities/publication';
import { adminClient } from '../supabase/admin.server';
import { userClient } from '../supabase/server';
import { createGateway } from '../auth/gateway.server';

export class E4Error extends Error { constructor(readonly status:number,message:string){super(message);} }
type User={id:string;email_confirmed_at?:string|null};
type Options={transaction?:Transaction;verifyUser?:()=>Promise<User|null>};
type CapabilityRow={id:string;sujeito_id:string;nome_publico:string;tipo:string;descricao:string;categoria:CapabilityCategory;condicoes:string;visibilidade:string;estado:string;versao:number;criada_em:Date|string;atualizada_em:Date|string};
type NeedRow={id:string;projeto_id:string;titulo:string;nome_publico:string;sujeito_id:string;descricao:string;categorias:CapabilityCategory[];condicoes:string;visibilidade:string;estado:string;versao:number;criada_em:Date|string;atualizada_em:Date|string};
type ActivityNeedRow={id:string;atividade_id:string;sujeito_id:string;descricao:string;categorias:CapabilityCategory[];condicoes:string;visibilidade:string;estado:string;versao:number;criada_em:string;atualizada_em:string};
type ActivityNeed={id:string;atividade_id:string;descricao:string;categorias:CapabilityCategory[];condicoes:string;visibilidade:'privada'|'visivel';estado:'aberta'|'encerrada';versao:number;criada_em:string;atualizada_em:string};
type ContextCapability={recordType:'capability';recordId:string;subjectId:string;source:'capacidades';attribution:'subject_owner';authorizedScope:'titular'|'publico_e_titular';version:number;state:string;visibility:string;createdAt:string;updatedAt:string;description:string;category:CapabilityCategory;conditions:string};
type ContextProject={recordType:'project';projectId:string;ownerSubjectId:string;source:'projetos';access:'owner'|'colaboracao_ativa';authorizedScope:'titular_do_projeto'|'vinculo_colaboracao';title:string;description:string;year:number};
type ContextNeed={recordType:'need';recordId:string;projectId:string;ownerSubjectId:string;source:'necessidades_projeto';attribution:'project_owner';authorizedScope:'titular_do_projeto'|'publico';version:number;state:string;visibility:string;createdAt:string;updatedAt:string;description:string;categories:CapabilityCategory[];conditions:string};
type ContextRealization={recordType:'realization';recordId:string;activityId:string;subjectId:string;source:'registros_realizacao';attribution:'subject_owner';authorizedScope:'publico';version:number;state:string;visibility:'publica';publishedAt:string;realizationDate:string;description:string;sourceDeclaration:string;certainty:'declaracao_publicada_nao_verificada'|'contestacao_registrada_nao_verificada'};
type AuthenticatedE4Context={subjectId:string;capabilities:ContextCapability[];projects:ContextProject[];needs:ContextNeed[];realizations:ContextRealization[];matches:ReturnType<typeof findCapabilityMatches>};
const C=`c.id,c.sujeito_id,s.nome_publico,s.tipo,c.descricao,c.categoria,c.condicoes,c.visibilidade,c.estado,c.versao,c.criada_em,c.atualizada_em`;
type OriginColumns={origem_atividade_id:string|null;origem_sequencia:number|null};
const readOrigin=(row:OriginColumns)=>parseMemoryOrigin({activityId:row.origem_atividade_id,sequence:row.origem_sequencia})??null;

async function requireRealization(sql:Sql,origin:MemoryOrigin,subjectId:string,accountId:string){
 const event=(await sql.query<{created_at:Date}>(
  `select created_at from public.cooperation_events
   where activity_id=$1 and provider_id=$2 and subject_id=$2 and sequence=$3
    and account_id=$4 and kind='realizacao'`,[origin.activityId,subjectId,origin.sequence,accountId])).rows[0];
 if(!event)throw new E4Error(404,'Realização própria indisponível para esta presença.');
 return instant(event.created_at);
}
const N=`n.id,n.projeto_id,p.titulo,s.nome_publico,p.sujeito_id,n.descricao,n.categorias,n.condicoes,n.visibilidade,n.estado,n.versao,n.criada_em,n.atualizada_em`;
async function activeContextProjects(sql:Sql,subjectId:string){
 return (await sql.query<{id:string;sujeito_id:string;titulo:string;descricao:string;ano:number}>(
  `select p.id,p.sujeito_id,p.titulo,p.descricao,p.ano from public.projetos p
   join public.vinculos_colaboracao v on v.projeto_id=p.id
   join public.sujeitos_publicadores s on s.id=p.sujeito_id
   where v.sujeito_id=$1 and v.status='ativo' and s.estado in ('pendente','ativo')
   order by p.ano desc,p.titulo,p.id for share of v,p,s`,[subjectId],
 )).rows;
}
const cleanText=(v:unknown,max:number,min=0,multiline=false)=>{
 if(typeof v!=='string')throw new E4Error(422,'Confira os dados informados.');
 const text=(multiline?v.replace(/\r\n?/g,'\n'):v).trim().normalize('NFC');
 const prohibited=multiline?/[<>\u0000-\u0009\u000b-\u001f\u007f]/:/[<>\u0000-\u001f\u007f]/;
 if(text.length<min||text.length>max||prohibited.test(text))throw new E4Error(422,'Confira os dados informados.');
 return text;
};
const ver=(v:unknown)=>{if(!Number.isSafeInteger(v)||Number(v)<1)throw new E4Error(422,'Versão inválida.');return Number(v);};
const cat=(v:unknown)=>{if(typeof v!=='string'||!capabilityCategories.includes(v as CapabilityCategory))throw new E4Error(422,'Selecione uma categoria válida.');return v as CapabilityCategory;};
const cats=(v:unknown)=>{if(!Array.isArray(v)||v.length<1||v.length>9)throw new E4Error(422,'Selecione ao menos uma categoria.');const a=v.map(cat);if(new Set(a).size!==a.length)throw new E4Error(422,'Remova categorias repetidas.');return a;};
const idOf=(v:unknown)=>{if(!uuid(v))throw new E4Error(404,'Registro não encontrado.');return String(v).toLowerCase();};
const instant=(value:Date|string)=>value instanceof Date?value.toISOString():new Date(value).toISOString();
function fail(error:unknown):never{if(error instanceof E4Error)throw error;if(error instanceof ActivityError)throw new E4Error(error.status,error.message);throw new E4Error(503,'Serviço indisponível. Tente novamente.');}
export function createE4Service(options:Options={}){
 const tx=options.transaction??withTransaction;
 async function user(){try{const current=await(options.verifyUser??(async()=>createGateway(await userClient(),adminClient,()=>{}).currentUser()))();if(!current?.id)throw new E4Error(401,'Entre na sua conta para continuar.');if(!current.email_confirmed_at)throw new E4Error(403,'Confirme seu e-mail para continuar.');return current;}catch(e){fail(e);}}
 async function subject(sql:Sql,uid:string,sid:string,write=false){const owner=await ownedProfile(sql,uid,sid,write);if(!owner)throw new E4Error(403,'Você não tem autorização para este sujeito.');return owner;}
 async function publicSubjects(candidates:string[],transaction=tx){
  const ids=[...new Set(candidates)];
  if(!ids.length)return new Set<string>();
  return transaction(async sql=>{
   const links=(await sql.query<{sujeito_id:string;atividade_id:string}>(`
    select a.sujeito_id,a.id as atividade_id from public.atividades a
    where a.sujeito_id=any($1::uuid[]) and a.versao_publicada is not null
    union
    select p.sujeito_id,a.id from public.atividades a
    join public.projetos p on p.id=a.projeto_id
    join public.sujeitos_publicadores s on s.id=p.sujeito_id
    where p.sujeito_id=any($1::uuid[]) and s.estado in ('pendente','ativo')
      and a.projeto_aprovacao='aprovada' and a.projeto_versao_aprovada=a.numero_versao_publicada
    union
    select r.sujeito_id,r.atividade_id from public.registros_autorais r
    join public.sujeitos_publicadores s on s.id=r.sujeito_id
    left join public.organizacoes o on o.id=s.organizacao_legada_id
    where r.sujeito_id=any($1::uuid[]) and r.publica and s.estado in ('pendente','ativo')
      and (s.tipo='pessoa_fisica' or (s.estado='ativo' and (s.tipo<>'organizacao' or o.estado_validacao='validada')))
   `,[ids])).rows;
   const sources=await createPublicQueries({transaction:operation=>operation(sql)}).byIds([...new Set(links.map(link=>link.atividade_id))]);
   const visible=new Set(sources.map(activity=>activity.id));
   const subjects=new Set(links.filter(link=>visible.has(link.atividade_id)).map(link=>link.sujeito_id));
   const missing=ids.filter(id=>!subjects.has(id));
   for(const id of await createPublicMemory(operation=>operation(sql)).subjects(missing))subjects.add(id);
   return subjects;
  });
 }
 async function eligible(sid:string){if(!(await publicSubjects([sid])).has(sid))throw new E4Error(403,'Este sujeito ainda não atende aos critérios atuais de apresentação pública.');}
 async function ownedActivity(sql:Sql,uid:string,activityId:string,write=false){
  const row=(await sql.query<{id:string;sujeito_id:string|null;criada_por_conta_id:string;organizacao_id:string|null}>(`select id,sujeito_id,criada_por_conta_id,organizacao_id from public.atividades where id=$1${write?' for update':''}`,[activityId])).rows[0];
  if(!row||!row.sujeito_id||row.organizacao_id!==null)throw new E4Error(404,'Atividade não encontrada.');
  const owner=await subject(sql,uid,row.sujeito_id,write);
  if(owner.conta_id!==row.criada_por_conta_id)throw new E4Error(404,'Atividade não encontrada.');
  return {row,owner};
 }
 async function requirePublicActivity(sql:Sql,activityId:string,subjectId:string){
  try{const snapshot=await createPublicQueries({transaction:async operation=>operation(sql)}).get(activityId),publisher=publicPublisher(snapshot);if(publisher.id!==subjectId||publisher.tipo!=='pessoa_fisica')throw new E4Error(403,'A atividade não está publicamente elegível.');return snapshot;}
  catch(error){if(error instanceof E4Error)throw error;if(error instanceof ActivityError&&error.status>=500)throw new E4Error(503,'Serviço indisponível. Tente novamente.');throw new E4Error(403,'A atividade não está publicamente elegível.');}
 }
 return {
  async subjects(){const u=await user();return tx(async sql=>(await sql.query(`select s.id,s.nome_publico as name,s.tipo as type from public.sujeitos_publicadores s join public.vinculos_publicadores v on v.sujeito_id=s.id join public.contas_acesso c on c.id=v.conta_id where c.auth_user_id=$1 and c.situacao='ativa' and v.atual and v.situacao='ativo' and v.papel_vinculo='titular' and 'editar'=any(v.escopos) and s.estado in ('pendente','ativo') order by s.nome_publico,s.id`,[u.id])).rows);},
  async publicCapabilities(sid:string){
   const subjectId=idOf(sid);
   return tx(async sql=>{
    if(!(await publicSubjects([subjectId],fn=>fn(sql))).has(subjectId))return [];
    return (await sql.query<{id:string;descricao:string;condicoes:string}>(
     `select id,descricao,condicoes from public.capacidades
      where sujeito_id=$1 and visibilidade='publica' and estado='ativa' order by atualizada_em desc,id`,[subjectId])).rows;
   });
  },
  async listCapabilities(sid:string){
   const u=await user(),id=idOf(sid);
   return tx(async sql=>{
    const owner=await subject(sql,u.id,id);
    const rows=(await sql.query<CapabilityRow&OriginColumns>(
     `select ${C},case when e.account_id=$2 then c.origem_atividade_id end as origem_atividade_id,
       case when e.account_id=$2 then c.origem_sequencia end as origem_sequencia
      from public.capacidades c join public.sujeitos_publicadores s on s.id=c.sujeito_id
      left join public.cooperation_events e on e.activity_id=c.origem_atividade_id and e.provider_id=c.sujeito_id and e.sequence=c.origem_sequencia
       and e.kind='realizacao' and e.subject_id=c.sujeito_id
      where c.sujeito_id=$1 order by c.atualizada_em desc,c.id`,[id,owner.conta_id])).rows;
    return rows.map(r=>({id:r.id,subject_id:r.sujeito_id,description:r.descricao,category:r.categoria,
     conditions:r.condicoes,visibility:r.visibilidade as 'privada'|'publica',status:r.estado,version:r.versao,origin:readOrigin(r)}));
   });
  },
  async realizationOrigin(sid:string,input:unknown){
   const u=await user(),id=idOf(sid),origin=parseMemoryOrigin(input);
   if(!origin)throw new E4Error(404,'Realização indisponível.');
   return tx(async sql=>{
    const owner=await subject(sql,u.id,id);
    return {origin,created:await requireRealization(sql,origin,id,owner.conta_id)};
   });
  },
  async context(subjectId:string):Promise<AuthenticatedE4Context>{
   const u=await user(),sid=idOf(subjectId);
   return tx(async sql=>{
    const owner=await subject(sql,u.id,sid,true);
    const capabilities=(await sql.query<CapabilityRow>(`select ${C} from public.capacidades c join public.sujeitos_publicadores s on s.id=c.sujeito_id where c.sujeito_id=$1 order by c.atualizada_em desc,c.id`,[sid])).rows.map(row=>({
     recordType:'capability' as const,recordId:row.id,subjectId:row.sujeito_id,source:'capacidades' as const,attribution:'subject_owner' as const,
     authorizedScope:row.visibilidade==='publica'?'publico_e_titular' as const:'titular' as const,version:row.versao,state:row.estado,visibility:row.visibilidade,
     createdAt:instant(row.criada_em),updatedAt:instant(row.atualizada_em),description:row.descricao,category:row.categoria,conditions:row.condicoes,
    }));
    const owned=owner.tipo==='pessoa_fisica'?[]:(await sql.query<{id:string;sujeito_id:string;titulo:string;descricao:string;ano:number}>(`select p.id,p.sujeito_id,p.titulo,p.descricao,p.ano from public.projetos p where p.sujeito_id=$1 order by p.ano desc,p.criado_em desc for share of p`,[sid])).rows;
    const collaborations=owner.tipo==='pessoa_fisica'?await activeContextProjects(sql,sid):[];
    const projects:ContextProject[]=[
     ...owned.map(row=>({recordType:'project' as const,projectId:row.id,ownerSubjectId:row.sujeito_id,source:'projetos' as const,access:'owner' as const,authorizedScope:'titular_do_projeto' as const,title:row.titulo,description:row.descricao,year:row.ano})),
     ...collaborations.filter(row=>!owned.some(project=>project.id===row.id)).map(row=>({recordType:'project' as const,projectId:row.id,ownerSubjectId:row.sujeito_id,source:'projetos' as const,access:'colaboracao_ativa' as const,authorizedScope:'vinculo_colaboracao' as const,title:row.titulo,description:row.descricao,year:row.ano})),
    ];
    const needs:ContextNeed[]=[];
    if(owned.length){
     const rows=(await sql.query<NeedRow>(`select ${N} from public.necessidades_projeto n join public.projetos p on p.id=n.projeto_id join public.sujeitos_publicadores s on s.id=p.sujeito_id where n.projeto_id=any($1::uuid[]) order by n.atualizada_em desc,n.id`,[owned.map(row=>row.id)])).rows;
     needs.push(...rows.map(row=>({recordType:'need' as const,recordId:row.id,projectId:row.projeto_id,ownerSubjectId:row.sujeito_id,source:'necessidades_projeto' as const,attribution:'project_owner' as const,authorizedScope:'titular_do_projeto' as const,version:row.versao,state:row.estado,visibility:row.visibilidade,createdAt:instant(row.criada_em),updatedAt:instant(row.atualizada_em),description:row.descricao,categories:row.categorias,conditions:row.condicoes})));
    }
    const eligibleRelatedProjectIds:string[]=[];
    const publicQueries=createPublicQueries({transaction:operation=>operation(sql)});
    for(const project of collaborations){
     if((await publicQueries.byPublisher(project.sujeito_id)).length)eligibleRelatedProjectIds.push(project.id);
    }
    if(eligibleRelatedProjectIds.length){
     const rows=(await sql.query<NeedRow>(`select ${N} from public.necessidades_projeto n join public.projetos p on p.id=n.projeto_id join public.sujeitos_publicadores s on s.id=p.sujeito_id where n.projeto_id=any($1::uuid[]) and n.visibilidade='visivel' and n.estado='aberta' order by n.atualizada_em desc,n.id`,[eligibleRelatedProjectIds])).rows;
     needs.push(...rows.map(row=>({recordType:'need' as const,recordId:row.id,projectId:row.projeto_id,ownerSubjectId:row.sujeito_id,source:'necessidades_projeto' as const,attribution:'project_owner' as const,authorizedScope:'publico' as const,version:row.versao,state:row.estado,visibility:row.visibilidade,createdAt:instant(row.criada_em),updatedAt:instant(row.atualizada_em),description:row.descricao,categories:row.categorias,conditions:row.condicoes})));
    }
    const realizations:ContextRealization[]=[];
    const ownPublicActivities=await publicQueries.byPublisher(sid),publicRecordQueries=createPublicRecords({transaction:operation=>operation(sql)});
    for(const activity of ownPublicActivities){
     try{
      const record=await publicRecordQueries.get(activity.id);
      realizations.push({recordType:'realization',recordId:record.id,activityId:record.atividade_id,subjectId:sid,source:'registros_realizacao',attribution:'subject_owner',authorizedScope:'publico',version:record.versao,state:record.estado_apuracao,visibility:'publica',publishedAt:record.publicada_em,realizationDate:record.data_realizacao,description:record.descricao_factual,sourceDeclaration:record.origem_informacao,certainty:record.estado_apuracao==='contestado'?'contestacao_registrada_nao_verificada':'declaracao_publicada_nao_verificada'});
     }catch(error){if(!(error instanceof ActivityError&&error.status===404))throw error;}
    }
    const matchCapabilities=capabilities.filter(row=>row.visibility==='publica').map(row=>({id:row.recordId,subjectId:row.subjectId,subjectName:owner.nome_publico,description:row.description,category:row.category,conditions:row.conditions,visibility:row.visibility,status:row.state,version:row.version,createdAt:row.createdAt,updatedAt:row.updatedAt}));
    const matchNeeds=needs.map(row=>({id:row.recordId,projectId:row.projectId,projectTitle:projects.find(project=>project.projectId===row.projectId)?.title,description:row.description,categories:row.categories,conditions:row.conditions,visibility:row.visibility,status:row.state,ownerSubjectId:row.ownerSubjectId,version:row.version,createdAt:row.createdAt,updatedAt:row.updatedAt}));
    return{subjectId:sid,capabilities,projects,needs,realizations,matches:findCapabilityMatches(matchCapabilities,matchNeeds)};
   });
  },
  async contextCollaborationsStillActive(context:AuthenticatedE4Context):Promise<boolean>{
   const expected=context.projects.filter(project=>project.access==='colaboracao_ativa');
   const u=await user();
   return tx(async sql=>{
    try { await subject(sql,u.id,context.subjectId,true); }
    catch(error) { if(error instanceof E4Error&&error.status===403)return false; throw error; }
    if(!expected.length)return true;
    const active=await activeContextProjects(sql,context.subjectId);
    return expected.every(project=>active.some(row=>row.id===project.projectId&&row.sujeito_id===project.ownerSubjectId));
   });
  },
  async createCapability(i:{subjectId:string;description:string;category:string;conditions?:string}){const u=await user(),sid=idOf(i.subjectId),d=cleanText(i.description,1000,3,true),k=cat(i.category),c=cleanText(i.conditions??'',1000,0,true);return tx(async sql=>{const o=await subject(sql,u.id,sid,true);const inserted=await sql.query<{id:string}>(`insert into public.capacidades(sujeito_id,criado_por_conta_id,descricao,categoria,condicoes) values($1,$2,$3,$4,$5) returning id`,[sid,o.conta_id,d,k,c]);const r=(await sql.query<CapabilityRow>(`select ${C} from public.capacidades c join public.sujeitos_publicadores s on s.id=c.sujeito_id where c.id=$1`,[inserted.rows[0].id])).rows[0];return{id:r.id,subject_id:r.sujeito_id,description:r.descricao,category:r.categoria,conditions:r.condicoes,visibility:r.visibilidade as 'privada'|'publica',status:r.estado,version:r.versao};});},
  async updateCapability(i:{id:string;expectedVersion:number;description:string;category:string;conditions?:string;visibility:'privada'|'publica';origin?:unknown}){
   const u=await user(),id=idOf(i.id),version=ver(i.expectedVersion),description=cleanText(i.description,1000,3,true);
   const category=cat(i.category),conditions=cleanText(i.conditions??'',1000,0,true);
   if(!['privada','publica'].includes(i.visibility))throw new E4Error(422,'Visibilidade inválida.');
   const origin=parseMemoryOrigin(i.origin);
   if(i.origin!==undefined&&i.origin!==null&&!origin)throw new E4Error(422,'Origem inválida.');
   return tx(async sql=>{
    const row=(await sql.query<{sujeito_id:string}>('select sujeito_id from public.capacidades where id=$1',[id])).rows[0];
    if(!row)throw new E4Error(404,'Capacidade não encontrada.');
    const owner=await subject(sql,u.id,row.sujeito_id,true);
    if(i.visibility==='publica'&&!(await publicSubjects([row.sujeito_id],fn=>fn(sql))).has(row.sujeito_id))
     throw new E4Error(403,'Este sujeito ainda não atende aos critérios atuais de apresentação pública.');
    if(origin)await requireRealization(sql,origin,row.sujeito_id,owner.conta_id);
    const changed=(await sql.query<CapabilityRow&OriginColumns>(
     `update public.capacidades set descricao=$3,categoria=$4,condicoes=$5,visibilidade=$6,versao=versao+1,atualizada_em=now(),
       origem_atividade_id=case when $8 then $9 else origem_atividade_id end,
       origem_sequencia=case when $8 then $10 else origem_sequencia end
      where id=$1 and sujeito_id=$2 and versao=$7 returning *`,
     [id,row.sujeito_id,description,category,conditions,i.visibility,version,i.origin!==undefined,origin?.activityId??null,origin?.sequence??null])).rows[0];
    if(!changed)throw new E4Error(409,'A capacidade mudou em outra sessão. Atualize antes de salvar.');
    return {id:changed.id,subject_id:changed.sujeito_id,description:changed.descricao,category:changed.categoria,
     conditions:changed.condicoes,visibility:i.visibility,status:changed.estado,version:changed.versao,...(i.origin!==undefined?{origin:origin??null}:{})};
   });
  },
  async archiveCapability(i:{id:string;expectedVersion:number}){const u=await user(),id=idOf(i.id),v=ver(i.expectedVersion);return tx(async sql=>{const r=(await sql.query<{sujeito_id:string}>(`select sujeito_id from public.capacidades where id=$1`,[id])).rows[0];if(!r)throw new E4Error(404,'Capacidade não encontrada.');await subject(sql,u.id,r.sujeito_id,true);const changed=await sql.query(`update public.capacidades set estado='arquivada',visibilidade='privada',versao=versao+1,atualizada_em=now() where id=$1 and sujeito_id=$2 and versao=$3 returning id`,[id,r.sujeito_id,v]);if(!changed.rowCount)throw new E4Error(409,'A capacidade mudou em outra sessão.');return{id,estado:'arquivada',visibilidade:'privada'};});},
  async listProjectNeeds(projectId:string){const u=await user(),pid=idOf(projectId);return tx(async sql=>{const{project}=await ownedProject(sql,u.id,pid);const needs=(await sql.query<NeedRow>(`select ${N} from public.necessidades_projeto n join public.projetos p on p.id=n.projeto_id join public.sujeitos_publicadores s on s.id=p.sujeito_id where n.projeto_id=$1 order by n.atualizada_em desc,n.id`,[pid])).rows;return{project,needs};});},
  async createNeed(i:{projectId:string;description:string;categories:unknown;conditions?:string}){const u=await user(),pid=idOf(i.projectId),d=cleanText(i.description,1000,3),ks=cats(i.categories),c=cleanText(i.conditions??'',1000);return tx(async sql=>{const{owner}=await ownedProject(sql,u.id,pid);const inserted=await sql.query<{id:string}>(`insert into public.necessidades_projeto(projeto_id,criado_por_conta_id,descricao,categorias,condicoes) values($1,$2,$3,$4,$5) returning id`,[pid,owner.conta_id,d,ks,c]);return(await sql.query<NeedRow>(`select ${N} from public.necessidades_projeto n join public.projetos p on p.id=n.projeto_id join public.sujeitos_publicadores s on s.id=p.sujeito_id where n.id=$1`,[inserted.rows[0].id])).rows[0];});},
  async updateNeed(i:{id:string;expectedVersion:number;description:string;categories:unknown;conditions?:string;visibility:'privada'|'visivel';state?:'aberta'|'encerrada'}){const u=await user(),id=idOf(i.id),v=ver(i.expectedVersion),d=cleanText(i.description,1000,3),ks=cats(i.categories),c=cleanText(i.conditions??'',1000);if(!['privada','visivel'].includes(i.visibility)||!['aberta','encerrada',undefined].includes(i.state))throw new E4Error(422,'Estado inválido.');const row=await tx(async sql=>{const r=(await sql.query<{projeto_id:string;sujeito_id:string}>(`select n.projeto_id,p.sujeito_id from public.necessidades_projeto n join public.projetos p on p.id=n.projeto_id where n.id=$1`,[id])).rows[0];if(!r)throw new E4Error(404,'Necessidade não encontrada.');await ownedProject(sql,u.id,r.projeto_id);return r;});if(i.visibility==='visivel')await eligible(row.sujeito_id);return tx(async sql=>{await ownedProject(sql,u.id,row.projeto_id);const changed=await sql.query<{id:string}>(`update public.necessidades_projeto set descricao=$3,categorias=$4,condicoes=$5,visibilidade=$6,estado=$7,versao=versao+1,atualizada_em=now() where id=$1 and projeto_id=$2 and versao=$8 returning id`,[id,row.projeto_id,d,ks,c,i.visibility,i.state??'aberta',v]);if(changed.rows[0])return(await sql.query<NeedRow>(`select ${N} from public.necessidades_projeto n join public.projetos p on p.id=n.projeto_id join public.sujeitos_publicadores s on s.id=p.sujeito_id where n.id=$1`,[id])).rows[0];if(!(await sql.query('select id from public.necessidades_projeto where id=$1 and projeto_id=$2',[id,row.projeto_id])).rows[0])throw new E4Error(404,'Necessidade não encontrada.');throw new E4Error(409,'A necessidade mudou em outra sessão. Atualize antes de salvar.');});},
  async closeNeed(i:{id:string;expectedVersion:number}){const u=await user(),id=idOf(i.id),v=ver(i.expectedVersion);return tx(async sql=>{const r=(await sql.query<{projeto_id:string}>(`select projeto_id from public.necessidades_projeto where id=$1`,[id])).rows[0];if(!r)throw new E4Error(404,'Necessidade não encontrada.');await ownedProject(sql,u.id,r.projeto_id);const changed=await sql.query(`update public.necessidades_projeto set estado='encerrada',visibilidade='privada',versao=versao+1,atualizada_em=now() where id=$1 and projeto_id=$2 and versao=$3 returning id`,[id,r.projeto_id,v]);if(!changed.rowCount)throw new E4Error(409,'A necessidade mudou em outra sessão.');return{id,estado:'encerrada',visibilidade:'privada'};});},
  async createActivityNeed(i:{activityId:string;description:string;categories:unknown;conditions?:string}):Promise<ActivityNeed>{const u=await user(),aid=idOf(i.activityId),d=cleanText(i.description,1000,3),ks=cats(i.categories),c=cleanText(i.conditions??'',1000);return tx(async sql=>{const{row,owner}=await ownedActivity(sql,u.id,aid,true);const inserted=await sql.query<{id:string}>(`insert into public.necessidades_projeto(projeto_id,atividade_id,criado_por_conta_id,descricao,categorias,condicoes) values(null,$1,$2,$3,$4,$5) returning id`,[aid,owner.conta_id,d,ks,c]);const result=(await sql.query<ActivityNeedRow>(`select n.id,n.atividade_id,a.sujeito_id,n.descricao,n.categorias,n.condicoes,n.visibilidade,n.estado,n.versao,n.criada_em,n.atualizada_em from public.necessidades_projeto n join public.atividades a on a.id=n.atividade_id where n.id=$1 and a.id=$2 and a.sujeito_id=$3`,[inserted.rows[0].id,row.id,row.sujeito_id])).rows[0];return result?{...result,visibilidade:result.visibilidade as ActivityNeed['visibilidade'],estado:result.estado as ActivityNeed['estado']}:{id:inserted.rows[0].id,atividade_id:aid,visibilidade:'privada',estado:'aberta',versao:1,descricao:d,categorias:ks,condicoes:c,criada_em:new Date().toISOString(),atualizada_em:new Date().toISOString()};});},
  async listActivityNeeds(activityId:string):Promise<{activity:{id:string};needs:ActivityNeed[]}>{const u=await user(),aid=idOf(activityId);return tx(async sql=>{const{row}=await ownedActivity(sql,u.id,aid);const needs=(await sql.query<ActivityNeedRow>(`select n.id,n.atividade_id,a.sujeito_id,n.descricao,n.categorias,n.condicoes,n.visibilidade,n.estado,n.versao,n.criada_em,n.atualizada_em from public.necessidades_projeto n join public.atividades a on a.id=n.atividade_id where n.atividade_id=$1 and a.sujeito_id=$2 order by n.atualizada_em desc,n.id`,[aid,row.sujeito_id])).rows;return{activity:{id:row.id},needs:needs.map(item=>({...item,visibilidade:item.visibilidade as ActivityNeed['visibilidade'],estado:item.estado as ActivityNeed['estado']}))};});},
  async updateActivityNeed(i:{id:string;expectedVersion:number;description:string;categories:unknown;conditions?:string;visibility:'privada'|'visivel';state?:'aberta'|'encerrada'}){const u=await user(),id=idOf(i.id),v=ver(i.expectedVersion),d=cleanText(i.description,1000,3),ks=cats(i.categories),c=cleanText(i.conditions??'',1000);if(!['privada','visivel'].includes(i.visibility)||!['aberta','encerrada',undefined].includes(i.state))throw new E4Error(422,'Estado inválido.');return tx(async sql=>{const need=(await sql.query<ActivityNeedRow>(`select n.id,n.atividade_id,a.sujeito_id,n.descricao,n.categorias,n.condicoes,n.visibilidade,n.estado,n.versao,n.criada_em,n.atualizada_em from public.necessidades_projeto n join public.atividades a on a.id=n.atividade_id where n.id=$1 for update of n`,[id])).rows[0];if(!need)throw new E4Error(404,'Solicitação não encontrada.');const{row}=await ownedActivity(sql,u.id,need.atividade_id,true);if(row.sujeito_id!==need.sujeito_id)throw new E4Error(404,'Solicitação não encontrada.');if(i.visibility==='visivel')await requirePublicActivity(sql,row.id,row.sujeito_id!);const changed=await sql.query(`update public.necessidades_projeto set descricao=$3,categorias=$4,condicoes=$5,visibilidade=$6,estado=$7,versao=versao+1,atualizada_em=now() where id=$1 and atividade_id=$2 and versao=$8 returning id`,[id,row.id,d,ks,c,i.visibility,i.state??'aberta',v]);if(!changed.rowCount)throw new E4Error(409,'A solicitação mudou em outra sessão. Atualize antes de salvar.');return{...need,descricao:d,categorias:ks,condicoes:c,visibilidade:i.visibility,estado:i.state??'aberta',versao:v+1};});},
  async closeActivityNeed(i:{id:string;expectedVersion:number}){const u=await user(),id=idOf(i.id),v=ver(i.expectedVersion);return tx(async sql=>{const need=(await sql.query<{atividade_id:string;sujeito_id:string|null}>(`select n.atividade_id,a.sujeito_id from public.necessidades_projeto n join public.atividades a on a.id=n.atividade_id where n.id=$1 for update of n`,[id])).rows[0];if(!need)throw new E4Error(404,'Solicitação não encontrada.');const{row}=await ownedActivity(sql,u.id,need.atividade_id,true);if(row.sujeito_id!==need.sujeito_id)throw new E4Error(404,'Solicitação não encontrada.');const result=await sql.query(`update public.necessidades_projeto set estado='encerrada',visibilidade='privada',versao=versao+1,atualizada_em=now() where id=$1 and atividade_id=$2 and versao=$3 returning id`,[id,row.id,v]);if(!result.rowCount)throw new E4Error(409,'A solicitação mudou em outra sessão.');return{id,estado:'encerrada',visibilidade:'privada'};});},
  async discoverActivityNeeds(){return tx(async sql=>{const candidates=(await sql.query<ActivityNeedRow>(`select n.id,n.atividade_id,a.sujeito_id,n.descricao,n.categorias,n.condicoes,n.visibilidade,n.estado,n.versao,n.criada_em,n.atualizada_em from public.necessidades_projeto n join public.atividades a on a.id=n.atividade_id where n.visibilidade='visivel' and n.estado='aberta' and a.organizacao_id is null order by n.atualizada_em desc,n.id`)).rows;const result=[];for(const need of candidates){try{const published=await requirePublicActivity(sql,need.atividade_id,need.sujeito_id),publisher=publicPublisher(published);result.push({id:need.id,atividade_id:need.atividade_id,atividade_titulo:published.titulo,publicador:publisher.nome_publico,publicador_id:publisher.id,descricao:need.descricao,categorias:need.categorias,condicoes:need.condicoes,versao:need.versao,certainty:'solicitacao_declarada_nao_verificada' as const});}catch(error){if(!(error instanceof E4Error&&error.status===403))throw error;}}return result;});},
  async activityNeedInterests(activityId:string){const u=await user(),aid=idOf(activityId);return tx(async sql=>{await ownedActivity(sql,u.id,aid);return(await sql.query(`select i.id,i.sujeito_id,s.nome_publico,s.tipo,i.status,i.versao,i.criado_em from public.interesses_necessidade i join public.necessidades_projeto n on n.id=i.necessidade_id join public.sujeitos_publicadores s on s.id=i.sujeito_id where n.atividade_id=$1 and i.status='ativo' order by i.criado_em,i.id`,[aid])).rows;});},
  async discover(){const data=await tx(async sql=>({cap:(await sql.query<CapabilityRow>(`select ${C} from public.capacidades c join public.sujeitos_publicadores s on s.id=c.sujeito_id where c.visibilidade='publica' and c.estado='ativa' order by c.categoria,c.id`)).rows,need:(await sql.query<NeedRow>(`select ${N} from public.necessidades_projeto n join public.projetos p on p.id=n.projeto_id join public.sujeitos_publicadores s on s.id=p.sujeito_id where n.visibilidade='visivel' and n.estado='aberta' order by n.id`)).rows}));const pub=await publicSubjects([...data.cap.map(x=>x.sujeito_id),...data.need.map(x=>x.sujeito_id)]);const cap=data.cap.filter(x=>pub.has(x.sujeito_id)).map(x=>({synthetic:isDemonstrationSubject(x.sujeito_id),id:x.id,subjectId:x.sujeito_id,subjectName:x.nome_publico,description:x.descricao,category:x.categoria,conditions:x.condicoes,visibility:x.visibilidade,status:x.estado,version:x.versao,createdAt:instant(x.criada_em),updatedAt:instant(x.atualizada_em)}));const needs=data.need.filter(x=>pub.has(x.sujeito_id)).map(x=>({synthetic:isDemonstrationSubject(x.sujeito_id),id:x.id,projectId:x.projeto_id,projectTitle:x.titulo,description:x.descricao,categories:x.categorias,conditions:x.condicoes,visibility:x.visibilidade,status:x.estado,ownerSubjectId:x.sujeito_id,version:x.versao,createdAt:instant(x.criada_em),updatedAt:instant(x.atualizada_em)}));return findCapabilityMatches(cap,needs);},
  async manifestInterest(i:{needId:string;subjectId:string;requestId:string;capabilityId?:unknown}){
   const u=await user(),nid=idOf(i.needId),sid=idOf(i.subjectId),rid=idOf(i.requestId);
   const capabilityId=i.capabilityId===undefined?null:idOf(i.capabilityId);
   const hash=createHash('sha256').update(capabilityId?`${nid}\n${sid}\n${capabilityId}`:`${nid}\n${sid}`).digest('hex');
   return tx(async sql=>{
    const owner=await subject(sql,u.id,sid,true);
    const need=(await sql.query<{id:string;atividade_id:string|null;sujeito_id:string|null;estado:string;visibilidade:string;categorias:string[]}>(
     `select n.id,n.atividade_id,coalesce(a.sujeito_id,p.sujeito_id) as sujeito_id,n.estado,n.visibilidade,n.categorias
      from public.necessidades_projeto n left join public.atividades a on a.id=n.atividade_id
      left join public.projetos p on p.id=n.projeto_id where n.id=$1 for update of n`,[nid])).rows[0];
    if(!need||need.estado!=='aberta'||need.visibilidade!=='visivel')throw new E4Error(404,'Necessidade não encontrada.');
    if(need.atividade_id){
     if(need.sujeito_id===sid)throw new E4Error(403,'O titular não pode manifestar interesse na própria solicitação.');
     await requirePublicActivity(sql,need.atividade_id,need.sujeito_id!);
    }
    const old=(await sql.query<{id:string;status:string;request_id:string;request_hash:string;versao:number;owner_auth_user_id:string}>(
     `select id,status,request_id,request_hash,versao,owner_auth_user_id from public.interesses_necessidade
      where necessidade_id=$1 and sujeito_id=$2 for update`,[nid,sid])).rows[0];
    if(old?.status==='ativo'){
     if(old.owner_auth_user_id===u.id&&old.request_id===rid&&old.request_hash===hash)
      return {id:old.id,status:'ativo',versao:old.versao,repetido:true};
     throw new E4Error(409,'Este sujeito já manifestou interesse nesta necessidade.');
    }
    let origin:MemoryOrigin|null=null;
    if(capabilityId){
     if(!need.sujeito_id||need.sujeito_id===sid)throw new E4Error(404,'Necessidade indisponível para esta presença.');
     const eligible=await publicSubjects([sid,need.sujeito_id],fn=>fn(sql));
     if(!eligible.has(sid)||(!need.atividade_id&&!eligible.has(need.sujeito_id)))throw new E4Error(404,'Compatibilidade indisponível.');
     const capability=(await sql.query<OriginColumns>(
      `select origem_atividade_id,origem_sequencia from public.capacidades
       where id=$1 and sujeito_id=$2 and categoria=any($3) and estado='ativa' and visibilidade='publica'`,
      [capabilityId,sid,need.categorias])).rows[0];
     origin=capability?readOrigin(capability):null;
     if(!origin)throw new E4Error(404,'Compatibilidade com origem indisponível.');
     await requireRealization(sql,origin,sid,owner.conta_id);
    }
    if(old){
     const updated=(await sql.query(
      `update public.interesses_necessidade set status='ativo',request_id=$2,request_hash=$3,criado_por_conta_id=$4,
       owner_auth_user_id=$5,versao=versao+1,atualizado_em=now(),origem_atividade_id=$7,origem_sequencia=$8
       where id=$1 and versao=$6 returning id,status,versao`,
      [old.id,rid,hash,owner.conta_id,u.id,old.versao,origin?.activityId??null,origin?.sequence??null])).rows[0];
     if(!updated)throw new E4Error(409,'A manifestação mudou em outra sessão.');
     return {...updated,repetido:false};
    }
    try{
     const inserted=(await sql.query(
      `insert into public.interesses_necessidade(necessidade_id,sujeito_id,criado_por_conta_id,owner_auth_user_id,
       request_id,request_hash,origem_atividade_id,origem_sequencia) values($1,$2,$3,$4,$5,$6,$7,$8)
       returning id,status,versao`,[nid,sid,owner.conta_id,u.id,rid,hash,origin?.activityId??null,origin?.sequence??null])).rows[0];
     return {...inserted,repetido:false};
    }catch(error){
     if((error as {code?:string}).code!=='23505')throw error;
     throw new E4Error(409,'Não foi possível repetir esta manifestação. Atualize a página.');
    }
   });
  },
  async myInterests(sidValue:string){
   const u=await user(),sid=idOf(sidValue);
   return tx(async sql=>{
    await subject(sql,u.id,sid);
    return (await sql.query(
     `select i.id,i.necessidade_id,i.status,i.versao,i.criado_em,i.atualizado_em,n.descricao as necessidade_descricao,
       p.titulo as projeto_titulo,a.titulo as atividade_titulo,
       e.activity_id as origem_atividade_id,e.sequence as origem_sequencia
      from public.interesses_necessidade i join public.necessidades_projeto n on n.id=i.necessidade_id
      left join public.projetos p on p.id=n.projeto_id left join public.atividades a on a.id=n.atividade_id
      left join public.cooperation_events e on e.activity_id=i.origem_atividade_id and e.provider_id=i.sujeito_id and e.sequence=i.origem_sequencia
       and e.kind='realizacao' and e.subject_id=i.sujeito_id and e.account_id=i.criado_por_conta_id
      where i.owner_auth_user_id=$1 and i.sujeito_id=$2 order by i.atualizado_em desc`,[u.id,sid])).rows;
   });
  },
  async withdrawInterest(i:{id:string;subjectId:string;expectedVersion:number}){const u=await user(),id=idOf(i.id),sid=idOf(i.subjectId),v=ver(i.expectedVersion);return tx(async sql=>{await subject(sql,u.id,sid,true);const r=await sql.query(`update public.interesses_necessidade set status='retirado',versao=versao+1,atualizado_em=now() where id=$1 and sujeito_id=$2 and owner_auth_user_id=$3 and versao=$4 and status='ativo' returning id,status,versao`,[id,sid,u.id,v]);if(r.rows[0])return r.rows[0];if(!(await sql.query('select id from public.interesses_necessidade where id=$1 and sujeito_id=$2 and owner_auth_user_id=$3',[id,sid,u.id])).rows[0])throw new E4Error(404,'Manifestação não encontrada.');throw new E4Error(409,'A manifestação mudou em outra sessão.');});},
  async projectInterests(projectIdValue:string){const u=await user(),pid=idOf(projectIdValue);return tx(async sql=>{await ownedProject(sql,u.id,pid);return(await sql.query(`select i.id,i.sujeito_id,s.nome_publico,s.tipo,i.status,i.versao,i.criado_em,i.necessidade_id,n.projeto_id,n.descricao as necessidade_descricao from public.interesses_necessidade i join public.necessidades_projeto n on n.id=i.necessidade_id join public.sujeitos_publicadores s on s.id=i.sujeito_id where n.projeto_id=$1 and i.status='ativo' order by i.criado_em`,[pid])).rows;});},
 };
}
export const e4Service=createE4Service();
