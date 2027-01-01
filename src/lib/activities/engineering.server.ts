import 'server-only';
import {execFileSync} from 'node:child_process';
import {readFile,realpath} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join,dirname,basename} from 'node:path';
import {createHash} from 'node:crypto';
import {withTransaction,type Sql} from '../database.server';
import {authorize,AccessError,type AccessAccount} from '../auth/permissions.server';
import {createGateway} from '../auth/gateway.server';
import {userClient} from '../supabase/server';
import {adminClient} from '../supabase/admin.server';
import {FlowError} from '../auth/flow.server';
import {advance,checkMerge,command,proposal,type Scope} from './engineering';

function conflict():never{throw new FlowError(409,'Confira o recibo, a validade e as referências antes de prosseguir.');}

async function admin<T>(work:(sql:Sql,owner:string)=>Promise<T>){
 try{
  return await withTransaction(async sql=>{
   const user=await createGateway(await userClient(),adminClient,()=>{}).currentUser();
   const account=(await sql.query<AccessAccount & {id:string}>(
    'select id,auth_user_id,papel,situacao,organizacao_id from public.contas_acesso where auth_user_id=$1 for share',[user?.id])).rows[0];
   await authorize({verifyUser:async()=>user,findAccount:async()=>account},{action:'administracao'});
   return work(sql,account.id);
  });
 }catch(e){
  if(e instanceof AccessError)throw new FlowError(e.status,e.message);
  if(e instanceof FlowError)throw e;
  throw new FlowError(503,'Operações indisponíveis. Consulte o recibo antes de repetir.');
 }
}

// Only observe a locally provisioned disposable fixture. HTTP never writes Git refs.
export async function observe(scope:Scope){
 const path=process.env.DIGITAP_MERGE_FIXTURE;
 if(!path||process.env.NODE_ENV==='production')return conflict();
 const root=await realpath(path);
 if(dirname(root)!==await realpath(tmpdir())||!basename(root).startsWith('digitap-merge-'))return conflict();
 const git=(...args:string[])=>execFileSync('/usr/bin/git',args,{
  cwd:root,env:{NODE_ENV:'test',PATH:'/usr/bin:/bin',GIT_CONFIG_NOSYSTEM:'1',GIT_CONFIG_GLOBAL:'/dev/null'},
  encoding:'utf8',stdio:['ignore','pipe','ignore'],timeout:2000
 }).trim();
 const head=(name:string)=>git('show-ref','--verify','--hash','refs/heads/'+name);
 const manifest=proposal.parse(JSON.parse(await readFile(join(root,'escopo.json'),'utf8')));
 checkMerge(scope,manifest,true);
 const live={...manifest,base:head(scope.destino),candidato:head(scope.ref)};
 if(live.base===scope.base)git('merge-base','--is-ancestor',scope.base,live.candidato);
 return live;
}

export function receipts(id?:string){
 if(id!==undefined&&!proposal.shape.atividade_id.safeParse(id).success)throw new FlowError(422,'ID inválido.');
 return admin(async(sql,owner)=>(await sql.query(
  `select id,escopo,estado,recibos,autorizacao,validade>clock_timestamp() as vigente
   from public.operacoes_engenharia where titular=$1 and ($2::uuid is null or id=$2)
   order by estado in ('pendente','aprovada','incerta') desc,criada desc`,[owner,id??null])).rows);
}

export async function operate(input:unknown){
 const parsed=command.safeParse(input);
 if(!parsed.success)throw new FlowError(422,'Confira os campos, hashes e prazo UTC.');
 const c=parsed.data;
 return admin(async(sql,owner)=>{
  const hash=createHash('sha256').update(JSON.stringify(c)).digest('hex');
  await sql.query('select pg_advisory_xact_lock(hashtextextended($1,0))',[owner]);
  const previous=(await sql.query(`select id,r from public.operacoes_engenharia,
   lateral jsonb_array_elements(recibos) r where titular=$1 and r->>'pedido_id'=$2`,[owner,c.pedido_id])).rows[0];
  if(previous){
   if(previous.r.hash!==hash)return conflict();
   return {message:'Pedido já registrado. Consulte o estado atual antes de agir.',id:previous.id,recibo:previous.r};
  }
  const receipt={pedido_id:c.pedido_id,autor:owner,hash,acao:c.acao,motivo:'motivo' in c?c.motivo:null};
  let id:string,estado:string;
  let before:string|null=null;
  if(c.acao==='propor'){
   estado='pendente';
   const p=c.escopo;
   id=(await sql.query(`insert into public.operacoes_engenharia(atividade_id,titular,escopo,validade,recibos)
    values($1,$2,$3,$4,jsonb_build_array($5::jsonb||jsonb_build_object('em',clock_timestamp()))) returning id`,
    [p.atividade_id,owner,p,p.validade,{...receipt,estado}])).rows[0].id;
  }else{
   id=c.id;
   const row=(await sql.query(`select *,validade>clock_timestamp() as vigente from public.operacoes_engenharia
    where id=$1 and titular=$2 for update`,[id,owner])).rows[0];
   if(!row)return conflict();
   if(c.acao==='executar'){
    const mandate=await sql.query(`select a.id from public.autorizacoes_publicacao a
     join public.operacoes_engenharia o on o.autorizacao=a.id and a.objeto_id=o.id
     where o.id=$1 and o.titular=$2 and a.objeto_tipo='operacao'
      and a.papel_autorizante=o.titular::text and a.comprovante_restrito=o.escopo::text
      and a.escopo_autorizado=array['merge:ff-only'] and a.situacao='vigente'
      and a.revogada_em is null and a.autorizada_em<=clock_timestamp()
      and a.validade_ate=o.validade and a.validade_ate>clock_timestamp() for share of a`,[id,owner]);
    if(mandate.rowCount!==1)return conflict();
   }
   before=row.estado;
   let auth=row.autorizacao;
   try{
    estado=advance(row.estado,c.acao);
    const scope=proposal.parse(row.escopo);
    if(c.acao==='aprovar'||c.acao==='executar'){
     checkMerge(scope,await observe(scope),row.vigente);
    }
    if(c.acao==='concluir'||c.acao==='falhar'){
     const live=await observe(scope);
     if(live.base!==(c.acao==='concluir'?scope.candidato:scope.base))return conflict();
    }
   }catch{return conflict();}
   if(c.acao==='aprovar'){
    auth=(await sql.query(`insert into public.autorizacoes_publicacao
     (objeto_tipo,objeto_id,escopo_autorizado,papel_autorizante,comprovante_restrito,autorizada_em,validade_ate)
     select 'operacao',id,array['merge:ff-only'],titular::text,escopo::text,clock_timestamp(),validade
     from public.operacoes_engenharia where id=$1 returning id`,[id])).rows[0].id;
   }
   if(c.acao==='revogar')await sql.query(`update public.autorizacoes_publicacao set situacao='revogada',
    revogada_em=clock_timestamp() where id=$1 and objeto_tipo='operacao' and objeto_id=$2`,[auth,id]);
   await sql.query(`update public.operacoes_engenharia set estado=$2,autorizacao=$3,
    executor=case when $2='incerta' then titular else executor end,
    recibos=recibos||jsonb_build_array($4::jsonb||jsonb_build_object('em',clock_timestamp()))
    where id=$1 returning id`,[id,estado,auth,{...receipt,estado}]).then(result=>{
     if(result.rowCount!==1)conflict();
    });
  }
  await sql.query(`insert into public.eventos_editoriais
   (objeto_tipo,objeto_id,acao,executada_por_conta_id,estado_anterior,estado_novo,justificativa_restrita)
   values('operacao',$1,$2,$3,$4,$5,$6)`,[id,'merge_'+c.acao,owner,before,estado,JSON.stringify(receipt)]);
  return {message:'Operação registrada.',id,estado};
 });
}
