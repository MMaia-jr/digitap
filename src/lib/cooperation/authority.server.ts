import 'server-only';
import {ActivityError} from '../activities/domain';
import type {Sql} from '../database.server';
/** Existing cooperation authority, shared by territorial and commercial contexts. Ownership is checked first. */
export async function requireCooperationAuthority(sql:Sql,presence:{id:string;tipo:string;organizacao_legada_id:string|null}){
 if(presence.tipo==='pessoa_fisica')return;
 const closed=()=>new ActivityError(404,'Cooperação indisponível para esta presença.');
 if(!(await sql.query("select id from public.sujeitos_publicadores where id=$1 and estado='ativo' for share",[presence.id])).rows[0])throw closed();
 if(presence.tipo==='organizacao'&&!(await sql.query("select id from public.organizacoes where id=$1 and estado_validacao='validada' for share",[presence.organizacao_legada_id])).rows[0])throw closed();
}
