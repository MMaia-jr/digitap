import 'server-only';
import { requireBetaParticipant } from '../beta-admissions/admission.server';
import {createHash,randomUUID} from 'node:crypto';
import {recordDraftTiming,draftTimingDeclaration,draftValidationClock,recordPersonConsent,versionAuthorization,initialPersonCuration,activePersonPublisher} from './editorial-pf.server';
import { ActivityError,draftFields,validateDraft,validateVersion,validateReview,validateWithdrawal,validateScheduling,validateRecord,activityLocalDay,validateEvidence,validateExecutionPlan,assertExecutionPlanVersion,objectInput,type PrivateActivity,type ReviewAction,type ExecutionPlanResource } from './domain';
import { withTransaction,type Transaction,type Sql } from '../database.server';
import { authorize,AccessError,type AccessAccount,type VerifiedUser } from '../auth/permissions.server';
import { userClient } from '../supabase/server';
import { adminClient } from '../supabase/admin.server';
import { createGateway } from '../auth/gateway.server';
import { handleMutation,privateHeaders } from '../auth/http.server';
import { FlowError } from '../auth/flow.server';
import { appOrigin } from '../supabase/config.server';
import {validatePublish,createSnapshot,createSubjectSnapshot,parseSnapshot} from './publication';
import {requireVersionAuthorization as requireAuthorization,approvalForVersion,publicationRecord,snapshotHash,approvedContentHash,recordOrganizationConsent} from './publication.server';
import {validateContestation,contestRecord,privateContestations} from './contestation.server';
import {validateRevocation,revokeAuthorization} from './revocation.server';
import {validateRecordTransition} from './record-workflow';
import {validateRealization} from './realization';
import {transitionRecord,recordContent,recordHash} from './records.server';
import type { DecisionSnapshot } from '../ideas/decisions';
import { currentDecisions } from '../ideas/decisions.server';
const columns='criado_por_sujeito_id,projeto_aprovacao,projeto_versao_aprovada,projeto_parecer,projeto_id,id,titulo,descricao,inicio_previsto,orientacao_acesso,referencia_oficial,estado_editorial,versao_submetida,numero_versao_publicada,estado_programacao';
const privateStates="('rascunho','enviada','em_revisao','aprovada','devolvida','rejeitada','publicada','retirada')";
export type IdeaOriginSnapshot={ideaId:string;version:number;title:string;text:string};
type Row=Omit<PrivateActivity,'inicio_previsto'|'criada_em'> & {inicio_previsto:Date|string;criada_em?:Date|string};
type Actor=AccessAccount & {id:string;sujeito_id?:string;sujeito_tipo?:string};
type ExecutionPlanRow={id:string;atividade_id:string;sujeito_id:string;criado_por_conta_id:string;versao:number;total_previsto_centavos:string|number};
type ExecutionPlanItemRow={categoria:string|null;descricao:string|null;quantidade:string|number|null;unidade:string|null;valor_previsto_centavos:string|number|null};
type ExecutionPlanView={id:string;activity_id:string;subject_id:string;version:number;estado:'privado';total_previsto_centavos:number;recursos:ExecutionPlanResource[]};
const dto=({criada_em,...row}:Row):PrivateActivity=>({
 ...row,inicio_previsto:row.inicio_previsto instanceof Date?row.inicio_previsto.toISOString():row.inicio_previsto,
 ...(criada_em?{criada_em:criada_em instanceof Date?criada_em.toISOString():criada_em}:{}),
});
const unavailable=()=>new ActivityError(503,'Serviço indisponível. Tente novamente.');
function assertPrivateRecordActivity(actor:Actor,activity:PrivateActivity,clock:Date,date?:string){
 if(!actor.sujeito_id)return;
 const privateDraft=actor.sujeito_tipo==='pessoa_fisica'&&activity.estado_editorial==='rascunho';
 const started=Date.parse(activity.inicio_previsto)<=clock.getTime();
 if(!started||(!privateDraft&&activity.estado_editorial!=='publicada'))throw new ActivityError(422,'Registre uma atividade elegível que já tenha começado.');
 if(privateDraft&&date&&date<activityLocalDay(new Date(activity.inicio_previsto))){
  throw new ActivityError(422,'Confira a data efetiva.',{data_realizacao:'Informe a data de início ou uma data posterior.'});
 }
}
const draftReceiptActions={direct:'atividade_criada_direta',idea:'atividade_criada_de_ideia'} as const;
const draftReceiptTypes={direct:'criacao-direta.v1',idea:'conversao-ideia.v1'} as const;
type DraftOrigin=keyof typeof draftReceiptActions;
function draftRequestId(value:unknown){
 if(typeof value!=='string'||!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value))throw new ActivityError(422,'Identificador de pedido inválido.');
 return value.toLowerCase();
}
function draftHash(value:ReturnType<typeof validateDraft>,input:Record<string,unknown>,scope:Record<string,unknown>){
 return createHash('sha256').update(JSON.stringify({...scope,value,
  ...(input.acontecendo_agora===true&&{acontecendo_agora:true}),
  ...(input.retrospectiva===true&&{retrospectiva:true}),
 })).digest('hex');
}
function replayDraft(input:Record<string,unknown>){
 // A receipt proves a previous submission. Normalize the original date even
 // after it has passed, while new creations still use the actual clock.
 const start=typeof input.inicio_previsto==='string'?Date.parse(input.inicio_previsto):NaN;
 const clock=new Date(start-(input.acontecendo_agora===true||input.retrospectiva===true?0:1));
 return validateDraft(input,clock);
}
async function draftReceipt(sql:Sql,actor:Actor,origin:DraftOrigin,request:string){
 const history=(await sql.query<{objeto_id:string;justificativa_restrita:string}>(
  "select objeto_id,justificativa_restrita from public.eventos_editoriais where objeto_tipo='atividade' and acao=$1 and executada_por_conta_id=$2",
  [draftReceiptActions[origin],actor.id])).rows;
 for(const event of history){
  let meta:Record<string,unknown>;try{meta=JSON.parse(event.justificativa_restrita);}catch{continue;}
  if(meta?.tipo===draftReceiptTypes[origin]&&meta.pedido_id===request)return {id:event.objeto_id,meta};
 }
 return null;
}
function identifier(value:string){if(!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value))throw new ActivityError(404,'Atividade não encontrada.');return value;}
async function personalActivitySubject(sql:Sql,accountId:string,scope:'editar'|'enviar'|'ler_privado'){
 return (await sql.query<{id:string}>(`select s.id from public.pessoas_fisicas p
        join public.sujeitos_publicadores s on s.id=p.sujeito_id
        join public.vinculos_publicadores v on v.sujeito_id=s.id and v.conta_id=p.conta_id
        where p.conta_id=$1 and s.criado_por_conta_id=$1 and s.tipo='pessoa_fisica'
          and s.organizacao_legada_id is null and s.estado in ('pendente','ativo')
          and v.atual and v.situacao='ativo' and v.papel_vinculo='titular'
        and $2=any(v.escopos) and ($2='ler_privado' or s.risco<>'alto')
        for share of p,s,v`,[accountId,scope])).rows[0];
}
async function verifiedUser(){return createGateway(await userClient(),adminClient,()=>{}).currentUser();}
export function createActivityService(deps:{verifyUser?:()=>Promise<VerifiedUser|null>;transaction?:Transaction;now?:()=>Date;subjectId?:string}={}){
 const verifyUser=deps.verifyUser??verifiedUser,transaction=deps.transaction??withTransaction,now=deps.now??(()=>new Date());
 async function run<T>(mode:'organizacao'|'leitura'|'editorial'|'criar_rascunho'|'converter_ideia'|'listar_rascunhos'|'enviar_rascunho'|'registro_leitura'|'registro_escrita'|'registro_envio'|'plano_privado_leitura'|'plano_privado_escrita',operation:(sql:Sql,actor:Actor)=>Promise<T>,activityId?:string):Promise<T>{
  try{
   const user=await verifyUser();if(!user?.id)throw new ActivityError(401,'Autenticação necessária.');if(!user.email_confirmed_at)throw new ActivityError(403,'Confirme seu e-mail.');
   return await transaction(async sql=>{
    await requireBetaParticipant(sql,user.id);
    let selectedSubject=deps.subjectId;if(selectedSubject)identifier(selectedSubject);
    const actor=(await sql.query<Actor>(`select id,auth_user_id,organizacao_id,papel,situacao from public.contas_acesso where auth_user_id=$1 ${mode==='converter_ideia'||mode==='criar_rascunho'?'for update':'for share'}`,[user.id])).rows[0];
    if(actor?.papel==='publicador'&&actor.situacao==='ativa'&&actor.organizacao_id===null&&['listar_rascunhos','criar_rascunho','converter_ideia','enviar_rascunho','leitura','organizacao','plano_privado_leitura','plano_privado_escrita'].includes(mode)){
     const collectives=(await sql.query<{id:string}>(`select s.id from public.sujeitos_publicadores s join public.vinculos_publicadores v on v.sujeito_id=s.id where s.tipo='coletivo_informal' and s.estado in ('pendente','ativo') and v.conta_id=$1 and v.atual and v.situacao='ativo' and v.papel_vinculo='titular' and $2=any(v.escopos) for share of s,v`,[actor.id,['criar_rascunho','converter_ideia','organizacao','plano_privado_escrita'].includes(mode)?'editar':mode==='enviar_rascunho'?'enviar':'ler_privado'])).rows;
     if(!selectedSubject&&activityId&&collectives.length){
      const target=(await sql.query<{sujeito_id:string}>('select sujeito_id from public.atividades where id=$1',[identifier(activityId)])).rows[0];
      if(!target?.sujeito_id)throw new ActivityError(404,'Atividade não encontrada.');selectedSubject=target.sujeito_id;
     }
     if(!selectedSubject&&!activityId&&collectives.length){
      const personal=await personalActivitySubject(sql,actor.id,['criar_rascunho','converter_ideia','registro_escrita','plano_privado_escrita'].includes(mode)?'editar':['enviar_rascunho','registro_envio'].includes(mode)?'enviar':'ler_privado');
      if(personal||collectives.length>1)throw new ActivityError(422,'Escolha a presença em nome da qual deseja atuar.');
     }
     const collective=selectedSubject?collectives.find(s=>s.id===selectedSubject):collectives[0];
     if(collective)return operation(sql,{...actor,sujeito_id:collective.id,sujeito_tipo:'coletivo_informal'});
    }
    // PF operations always require the person's own subject, account and active scope.
    if(actor&&(actor.papel==='publicador'||(['editor','administrador'].includes(actor.papel)&&actor.organizacao_id===null))&&((actor.papel==='publicador'&&mode==='leitura')||mode==='criar_rascunho'||mode==='converter_ideia'||mode==='listar_rascunhos'||mode==='enviar_rascunho'||mode==='registro_leitura'||mode==='registro_escrita'||mode==='registro_envio'||mode==='plano_privado_leitura'||mode==='plano_privado_escrita')){
      if(actor.auth_user_id!==user.id||actor.situacao!=='ativa'||actor.organizacao_id!==null)throw new ActivityError(403,'Acesso indisponível para esta conta.');
      const subject=await personalActivitySubject(sql,actor.id,['criar_rascunho','converter_ideia','registro_escrita','plano_privado_escrita'].includes(mode)?'editar':['enviar_rascunho','registro_envio'].includes(mode)?'enviar':'ler_privado');
      if(!subject)throw new ActivityError(403,'Vínculo de pessoa física indisponível.');
      if(selectedSubject&&subject.id!==selectedSubject)throw new ActivityError(404,'Presença indisponível.');
      return operation(sql,{...actor,sujeito_id:subject.id,sujeito_tipo:'pessoa_fisica'});
    }
    const editorial=mode==='editorial'||mode==='leitura'&&actor&&['editor','administrador'].includes(actor.papel);
    await authorize({verifyUser:async()=>user,findAccount:async()=>actor??null},editorial?{action:'editorial'}:{action:'organizacao',organizationId:actor?.organizacao_id??''});
    if(!editorial&&selectedSubject){const match=(await sql.query('select id from public.sujeitos_publicadores where id=$1 and organizacao_legada_id=$2',[selectedSubject,actor?.organizacao_id])).rows[0];if(!match)throw new ActivityError(404,'Presença indisponível.');}
    if(!editorial){const org=(await sql.query<{estado_validacao:string}>('select estado_validacao from public.organizacoes where id=$1 for share',[actor.organizacao_id])).rows[0];if(!org||org.estado_validacao==='suspensa')throw new ActivityError(403,'Acesso indisponível para esta organização.');}
    return operation(sql,actor);
   });
  }catch(error){if(error instanceof ActivityError)throw error;if(error instanceof AccessError)throw new ActivityError(error.status,error.message);throw unavailable();}
 }
 async function load(sql:Sql,actor:Actor,id:string,write=false){
  if(actor.sujeito_id){
   const row=(await sql.query<Row>(`select ${columns} from public.atividades where id=$1 and sujeito_id=$2 and criada_por_conta_id=$3 and organizacao_id is null and estado_editorial in ${privateStates}${write?' for update':''}`,[identifier(id),actor.sujeito_id,actor.id])).rows[0];
   if(!row)throw new ActivityError(404,'Atividade não encontrada.');return dto(row);
  }
  const owner=actor.papel==='organizacao'?actor.organizacao_id:null;
  const result=await sql.query<Row>(`select ${columns} from public.atividades where id=$1 and ($2::uuid is null or organizacao_id = $2) and estado_editorial in ${privateStates}${write?' for update':''}`,[identifier(id),owner]);
  if(!result.rows[0])throw new ActivityError(404,'Atividade não encontrada.');return dto(result.rows[0]);
 }
 async function canEditActivity(sql:Sql,actor:Actor,activity:PrivateActivity){
  if(actor.sujeito_id){
   const editor=await sql.query(`
    select s.id from public.sujeitos_publicadores s
    join public.vinculos_publicadores v on v.sujeito_id=s.id
    join public.atividades a on a.sujeito_id=s.id
    where s.id=$1 and a.id=$3 and a.criada_por_conta_id=$2 and a.organizacao_id is null
      and s.estado in ('pendente','ativo') and v.conta_id=$2 and v.atual and v.situacao='ativo'
      and v.papel_vinculo='titular' and 'editar'=any(v.escopos)
    for share of s,v
   `,[actor.sujeito_id,actor.id,activity.id]);
   return editor.rows.length>0;
  }
  if(actor.papel==='organizacao'){
   const editor=await sql.query(`
    select s.id from public.sujeitos_publicadores s
    join public.vinculos_publicadores v on v.sujeito_id=s.id
    join public.atividades a on a.sujeito_id=s.id
    where s.organizacao_legada_id=$1 and a.organizacao_id=$1 and a.id=$3
      and s.tipo='organizacao' and s.estado in ('pendente','ativo')
      and v.conta_id=$2 and v.atual and v.situacao='ativo'
      and v.papel_vinculo in ('titular','representante') and 'editar'=any(v.escopos)
    for share of s,v
   `,[actor.organizacao_id,actor.id,activity.id]);
   return editor.rows.length>0;
  }
  return false;
 }
 async function canReadPrivateRecord(sql:Sql,actor:Actor,activity:PrivateActivity){
  if(actor.sujeito_id)return true;
  if(actor.papel!=='organizacao'||!actor.organizacao_id)return false;
  const result=await sql.query(`
   select r.id from public.contas_acesso c
   join public.organizacoes o on o.id=c.organizacao_id
   join public.atividades a on a.organizacao_id=o.id
   join public.registros_realizacao r on r.atividade_id=a.id
   join public.sujeitos_publicadores s on s.organizacao_legada_id=o.id and s.tipo='organizacao'
   join public.vinculos_publicadores v on v.sujeito_id=s.id and v.conta_id=c.id
   where c.id=$1 and c.papel='organizacao' and c.situacao='ativa'
    and o.id=$2 and o.estado_validacao<>'suspensa'
    and a.id=$3 and s.estado in ('pendente','ativo')
    and v.atual and v.situacao='ativo'
    and v.papel_vinculo in ('titular','representante')
    and 'ler_privado'=any(v.escopos)
   for share of c,o,a,r,s,v
  `,[actor.id,actor.organizacao_id,activity.id]);
  return result.rowCount===1;
 }
 async function checkProject(sql:Sql,actor:Actor,projectId:string|null|undefined){
  if(!projectId)return;
  const project=(await sql.query(`select p.id from public.projetos p join public.sujeitos_publicadores s on s.id=p.sujeito_id where p.id=$1 and (s.id=$2 or s.organizacao_legada_id=$3 or exists(select 1 from public.vinculos_colaboracao v where v.projeto_id=p.id and v.sujeito_id=$2 and v.status='ativo')) and s.estado in ('pendente','ativo') for share of p`,[projectId,actor.sujeito_id??null,actor.organizacao_id])).rows[0];
  if(!project)throw new ActivityError(422,'Selecione um projeto do seu perfil.',{projeto_id:'Projeto indisponível para este perfil.'});
 }
 async function organizationConsentAuthority(sql:Sql,actor:Actor){
  const result=await sql.query<{id:string;papel_vinculo:'titular'|'representante'}>(`
   select s.id,v.papel_vinculo from public.sujeitos_publicadores s
   join public.vinculos_publicadores v on v.sujeito_id=s.id
   where s.organizacao_legada_id=$1 and s.tipo='organizacao' and s.estado in ('pendente','ativo')
     and v.conta_id=$2 and v.atual and v.situacao='ativo'
     and v.papel_vinculo in ('titular','representante')
     and 'enviar'=any(v.escopos) and 'publicar'=any(v.escopos)
   for share of s,v
  `,[actor.organizacao_id,actor.id]);
  return result.rows[0]??null;
 }
 async function authorizeRetrospective(sql:Sql,actor:Actor,input:unknown){
  if((input as {retrospectiva?:unknown}).retrospectiva!==true)return;
  // O fluxo PF de criação/edição já exige titular ativo e escopo editar.
  if(actor.sujeito_tipo==='pessoa_fisica')return;
  if(actor.papel!=='organizacao'||!actor.organizacao_id)throw new ActivityError(403,'Registro retrospectivo disponível para a organização titular.');
  const holder=await sql.query(`
   select s.id from public.sujeitos_publicadores s
   join public.vinculos_publicadores v on v.sujeito_id=s.id
   where s.organizacao_legada_id=$1 and s.tipo='organizacao' and s.estado in ('pendente','ativo')
     and v.conta_id=$2 and v.atual and v.situacao='ativo'
     and v.papel_vinculo='titular' and 'editar'=any(v.escopos)
   for share of s,v
  `,[actor.organizacao_id,actor.id]);
  if(!holder.rows.length)throw new ActivityError(403,'Registro retrospectivo disponível para a organização titular.');
 }
 async function createDraft(sql:Sql,actor:Actor,value:ReturnType<typeof validateDraft>,rawInput:unknown):Promise<PrivateActivity>{
  await authorizeRetrospective(sql,actor,rawInput);
  await checkProject(sql,actor,value.projeto_id);
  if(actor.sujeito_id){
   const row=(await sql.query<Row>(`insert into public.atividades (organizacao_id,sujeito_id,politica_publicacao,criada_por_conta_id,titulo,descricao,inicio_previsto,orientacao_acesso,referencia_oficial,projeto_id) values(null,$1,'i4',$2,$3,$4,$5,$6,$7,$8) returning ${columns}`,[actor.sujeito_id,actor.id,value.titulo,value.descricao,value.inicio_previsto,value.orientacao_acesso,value.referencia_oficial,value.projeto_id??null])).rows[0];
   const created=dto(row);await recordDraftTiming(sql,created,actor.id,rawInput);return created;
  }
  const row=(await sql.query<Row>(`insert into public.atividades (organizacao_id,criada_por_conta_id,titulo,descricao,inicio_previsto,orientacao_acesso,referencia_oficial,projeto_id) values($1,$2,$3,$4,$5,$6,$7,$8) returning ${columns}`,[actor.organizacao_id,actor.id,value.titulo,value.descricao,value.inicio_previsto,value.orientacao_acesso,value.referencia_oficial,value.projeto_id??null])).rows[0];
  const created=dto(row);await recordDraftTiming(sql,created,actor.id,rawInput);return created;
 }
 function executionPlanView(plan:ExecutionPlanRow,items:ExecutionPlanItemRow[]):ExecutionPlanView{
  const recursos=items.map(item=>({
   ...(item.categoria!==null?{categoria:item.categoria}:{}),
   ...(item.descricao!==null?{descricao:item.descricao}:{}),
   ...(item.quantidade!==null?{quantidade:Number(item.quantidade)}:{}),
   ...(item.unidade!==null?{unidade:item.unidade}:{}),
   ...(item.valor_previsto_centavos!==null?{valor_previsto_centavos:Number(item.valor_previsto_centavos)}:{}),
  }));
  const validated=validateExecutionPlan({versao_esperada:plan.versao,recursos});
  const total=Number(plan.total_previsto_centavos);
  if(!Number.isSafeInteger(total)||total<0||total!==validated.total_previsto_centavos)throw unavailable();
  return{id:plan.id,activity_id:plan.atividade_id,subject_id:plan.sujeito_id,version:plan.versao,estado:'privado',total_previsto_centavos:total,recursos:validated.recursos};
 }
 async function insertExecutionPlanItems(sql:Sql,planId:string,resources:ExecutionPlanResource[]){
  for(const [index,item] of resources.entries()){
   await sql.query(`insert into public.itens_planejamento_execucao
    (plano_id,ordem,categoria,descricao,quantidade,unidade,valor_previsto_centavos)
    values($1,$2,$3,$4,$5,$6,$7)`,[
    planId,index+1,item.categoria??null,item.descricao??null,item.quantidade??null,item.unidade??null,item.valor_previsto_centavos??null,
   ]);
  }
 }
 async function readExecutionPlan(sql:Sql,activity:PrivateActivity):Promise<ExecutionPlanView>{
  const plan=(await sql.query<ExecutionPlanRow>(`select id,atividade_id,sujeito_id,criado_por_conta_id,versao,total_previsto_centavos
   from public.planos_execucao where atividade_id=$1 and sujeito_id=$2`,[activity.id,activity.criado_por_sujeito_id])).rows[0];
  if(!plan)throw new ActivityError(404,'Planejamento não encontrado.');
  const items=(await sql.query<ExecutionPlanItemRow>(`select categoria,descricao,quantidade,unidade,valor_previsto_centavos
   from public.itens_planejamento_execucao where plano_id=$1 order by ordem`,[plan.id])).rows;
  return executionPlanView(plan,items);
 }
 function requireCoordination(row:PrivateActivity){
  if(row.projeto_aprovacao&& (row.projeto_aprovacao!=='aprovada'||row.projeto_versao_aprovada!==row.versao_submetida))throw new ActivityError(409,'A versão ainda precisa de aprovação da coordenação do projeto.');
 }
 async function publishApproved(sql:Sql,actor:Actor,row:PrivateActivity,command:{pedido_id:string;versao_esperada:number},automatic=false){
    requireCoordination(row);
    const stored=(await sql.query<{organizacao_id:string|null;sujeito_id?:string;politica_publicacao?:string;estado_programacao:string;versao_publicada:unknown;numero_versao_publicada:number|null;publicada_em:Date|null}>('select organizacao_id,sujeito_id,politica_publicacao,estado_programacao,versao_publicada,numero_versao_publicada,publicada_em from public.atividades where id=$1',[row.id])).rows[0];
    let org:{id:string;nome_publico:string;estado_validacao:string}|undefined;
    let person:Awaited<ReturnType<typeof activePersonPublisher>>|undefined;
    if(stored.organizacao_id){
     org=(await sql.query<{id:string;nome_publico:string;estado_validacao:string}>('select id,nome_publico,estado_validacao from public.organizacoes where id=$1 for share',[stored.organizacao_id])).rows[0];
     if(!org||org.estado_validacao!=='validada')throw new ActivityError(422,'Organização não está validada e apta à publicação.');
    }else{
     if(!stored.sujeito_id||stored.politica_publicacao!=='i4')throw new ActivityError(422,'Titular indisponível para publicação.');
     person=await activePersonPublisher(sql,stored.sujeito_id);
    }
    const publishedSnapshot=row.estado_editorial==='publicada'?parseSnapshot(stored.versao_publicada):null;
    const approvedContent=publishedSnapshot?{...publishedSnapshot,versao_submetida:publishedSnapshot.versao}:row;
    const approval=await approvalForVersion(sql,approvedContent);await requireAuthorization(sql,approvedContent,approval.authorization_id);
    if(row.estado_editorial==='publicada'){
     const event=await publicationRecord(sql,row.id,row.versao_submetida),snapshot=parseSnapshot(stored.versao_publicada);
     if(event.author!==actor.id||event.pedido_id!==command.pedido_id||event.versao_esperada!==command.versao_esperada||event.autorizacao_id!==approval.authorization_id||event.aprovacao_evento_id!==approval.event_id||snapshot.id!==row.id||snapshot.versao!==stored.numero_versao_publicada||event.snapshot_sha256!==snapshotHash(snapshot))throw new ActivityError(409,'Publicação já concluída ou inconsistente.');
     return {...row,repetida:true};
    }
    if(stored.numero_versao_publicada!==null){
     if(!automatic||stored.numero_versao_publicada>=row.versao_submetida)throw new ActivityError(409,'Nova publicação exige aprovação de uma nova versão.');
     const prior=parseSnapshot(stored.versao_publicada),event=await publicationRecord(sql,row.id,prior.versao);
     if(prior.versao!==stored.numero_versao_publicada||event.snapshot_sha256!==snapshotHash(prior))throw new ActivityError(409,'Snapshot anterior inconsistente.');
    }else if(stored.versao_publicada!==null||stored.publicada_em!==null)throw new ActivityError(409,'Publicação inconsistente.');
    const timestamp=now(),timing=await draftTimingDeclaration(sql,row,timestamp);
    const validationClock=await draftValidationClock(sql,row,timestamp,timing);
    const programmingState=timing==='retrospectiva'?'realizada':stored.estado_programacao;
    const snapshot=org?createSnapshot(row,org,programmingState,timestamp,validationClock):createSubjectSnapshot(row,person!,programmingState,timestamp,validationClock);
    const published=dto((await sql.query<Row>(`update public.atividades set versao_publicada=$2::jsonb,numero_versao_publicada=$3,publicada_em=$4,estado_programacao=$5,estado_editorial='publicada',apoios_abertos=false,atualizada_em=clock_timestamp() where id=$1 returning ${columns}`,[row.id,JSON.stringify(snapshot),row.versao_submetida,timestamp.toISOString(),programmingState])).rows[0]);
    const metadata=JSON.stringify({tipo:'publicacao.v1',...command,autorizacao_id:approval.authorization_id,aprovacao_evento_id:approval.event_id,snapshot_sha256:snapshotHash(snapshot),snapshot});
    await sql.query("insert into public.eventos_editoriais(objeto_tipo,objeto_id,acao,executada_por_conta_id,estado_anterior,estado_novo,justificativa_restrita) values('atividade',$1,'atividade_publicada',$2,'aprovada','publicada',$3)",[row.id,actor.id,metadata]);
    return {...published,repetida:false};
 }
 return {
  async realizationActivity(id:string){return run('registro_leitura',async(sql,actor)=>{
   const activity=await load(sql,actor,id);
   if(activity.estado_editorial!=='publicada')throw new ActivityError(409,'Somente atividades publicadas podem receber este relato.');
   const record=(await sql.query<{estado_editorial:string}>('select estado_editorial from public.registros_realizacao where atividade_id=$1',[activity.id])).rows[0];
   return {...activity,registro_estado:record?.estado_editorial??null};
  }, id);},
  async registerRealization(id:string,input:unknown){
   const command=validateRealization(input);
   return run('registro_escrita',async(sql,actor)=>{
    const activity=await load(sql,actor,id,true);
    if(!actor.sujeito_id)throw new ActivityError(403,'Este formulário exige um cadastro de pessoa física.');
    if(activity.estado_editorial!=='publicada'||Date.parse(activity.inicio_previsto)>now().getTime())throw new ActivityError(422,'O relato exige uma atividade publicada que já tenha começado.');
    const existing=(await sql.query<{id:string}>('select id from public.registros_realizacao where atividade_id=$1',[activity.id])).rows[0];
    const metadata=JSON.stringify({tipo:'realizacao-envio.v1',...command});
    if(existing){
     const event=(await sql.query<{justificativa_restrita:string;executada_por_conta_id:string}>("select justificativa_restrita,executada_por_conta_id from public.eventos_editoriais where objeto_tipo='registro' and objeto_id=$1 and acao='realizacao_enviada'",[existing.id])).rows;
     if(event.length===1&&event[0].justificativa_restrita===metadata&&event[0].executada_por_conta_id===actor.id)return {id:existing.id,repetida:true};
     throw new ActivityError(409,'Já existe um registro para esta atividade.');
    }
    const timestamp=now(),iso=timestamp.toISOString();
    const localDay=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Sao_Paulo',year:'numeric',month:'2-digit',day:'2-digit'}).format(timestamp);
    const nested=createActivityService({verifyUser,transaction:async operation=>operation(sql),now:()=>timestamp});
    // Participants and registration date live in the existing, hash-bound origin field.
    const record=await nested.createRecord(id,{pedido_id:command.pedido_id,versao_esperada:command.versao_esperada,data_realizacao:localDay,descricao_factual:command.relato,origem_informacao:JSON.stringify({tipo:'realizacao-pf.v1',participantes:command.participantes,registrado_em:iso})});
    if(command.url)await nested.addEvidence(id,{pedido_id:randomUUID(),tipo_fonte:'Foto ou vídeo informado pelo titular',url_publica:command.url,afirmacao_sustentada:command.relato.slice(0,1400),consultada_em:iso});
    await sql.query("insert into public.autorizacoes_publicacao(objeto_tipo,objeto_id,escopo_autorizado,papel_autorizante,comprovante_restrito,autorizada_em) values('registro',$1,ARRAY['registro_realizacao','registro:versao:1'],'titular',$2,clock_timestamp())",[record.id,JSON.stringify({tipo:'consentimento-realizacao.v1',conta_id:actor.id,pedido_id:command.pedido_id,relato_e_referencias:true})]);
    const row=(await sql.query('select id,atividade_id,data_realizacao::text as data_realizacao,descricao_factual,origem_informacao,estado_apuracao from public.registros_realizacao where id=$1',[record.id])).rows[0];
    const evidence=(await sql.query('select * from public.evidencias where registro_id=$1 order by id',[record.id])).rows;
    await nested.recordTransition(id,{pedido_id:randomUUID(),acao:'enviar',estado_esperado:'rascunho',conteudo_esperado:recordHash(recordContent(row,evidence))});
    await sql.query("insert into public.eventos_editoriais(objeto_tipo,objeto_id,acao,executada_por_conta_id,estado_anterior,estado_novo,justificativa_restrita) values('registro',$1,'realizacao_enviada',$2,'rascunho','enviada',$3)",[record.id,actor.id,metadata]);
    return {id:record.id,repetida:false};
   }, id);
  },
  async realizationQueue(){return run('editorial',async sql=>{
   const rows=(await sql.query<{atividade_id:string;titulo:string;nome_publicador:string}>(`select r.atividade_id,a.titulo,s.nome_publico as nome_publicador from public.registros_realizacao r join public.atividades a on a.id=r.atividade_id join public.sujeitos_publicadores s on s.id=a.sujeito_id where r.estado_editorial in ('enviada','em_revisao') and r.origem_informacao like '{"tipo":"realizacao-pf.v1",%' order by r.id limit 100`)).rows;
   const nested=createActivityService({verifyUser,transaction:async operation=>operation(sql),now});
   return Promise.all(rows.map(async row=>({...row,...await nested.getRecord(row.atividade_id)})));
  });},
  async decideRealization(id:string,input:unknown){
   const body=objectInput(input,['acao','conteudo_esperado','evidencias_aprovadas','motivo']);
   if(!['aprovar','rejeitar'].includes(String(body.acao)))throw new ActivityError(422,'Decisão inválida.');
   return run('editorial',async(sql)=>{
    const nested=createActivityService({verifyUser,transaction:async operation=>operation(sql),now});
    const record=await nested.getRecord(id);
    if(!['enviada','em_revisao'].includes(record.estado_editorial))throw new ActivityError(409,'O registro já recebeu uma decisão. Recarregue.');
    const base={conteudo_esperado:body.conteudo_esperado};
    if(body.acao==='rejeitar')return nested.recordTransition(id,{...base,pedido_id:randomUUID(),acao:'rejeitar',estado_esperado:record.estado_editorial,motivo:body.motivo});
    const authorization=(await sql.query<{id:string}>("select id from public.autorizacoes_publicacao where objeto_tipo='registro' and objeto_id=$1 and situacao='vigente' and revogada_em is null order by autorizada_em desc,id limit 1",[record.id])).rows[0];
    if(!authorization)throw new ActivityError(422,'Autorização do titular indisponível.');
    if(record.estado_editorial==='enviada')await nested.recordTransition(id,{...base,pedido_id:randomUUID(),acao:'iniciar',estado_esperado:'enviada'});
    await nested.recordTransition(id,{...base,pedido_id:randomUUID(),acao:'aprovar',estado_esperado:'em_revisao',autorizacao_id:authorization.id,evidencias_aprovadas:body.evidencias_aprovadas});
    return nested.recordTransition(id,{...base,pedido_id:randomUUID(),acao:'publicar',estado_esperado:'aprovada'});
   }, id);
  },
  async contestRecord(id:string,input:unknown){const command=validateContestation(input,now());return run('leitura',async(sql,actor)=>{await load(sql,actor,id,true);return contestRecord(sql,actor.id,id,command);}, id);},
  async revokeAuthorization(id:string,input:unknown){const command=validateRevocation(input);return run('editorial',async(sql,actor)=>{await load(sql,actor,id,true);return revokeAuthorization(sql,actor.id,id,command);}, id);},
  async recordTransition(id:string,input:unknown){
   const command=validateRecordTransition(input);
   return run(command.acao==='enviar'?'registro_envio':'editorial',async(sql,actor)=>{const activity=await load(sql,actor,id,true);if(actor.sujeito_id&&(activity.estado_editorial!=='publicada'||Date.parse(activity.inicio_previsto)>now().getTime()))throw new ActivityError(422,'O relato exige uma atividade publicada que já tenha começado.');return transitionRecord(sql,actor.id,id,command,now());}, id);
  },
  async addEvidence(id:string,input:unknown){
   const command=validateEvidence(input,now()),metadata=JSON.stringify({tipo:'evidencia.v1',...command});
   return run('registro_escrita',async(sql,actor)=>{
    const activity=await load(sql,actor,id,true);
    assertPrivateRecordActivity(actor,activity,now());
    const record=(await sql.query<{id:string;estado_editorial:string}>("select id,estado_editorial from public.registros_realizacao where atividade_id=$1",[activity.id])).rows[0];
    if(!record)throw new ActivityError(404,'Registro não encontrado.');if(record.estado_editorial!=='rascunho')throw new ActivityError(409,'Registro não permite novas referências neste estado.');
    const history=(await sql.query<{executada_por_conta_id:string;justificativa_restrita:string}>("select executada_por_conta_id,justificativa_restrita from public.eventos_editoriais where objeto_tipo='registro' and objeto_id=$1 and acao='evidencia_referenciada'",[record.id])).rows;
    const previous=history.find(e=>{try{return JSON.parse(e.justificativa_restrita).pedido_id===command.pedido_id;}catch{return false;}});
    if(previous){const {evidencia_id,...core}=JSON.parse(previous.justificativa_restrita);if(previous.executada_por_conta_id!==actor.id||JSON.stringify(core)!==metadata)throw new ActivityError(409,'Identificador de pedido já utilizado.');return {...(await sql.query('select id,tipo_fonte,url_publica,afirmacao_sustentada,consultada_em,aprovada_publicacao from public.evidencias where id=$1 and registro_id=$2',[evidencia_id,record.id])).rows[0],repetida:true};}
    const evidence=(await sql.query('insert into public.evidencias(registro_id,tipo_fonte,url_publica,afirmacao_sustentada,consultada_em) values($1,$2,$3,$4,$5) returning id,tipo_fonte,url_publica,afirmacao_sustentada,consultada_em,aprovada_publicacao',[record.id,command.tipo_fonte,command.url_publica,command.afirmacao_sustentada,command.consultada_em])).rows[0];
    await sql.query("insert into public.eventos_editoriais(objeto_tipo,objeto_id,acao,executada_por_conta_id,estado_anterior,estado_novo,justificativa_restrita) values('registro',$1,'evidencia_referenciada',$2,'rascunho','rascunho',$3)",[record.id,actor.id,JSON.stringify({...JSON.parse(metadata),evidencia_id:evidence.id})]);
    return {...evidence,repetida:false};
   }, id);
  },
  async createRecord(id:string,input:unknown){
   const clock=now(),command=validateRecord(input,clock),metadata=JSON.stringify({tipo:'registro-criacao.v1',...command});
   return run('registro_escrita',async(sql,actor)=>{
    const activity=await load(sql,actor,id,true);
    assertPrivateRecordActivity(actor,activity,clock,command.data_realizacao);
    if(activity.versao_submetida!==command.versao_esperada)throw new ActivityError(409,'A versão mudou. Recarregue antes de registrar.');
    const existing=(await sql.query("select id,atividade_id,data_realizacao::text as data_realizacao,descricao_factual,origem_informacao,estado_apuracao,estado_editorial from public.registros_realizacao where atividade_id=$1",[activity.id])).rows[0];
    if(existing){
     const event=(await sql.query<{executada_por_conta_id:string;justificativa_restrita:string}>("select executada_por_conta_id,justificativa_restrita from public.eventos_editoriais where objeto_tipo='registro' and objeto_id=$1 and acao='registro_criado'",[existing.id])).rows;
     if(event.length!==1||event[0].executada_por_conta_id!==actor.id||event[0].justificativa_restrita!==metadata)throw new ActivityError(409,'Já existe registro para esta atividade.');
     return {...existing,repetida:true};
    }
    const record=(await sql.query("insert into public.registros_realizacao(atividade_id,data_realizacao,descricao_factual,origem_informacao) values($1,$2,$3,$4) returning id,data_realizacao::text as data_realizacao,descricao_factual,origem_informacao,estado_apuracao,estado_editorial",[activity.id,command.data_realizacao,command.descricao_factual,command.origem_informacao])).rows[0];
    await sql.query("insert into public.eventos_editoriais(objeto_tipo,objeto_id,acao,executada_por_conta_id,estado_anterior,estado_novo,justificativa_restrita) values('registro',$1,'registro_criado',$2,null,'rascunho',$3)",[record.id,actor.id,metadata]);
    return {...record,repetida:false};
   }, id);
  },
  async getRecord(id:string){return run('leitura',async(sql,actor)=>{
   const activity=await load(sql,actor,id);
   if(actor.papel==='organizacao'&&!await canReadPrivateRecord(sql,actor,activity))throw new ActivityError(404,'Registro não encontrado.');
   const record=(await sql.query('select id,atividade_id,data_realizacao::text as data_realizacao,descricao_factual,origem_informacao,estado_apuracao,estado_editorial from public.registros_realizacao where atividade_id=$1',[activity.id])).rows[0];
   if(!record)throw new ActivityError(404,'Registro não encontrado.');
   const evidencias=(await sql.query('select id,tipo_fonte,url_publica,afirmacao_sustentada,consultada_em,aprovada_publicacao from public.evidencias where registro_id=$1 order by consultada_em,id',[record.id])).rows;
   return {...record,evidencias,contestacoes:await privateContestations(sql,record.id),conteudo_sha256:recordHash(recordContent(record as import('./records.server').RecordRow,evidencias))};
  }, id);},
  async schedule(id:string,input:unknown){
   const command=validateScheduling(input),metadata=JSON.stringify({tipo:'programacao.v1',...command});
   return run('editorial',async(sql,actor)=>{
    const row=await load(sql,actor,id,true);
    if(row.versao_submetida!==command.versao_esperada||row.estado_editorial==='retirada'||!row.numero_versao_publicada)throw new ActivityError(409,'Estado ou versão não permite alterar a programação.');
    const stored=(await sql.query<{estado_programacao:string}>('select estado_programacao from public.atividades where id=$1',[row.id])).rows[0];
    const history=(await sql.query<{executada_por_conta_id:string;justificativa_restrita:string}>("select executada_por_conta_id,justificativa_restrita from public.eventos_editoriais where objeto_tipo='atividade' and objeto_id=$1 and acao='atividade_programacao_alterada'",[row.id])).rows;
    const previous=history.find(e=>{try{return JSON.parse(e.justificativa_restrita).pedido_id===command.pedido_id;}catch{return false;}});
    if(previous){if(previous.executada_por_conta_id!==actor.id||previous.justificativa_restrita!==metadata||stored.estado_programacao!==command.estado_programacao)throw new ActivityError(409,'Identificador de pedido já utilizado.');return {...row,estado_programacao:stored.estado_programacao,repetida:true};}
    if(stored.estado_programacao!==command.estado_esperado)throw new ActivityError(409,'A programação mudou. Recarregue antes de continuar.');
    await sql.query('update public.atividades set estado_programacao=$2,apoios_abertos=false,atualizada_em=clock_timestamp() where id=$1',[row.id,command.estado_programacao]);
    await sql.query("insert into public.eventos_editoriais(objeto_tipo,objeto_id,acao,executada_por_conta_id,estado_anterior,estado_novo,justificativa_restrita) values('atividade',$1,'atividade_programacao_alterada',$2,$3,$4,$5)",[row.id,actor.id,stored.estado_programacao,command.estado_programacao,metadata]);
    return {...row,estado_programacao:command.estado_programacao,repetida:false};
   }, id);
  },
  async create(input:unknown){
   const {pedido_id,...draft}=objectInput(input,['pedido_id',...draftFields]);
   const request=pedido_id===undefined?null:draftRequestId(pedido_id);
   return run('criar_rascunho',async(sql,actor)=>{
    const scope={subjectId:actor.sujeito_id??null,organizationId:actor.organizacao_id};
    const receipt=request?await draftReceipt(sql,actor,'direct',request):null;
    if(receipt){
     const value=replayDraft(draft);
     if(receipt.meta.payload_sha256!==draftHash({...value,projeto_id:value.projeto_id??null},draft,scope))throw new ActivityError(409,'Identificador de pedido já utilizado.');
     return {...await load(sql,actor,receipt.id),repetida:true};
    }
    const value=validateDraft(draft,now()),created=await createDraft(sql,actor,value,draft);
    if(request)await sql.query(
     "insert into public.eventos_editoriais(objeto_tipo,objeto_id,acao,executada_por_conta_id,estado_novo,justificativa_restrita) values('atividade',$1,$2,$3,'rascunho',$4)",
     [created.id,draftReceiptActions.direct,actor.id,JSON.stringify({tipo:draftReceiptTypes.direct,pedido_id:request,payload_sha256:draftHash({...value,projeto_id:value.projeto_id??null},draft,scope)})]);
    return created;
   });
  },
  async findCreatedDraft(requestId:unknown,origin:DraftOrigin){
   const request=draftRequestId(requestId);
   return run('criar_rascunho',async(sql,actor)=>{
    const receipt=await draftReceipt(sql,actor,origin,request);
    if(!receipt)throw new ActivityError(404,'Rascunho ainda não confirmado para este pedido.');
    return load(sql,actor,receipt.id);
   });
  },
  async createExecutionPlan(activityId:string,input:unknown):Promise<ExecutionPlanView>{
   const id=identifier(activityId),body=objectInput(input,['versao_esperada','recursos']);
   const value=validateExecutionPlan({versao_esperada:body.versao_esperada??1,recursos:body.recursos});
   return run('plano_privado_escrita',async(sql,actor)=>{
    const activity=await load(sql,actor,id,true);
    const subjectId=activity.criado_por_sujeito_id;
    if(!subjectId)throw new ActivityError(404,'Atividade não encontrada.');
    const existing=(await sql.query<ExecutionPlanRow>(`select id,atividade_id,sujeito_id,criado_por_conta_id,versao,total_previsto_centavos
     from public.planos_execucao where atividade_id=$1 for update`,[activity.id])).rows[0];
    if(existing)throw new ActivityError(409,'Esta atividade já possui um planejamento. Reabra para editar.');
    const inserted=await sql.query<ExecutionPlanRow>(`insert into public.planos_execucao
     (atividade_id,sujeito_id,criado_por_conta_id,versao,total_previsto_centavos)
     values($1,$2,$3,1,$4) returning id,atividade_id,sujeito_id,criado_por_conta_id,versao,total_previsto_centavos`,
     [activity.id,subjectId,actor.id,value.total_previsto_centavos]);
    await insertExecutionPlanItems(sql,inserted.rows[0].id,value.recursos);
    return executionPlanView(inserted.rows[0],value.recursos.map(item=>({
     categoria:item.categoria??null,descricao:item.descricao??null,quantidade:item.quantidade??null,
     unidade:item.unidade??null,valor_previsto_centavos:item.valor_previsto_centavos??null,
    })));
   }, activityId);
  },
  async getExecutionPlan(activityId:string):Promise<ExecutionPlanView>{
   const id=identifier(activityId);
   return run('plano_privado_leitura',async(sql,actor)=>readExecutionPlan(sql,await load(sql,actor,id)), activityId);
  },
  async updateExecutionPlan(activityId:string,input:unknown):Promise<ExecutionPlanView>{
   const id=identifier(activityId),body=objectInput(input,['versao_esperada','recursos']);
   const value=validateExecutionPlan({versao_esperada:body.versao_esperada,recursos:body.recursos});
   return run('plano_privado_escrita',async(sql,actor)=>{
    const activity=await load(sql,actor,id,true);
    const plan=(await sql.query<ExecutionPlanRow>(`select id,atividade_id,sujeito_id,criado_por_conta_id,versao,total_previsto_centavos
     from public.planos_execucao where atividade_id=$1 and sujeito_id=$2 for update`,[activity.id,activity.criado_por_sujeito_id])).rows[0];
    if(!plan)throw new ActivityError(404,'Planejamento não encontrado.');
    assertExecutionPlanVersion(value.versao_esperada,plan.versao);
    const updated=await sql.query<ExecutionPlanRow>(`update public.planos_execucao set versao=versao+1,total_previsto_centavos=$2,atualizado_em=clock_timestamp()
     where id=$1 and versao=$3 returning id,atividade_id,sujeito_id,criado_por_conta_id,versao,total_previsto_centavos`,
     [plan.id,value.total_previsto_centavos,value.versao_esperada]);
    if(!updated.rows[0])throw new ActivityError(409,'O planejamento mudou em outra sessão. Recarregue antes de salvar.');
    await sql.query('delete from public.itens_planejamento_execucao where plano_id=$1',[plan.id]);
    await insertExecutionPlanItems(sql,plan.id,value.recursos);
    return executionPlanView(updated.rows[0],value.recursos.map(item=>({
     categoria:item.categoria??null,descricao:item.descricao??null,quantidade:item.quantidade??null,
     unidade:item.unidade??null,valor_previsto_centavos:item.valor_previsto_centavos??null,
    })));
   }, activityId);
  },
  async convertIdea(ideaId:string,input:unknown):Promise<PrivateActivity&{repetida:boolean}>{
   if(typeof ideaId!=='string'||!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(ideaId))throw new ActivityError(404,'Rascunho não encontrado.');
   const body=objectInput(input,['versao_esperada','pedido_id',...draftFields]);
   const version=validateVersion(body.versao_esperada);
   const {versao_esperada:ignoredVersion,pedido_id:requestId,...draftInput}=body;void ignoredVersion;
   const request=draftRequestId(requestId),scope={ideaId,version};
   return run('converter_ideia',async(sql,actor)=>{
    // The account lock serializes this actor's idempotency keys.
    const receipt=await draftReceipt(sql,actor,'idea',request);
    if(receipt){
     if(receipt.meta.idea_id!==ideaId||receipt.meta.payload_sha256!==draftHash(replayDraft(draftInput),draftInput,scope))throw new ActivityError(409,'Identificador de pedido já utilizado.');
     return {...await load(sql,actor,receipt.id),repetida:true};
    }
    const value=validateDraft(draftInput,now()),payloadHash=draftHash(value,draftInput,scope);
    const idea=(await sql.query<{version:number;title:string;original_text:string;revised_text:string|null}>(`select version,title,original_text,revised_text from public.ideias_privadas where id=$1 and owner_id=$2 for update`,[ideaId,actor.auth_user_id])).rows[0];
    if(!idea)throw new ActivityError(404,'Rascunho não encontrado.');
    if(idea.version!==version)throw new ActivityError(409,'A ideia mudou. Reabra a versão atual antes de criar a atividade.');
    const created=await createDraft(sql,actor,value,input);
    const decisions=await currentDecisions(sql,ideaId,version);
    if(decisions.length){
     await sql.query(`insert into public.atividade_decisoes_origem(atividade_id,sujeito_id,ideia_id,versao_ideia,decisoes)
      values($1,$2,$3,$4,$5::jsonb)`,[created.id,created.criado_por_sujeito_id,ideaId,version,JSON.stringify(decisions)]);
    }
    await sql.query(`insert into public.eventos_editoriais(objeto_tipo,objeto_id,acao,executada_por_conta_id,estado_novo,justificativa_restrita) values('atividade',$1,'atividade_criada_de_ideia',$2,'rascunho',$3)`,[created.id,actor.id,JSON.stringify({tipo:'conversao-ideia.v1',idea_id:ideaId,idea_version:version,pedido_id:request,payload_sha256:payloadHash,origin_snapshot:{title:idea.title,text:idea.revised_text??idea.original_text}})]);
    return {...created,repetida:false};
   });
  },
  async getIdeaOriginSnapshot(id:string):Promise<IdeaOriginSnapshot|null>{
   return run('plano_privado_leitura',async(sql,actor)=>{
    const activity=await load(sql,actor,id);
    if(!actor.sujeito_id)return null;
    const events=(await sql.query<{justificativa_restrita:string}>(`select justificativa_restrita from public.eventos_editoriais
     where objeto_tipo='atividade' and objeto_id=$1 and acao='atividade_criada_de_ideia' and executada_por_conta_id=$2`,[activity.id,actor.id])).rows;
    if(events.length!==1)return null;
    let metadata;try{metadata=JSON.parse(events[0].justificativa_restrita);}catch{return null;}
    const snapshot=metadata?.origin_snapshot;
    if(metadata?.tipo!=='conversao-ideia.v1'||typeof metadata.idea_id!=='string'||!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(metadata.idea_id)||!Number.isSafeInteger(metadata.idea_version)||metadata.idea_version<1||typeof snapshot?.title!=='string'||typeof snapshot?.text!=='string')return null;
    // Never disclose an origin whose idea was deleted or is no longer owned.
    const idea=(await sql.query(`select id from public.ideias_privadas where id=$1 and owner_id=$2 for share`,[metadata.idea_id,actor.auth_user_id])).rows[0];
    if(!idea)return null;
    return {ideaId:metadata.idea_id,version:metadata.idea_version,title:snapshot.title,text:snapshot.text};
   },id);
  },
  async getIdeaDecisionSnapshot(id:string):Promise<DecisionSnapshot|null>{
   return run('plano_privado_leitura',async(sql,actor)=>{
    const activity=await load(sql,actor,id);
    if(!actor.sujeito_id)return null;
    const result=await sql.query<DecisionSnapshot>(`select d.versao_ideia,d.decisoes
     from public.atividade_decisoes_origem d
     join public.ideias_privadas i on i.id=d.ideia_id
     where d.atividade_id=$1 and d.sujeito_id=$2 and i.owner_id=$3 for share of i`,
    [activity.id,actor.sujeito_id,actor.auth_user_id]);
    return result.rows[0]??null;
   }, id);
  },
  async list({includeCreatedAt=false}:{includeCreatedAt?:boolean}={}){return run('listar_rascunhos',async(sql,actor)=>{
    const listColumns=includeCreatedAt?columns+',criada_em':columns;
    if(actor.sujeito_id)return (await sql.query<Row>(`select ${listColumns},(select estado_editorial from public.registros_realizacao r where r.atividade_id=atividades.id) as registro_estado,(select justificativa_restrita::jsonb->>'motivo' from public.eventos_editoriais e where e.objeto_tipo='atividade' and e.objeto_id=atividades.id and e.acao in ('atividade_revisao_rejeitada','atividade_revisao_devolvida') order by e.ocorrida_em desc,e.id desc limit 1) as motivo_editorial from public.atividades where sujeito_id=$1 and organizacao_id is null and criada_por_conta_id=$2 and estado_editorial in ${privateStates} order by criada_em desc limit 100`,[actor.sujeito_id,actor.id])).rows.map(dto);
    return (await sql.query<Row>(`select ${listColumns} from public.atividades where organizacao_id=$1 and estado_editorial in ${privateStates} order by criada_em desc limit 100`,[actor.organizacao_id])).rows.map(dto);
  });},
  async reviewQueue(){return run('editorial',async sql=>(await sql.query<Row&{nome_publicador:string}>(`select ${columns},(select nome_publico from public.sujeitos_publicadores where id=atividades.sujeito_id) as nome_publicador from public.atividades where estado_editorial in ('enviada','em_revisao','aprovada') and (projeto_aprovacao is null or (projeto_aprovacao='aprovada' and projeto_versao_aprovada=versao_submetida)) order by criada_em limit 100`)).rows.map(row=>({...dto(row),nome_publicador:row.nome_publicador})));},
  async get(id:string){return run('leitura',async(sql,actor)=>{
   const activity=await load(sql,actor,id);
   if(activity.estado_editorial==='devolvida'||activity.estado_editorial==='rejeitada'){
    const event=(await sql.query<{justificativa_restrita:string}>("select justificativa_restrita from public.eventos_editoriais where objeto_tipo='atividade' and objeto_id=$1 and estado_novo=$2 and acao like 'atividade_revisao_%' order by ocorrida_em desc,id desc limit 1",[activity.id,activity.estado_editorial])).rows[0];
    let meta;try{meta=JSON.parse(event?.justificativa_restrita??'');}catch{throw unavailable();}
    if(meta.tipo!=='revisao.v1'||meta.versao_esperada!==activity.versao_submetida||typeof meta.motivo!=='string')throw unavailable();
    activity.motivo_editorial=meta.motivo;
   }
   if(activity.estado_editorial==='retirada'){
    const event=(await sql.query<{justificativa_restrita:string}>("select justificativa_restrita from public.eventos_editoriais where objeto_tipo='atividade' and objeto_id=$1 and acao='atividade_retirada' order by ocorrida_em desc limit 1",[activity.id])).rows[0];
    let meta;try{meta=JSON.parse(event?.justificativa_restrita??'');}catch{throw unavailable();}
    if(meta.tipo!=='retirada.v1'||typeof meta.motivo!=='string')throw unavailable();activity.motivo_retirada=meta.motivo;
   }
   const editorial=['editor','administrador'].includes(actor.papel);
   const retrospective=await draftTimingDeclaration(sql,activity,now())==='retrospectiva';
   let organizationalAuthority:'titular'|'representante'|'indisponivel'|undefined;
   if(actor.papel==='organizacao'&&activity.estado_editorial==='rascunho'){
    const authority=await organizationConsentAuthority(sql,actor);
    organizationalAuthority=authority?authority.papel_vinculo:'indisponivel';
   }
   const podeEditar=await canEditActivity(sql,actor,activity);
   const podeLerPrivado=await canReadPrivateRecord(sql,actor,activity);
   return {...activity,autorizacao_organizacional:organizationalAuthority,...(retrospective?{retrospectiva:true as const}:{}),pode_editar:podeEditar&&(['rascunho','publicada'].includes(activity.estado_editorial)||activity.projeto_aprovacao==='rejeitada'),pode_ler_privado:podeLerPrivado,acesso_editorial:editorial,pode_revisar:editorial&&['enviada','em_revisao'].includes(activity.estado_editorial),pode_publicar:editorial&&activity.estado_editorial==='aprovada',tem_publicacao:!!activity.numero_versao_publicada,pode_alterar_programacao:editorial&&!!activity.numero_versao_publicada&&activity.estado_editorial!=='retirada'&&['programada','adiada'].includes(activity.estado_programacao??''),pode_retirar:editorial&&!!activity.numero_versao_publicada&&activity.estado_editorial!=='retirada'};
  }, id);},
  async update(id:string,input:unknown){
   const body=objectInput(input,[...draftFields,'versao_esperada']);const version=validateVersion(body.versao_esperada);
   const {versao_esperada:ignored,...content}=body;void ignored;const value=validateDraft(content,now());
   return run('criar_rascunho',async(sql,actor)=>{
    const row=await load(sql,actor,id,true);
    if(!await canEditActivity(sql,actor,row))throw new ActivityError(403,'A edição exige vínculo ativo com permissão de editar.');
    if((!['rascunho','publicada'].includes(row.estado_editorial)&&row.projeto_aprovacao!=='rejeitada')||row.versao_submetida!==version)throw new ActivityError(409,'A atividade mudou. Recarregue antes de continuar.');
    await authorizeRetrospective(sql,actor,input);
    await checkProject(sql,actor,value.projeto_id);
    const archive=(await sql.query<{versao_publicada:unknown;numero_versao_publicada:number|null}>('select versao_publicada,numero_versao_publicada from public.atividades where id=$1',[row.id])).rows[0];
    const updated=dto((await sql.query<Row>(`update public.atividades set titulo=$2,descricao=$3,inicio_previsto=$4,orientacao_acesso=$5,referencia_oficial=$6,projeto_id=$7,versao_submetida = versao_submetida + 1,estado_editorial='rascunho',atualizada_em=clock_timestamp() where id=$1 returning ${columns}`,[row.id,value.titulo,value.descricao,value.inicio_previsto,value.orientacao_acesso,value.referencia_oficial,value.projeto_id===undefined?row.projeto_id??null:value.projeto_id])).rows[0]);
    if(archive?.numero_versao_publicada){const metadata=JSON.stringify({tipo:'edicao.v1',versao_anterior:version,versao_nova:updated.versao_submetida,snapshot_anterior:archive.versao_publicada});
     await sql.query(`insert into public.eventos_editoriais(objeto_tipo,objeto_id,acao,executada_por_conta_id,estado_anterior,estado_novo,justificativa_restrita) values('atividade',$1,'atividade_edicao_iniciada',$2,$3,'rascunho',$4)`,[row.id,actor.id,row.estado_editorial,metadata]);}
    await recordDraftTiming(sql,updated,actor.id,input);return updated;
   }, id);
  },
  async submit(id:string,input:unknown){
   const body=objectInput(input,['versao_esperada','autoriza_publicacao']);const version=validateVersion(body.versao_esperada);
   if(body.autoriza_publicacao!==undefined&&typeof body.autoriza_publicacao!=='boolean')throw new ActivityError(422,'Confirme a autorização para divulgação.');
   return run('enviar_rascunho',async(sql,actor)=>{
    const row=await load(sql,actor,id,true);if(row.versao_submetida!==version)throw new ActivityError(409,'A atividade mudou. Recarregue antes de continuar.');
    const organizationId=actor.papel==='organizacao'?actor.organizacao_id:null;
    let organizationAuthority;
    if(organizationId){
     if(body.autoriza_publicacao!==true)throw new ActivityError(422,'Autorize a divulgação desta versão antes de enviar.');
     organizationAuthority=await organizationConsentAuthority(sql,actor);
     if(!organizationAuthority)throw new ActivityError(403,'A autorização exige vínculo organizacional ativo com permissão de envio e divulgação.');
    }
    if(actor.sujeito_id&&actor.sujeito_tipo!=='coletivo_informal'&&body.autoriza_publicacao!==true)throw new ActivityError(422,'Autorize a divulgação desta versão antes de enviar.');
    if(row.estado_editorial==='enviada')return row;
    if(row.estado_editorial!=='rascunho')throw new ActivityError(409,'Esta atividade não pode ser enviada neste estado.');
    validateDraft({titulo:row.titulo,descricao:row.descricao,inicio_previsto:row.inicio_previsto,orientacao_acesso:row.orientacao_acesso,referencia_oficial:row.referencia_oficial},await draftValidationClock(sql,row,now()));
    if(organizationId&&organizationAuthority)await recordOrganizationConsent(sql,row,actor.id,organizationId,organizationAuthority.id);
    if(actor.sujeito_id&&actor.sujeito_tipo!=='coletivo_informal')await recordPersonConsent(sql,row,actor.id,actor.sujeito_id);
    const sent=dto((await sql.query<Row>(`update public.atividades set estado_editorial='enviada',atualizada_em=clock_timestamp() where id=$1 returning ${columns}`,[row.id])).rows[0]);
    await sql.query("insert into public.eventos_editoriais (objeto_tipo,objeto_id,acao,executada_por_conta_id,estado_anterior,estado_novo) values('atividade',$1,'atividade_enviada',$2,'rascunho','enviada')",[row.id,actor.id]);return sent;
   }, id);
  },
  async review(id:string,input:unknown){
   const command=validateReview(input);const metadata=JSON.stringify({tipo:'revisao.v1',...command});
   return run('editorial',async(sql,actor)=>{
    const row=await load(sql,actor,id,true);
    requireCoordination(row);
    if(row.versao_submetida!==command.versao_esperada)throw new ActivityError(409,'A versão mudou. Recarregue antes de revisar.');
    const history=(await sql.query<{executada_por_conta_id:string|null;justificativa_restrita:string}>("select executada_por_conta_id,justificativa_restrita from public.eventos_editoriais where objeto_tipo='atividade' and objeto_id=$1 and acao like 'atividade_revisao_%'",[row.id])).rows;
    const previous=history.find(event=>{try{const meta=JSON.parse(event.justificativa_restrita);return meta.tipo==='revisao.v1'&&meta.pedido_id===command.pedido_id;}catch{return false;}});
    if(previous){const {conteudo_sha256:ignored,...core}=JSON.parse(previous.justificativa_restrita);void ignored;if(previous.executada_por_conta_id!==actor.id||JSON.stringify(core)!==metadata)throw new ActivityError(409,'Identificador de pedido já utilizado.');if(command.acao==='aprovar')await requireAuthorization(sql,row,command.autorizacao_id);return {...row,repetida:true};}
    const transitions:Record<ReviewAction,{from:string[];to:PrivateActivity['estado_editorial']}>= {iniciar:{from:['enviada'],to:'em_revisao'},aprovar:{from:['em_revisao'],to:'aprovada'},devolver:{from:['enviada','em_revisao'],to:'devolvida'},rejeitar:{from:['enviada','em_revisao'],to:'rejeitada'}};
    const transition=transitions[command.acao];
    if(row.estado_editorial!==command.estado_esperado||!transition.from.includes(row.estado_editorial))throw new ActivityError(409,'O estado mudou ou não permite esta decisão.');
    if(command.acao==='aprovar')await requireAuthorization(sql,row,command.autorizacao_id);
    const result=dto((await sql.query<Row>(`update public.atividades set estado_editorial=$2,atualizada_em=clock_timestamp() where id=$1 returning ${columns}`,[row.id,transition.to])).rows[0]);
    const auditMetadata=command.acao==='aprovar'?JSON.stringify({...JSON.parse(metadata),conteudo_sha256:approvedContentHash(row)}):metadata;
    await sql.query("insert into public.eventos_editoriais (objeto_tipo,objeto_id,acao,executada_por_conta_id,estado_anterior,estado_novo,justificativa_restrita) values('atividade',$1,$2,$3,$4,$5,$6)",[row.id,'atividade_revisao_'+transition.to,actor.id,row.estado_editorial,transition.to,auditMetadata]);
    if(command.acao==='aprovar'&&row.numero_versao_publicada)return publishApproved(sql,actor,result,command,true);
    return {...result,repetida:false};
   }, id);
  },
  async editorialDecision(id:string,input:unknown){
   const body=objectInput(input,['acao','versao_esperada','pedido_id','motivo']);
   if(!['aprovar_publicacao','rejeitar'].includes(String(body.acao)))throw new ActivityError(422,'Decisão inválida.');
   objectInput(body,['acao','versao_esperada','pedido_id',...(body.acao==='rejeitar'?['motivo']:[])]);
   const command=validatePublish({versao_esperada:body.versao_esperada,pedido_id:body.pedido_id});
   return run('editorial',async(sql,actor)=>{
    const row=await load(sql,actor,id,true);
    requireCoordination(row);
    if(row.versao_submetida!==command.versao_esperada)throw new ActivityError(409,'A versão mudou. Recarregue antes de decidir.');
    const service=createActivityService({verifyUser,transaction:operation=>operation(sql),now});
    if(body.acao==='aprovar_publicacao'&&row.estado_editorial==='publicada')return service.publish(id,command);
    if(body.acao==='rejeitar'){
     let expected:string=row.estado_editorial;
     if(row.estado_editorial==='rejeitada'){
      const previous=(await sql.query<{justificativa_restrita:string}>("select justificativa_restrita from public.eventos_editoriais where objeto_tipo='atividade' and objeto_id=$1 and acao='atividade_revisao_rejeitada'",[id])).rows;
      const original=previous.flatMap(event=>{try{const m=JSON.parse(event.justificativa_restrita);return m.tipo==='revisao.v1'&&m.pedido_id===command.pedido_id?[m]:[];}catch{return [];}});
      if(original.length!==1)throw new ActivityError(409,'Esta atividade já foi rejeitada.');
      expected=original[0].estado_esperado;
     }
     return service.review(id,{...command,acao:'rejeitar',estado_esperado:expected,motivo:body.motivo});
    }
    if(!['enviada','em_revisao','aprovada'].includes(row.estado_editorial))throw new ActivityError(409,'Envie a atividade para revisão antes de aprovar.');
    const authorization=await versionAuthorization(sql,row);
    if(row.estado_editorial==='enviada')await service.review(id,{acao:'iniciar',versao_esperada:row.versao_submetida,estado_esperado:'enviada',pedido_id:randomUUID()});
    if(row.estado_editorial!=='aprovada')await service.review(id,{acao:'aprovar',versao_esperada:row.versao_submetida,estado_esperado:'em_revisao',autorizacao_id:authorization,pedido_id:randomUUID()});
    const owner=(await sql.query<{sujeito_id:string;organizacao_id:string|null}>('select sujeito_id,organizacao_id from public.atividades where id=$1',[row.id])).rows[0];
    if(owner.organizacao_id===null)await initialPersonCuration(sql,owner.sujeito_id,row.id,actor.id,command.pedido_id);
    return service.publish(id,command);
   }, id);
  },
  async withdraw(id:string,input:unknown){
   const command=validateWithdrawal(input),metadata=JSON.stringify({tipo:'retirada.v1',...command});
   return run('editorial',async(sql,actor)=>{
    const row=await load(sql,actor,id,true);if(row.versao_submetida!==command.versao_esperada)throw new ActivityError(409,'A versão mudou. Recarregue antes de retirar.');
    const history=(await sql.query<{executada_por_conta_id:string;justificativa_restrita:string}>("select executada_por_conta_id,justificativa_restrita from public.eventos_editoriais where objeto_tipo='atividade' and objeto_id=$1 and acao='atividade_retirada'",[row.id])).rows;
    const previous=history.find(e=>{try{return JSON.parse(e.justificativa_restrita).pedido_id===command.pedido_id;}catch{return false;}});
    if(previous){if(row.estado_editorial!=='retirada'||previous.executada_por_conta_id!==actor.id||previous.justificativa_restrita!==metadata)throw new ActivityError(409,'Identificador de pedido já utilizado.');return {...row,repetida:true};}
    if(!row.numero_versao_publicada||row.estado_editorial==='retirada')throw new ActivityError(409,'Não há publicação disponível para retirar.');
    const result=dto((await sql.query<Row>(`update public.atividades set estado_editorial='retirada',apoios_abertos=false,atualizada_em=clock_timestamp() where id=$1 returning ${columns}`,[row.id])).rows[0]);
    await sql.query("insert into public.eventos_editoriais(objeto_tipo,objeto_id,acao,executada_por_conta_id,estado_anterior,estado_novo,justificativa_restrita) values('atividade',$1,'atividade_retirada',$2,$3,'retirada',$4)",[row.id,actor.id,row.estado_editorial,metadata]);return {...result,repetida:false};
   }, id);
  },
  async publish(id:string,input:unknown){
   const command=validatePublish(input);
   return run('editorial',async(sql,actor)=>{
    const row=await load(sql,actor,id,true);
    if(row.versao_submetida!==command.versao_esperada||!['aprovada','publicada'].includes(row.estado_editorial))throw new ActivityError(409,'Estado ou versão não permite publicação.');
    return publishApproved(sql,actor,row,command);
   }, id);
  },
 };
}
export const activities=createActivityService();
export async function activityResponse(operation:()=>Promise<unknown>){
 try{return Response.json(await operation(),{headers:privateHeaders});}catch(error){return Response.json({message:error instanceof ActivityError?error.message:'Serviço indisponível. Tente novamente.'},{status:error instanceof ActivityError?error.status:503,headers:privateHeaders});}
}
export async function activityMutation(request:Request,action:'create'|'convertIdea'|'update'|'submit'|'review'|'publish'|'withdraw'|'schedule'|'createRecord'|'addEvidence'|'recordSend'|'recordReview'|'revokeAuthorization'|'contestRecord'|'editorialDecision'|'registerRealization'|'decideRealization',id?:string){
 return handleMutation(request,appOrigin(),async input=>{
  try{
   let service=activities;
   if((action==='create'||action==='convertIdea')&&input&&typeof input==='object'&&!Array.isArray(input)&&Object.hasOwn(input,'presenca')){
    const {presenca,...content}=input as Record<string,unknown>;if(typeof presenca!=='string')throw new ActivityError(422,'Escolha uma presença válida.');identifier(presenca);
    service=createActivityService({subjectId:presenca});input=content;
   }
   if(action==='registerRealization'){const registro=await service.registerRealization(id!,input);return {message:'Evidência registrada e enviada para revisão editorial.',registro,next:'/dashboard/pessoa-fisica?registro=enviado'};}
   if(action==='convertIdea'){const atividade=await service.convertIdea(id!,input);return {message:atividade.repetida?'Rascunho recuperado.':'Rascunho privado criado a partir da ideia.',atividade,next:'/dashboard/atividade/'+atividade.id};}
   if(action==='decideRealization'){const registro=await service.decideRealization(id!,input);return {message:'Decisão sobre o relato registrada.',registro,next:'/admin/atividades'};}
   if(action==='editorialDecision'){const atividade=await service.editorialDecision(id!,input);return {message:atividade.estado_editorial==='publicada'?'Atividade aprovada e publicada.':'Atividade rejeitada.',atividade,next:'/admin/atividades'};}
   if(action==='contestRecord'){const contestacao=await service.contestRecord(id!,input);return {message:'Divergência registrada, sem conclusão consensual.',contestacao,next:'/dashboard/atividade/'+id};}
   if(action==='revokeAuthorization'){const revogacao=await service.revokeAuthorization(id!,input);return {message:'Autorização revogada.',revogacao,next:'/dashboard/atividade/'+id};}
   if(action==='recordSend'||action==='recordReview'){
    if(action==='recordSend')objectInput(input,['pedido_id','estado_esperado','conteudo_esperado']);
    else if((input as {acao?:unknown})?.acao==='enviar')throw new ActivityError(403,'Envio exclusivo da organização.');
    const registro=await service.recordTransition(id!,action==='recordSend'?{...input as object,acao:'enviar'}:input);return {message:'Transição do registro registrada.',registro,next:'/dashboard/atividade/'+id};
   }
   if(action==='addEvidence'){const evidencia=await service.addEvidence(id!,input);return {message:'Referência privada registrada.',evidencia,next:'/dashboard/atividade/'+id};}
   if(action==='createRecord'){const registro=await service.createRecord(id!,input);return {message:'Declaração privada registrada.',registro,next:'/dashboard/atividade/'+id};}
   const activity=action==='schedule'?await service.schedule(id!,input):action==='create'?await service.create(input):action==='update'?await service.update(id!,input):action==='review'?await service.review(id!,input):action==='publish'?await service.publish(id!,input):action==='withdraw'?await service.withdraw(id!,input):await service.submit(id!,input);
   return {message:action==='schedule'?'Programação atualizada.':action==='withdraw'?'Publicação retirada.':action==='publish'?'Snapshot da versão aprovada publicado.':action==='review'?'Decisão editorial registrada.':action==='submit'?'Atividade enviada. Ela continua privada.':('repetida' in activity&&activity.repetida?'Rascunho recuperado.':'Rascunho salvo.'),atividade:activity,next:'/dashboard/atividade/'+activity.id};
  }catch(error){if(error instanceof ActivityError)throw new FlowError(error.status,error.message,error.fields);throw error;}
 },8192,action==='update'?'PATCH':'POST');
}
