import 'server-only';
import {withTransaction,type Transaction} from '../database.server';
import {ActivityError} from '../activities/domain';
import {ownedProfile} from '../queries/profiles.server';
import {createPrivateMcpHttp} from './mcp-public.server';
import {memoryView,type MemoryRow} from './read.server';
import {createPrivateMemoryReader,type PrivateMemoryPrincipal} from './service.server';
import {createBetaGrantAuthority} from './mcp-beta-grants.server';

export const betaOrigin='https://digitap-beta-fechado-20261116.vercel.app';
const resourcePath='/api/mcp/g3';
type Authority=Pick<Parameters<typeof createPrivateMemoryReader>[0],'loadGrant'> & {
 verifyClient:(credential:string)=>Promise<(PrivateMemoryPrincipal&{audience:string})|null>;
 transaction?:Transaction;
};
type NativeVersion=MemoryRow&{conta_id:string;pedido_id:string;conteudo_sha256:string};

export function createBetaPrivateMcp({verifyClient,loadGrant,transaction=withTransaction}:Authority,origin=betaOrigin){
 const verify=async(bearer:string)=>{
  const evidence=await verifyClient(bearer);
  return evidence?.audience===origin+resourcePath?evidence:null;
 };
 const reader=createPrivateMemoryReader({
  verifyClient:verify,
  loadGrant:async key=>{
   const grant=await loadGrant(key);
   if(!grant)return null;
   const holder=await transaction(sql=>ownedProfile(sql,key.holderUserId,key.subjectId));
   return holder?.conta_id===key.accountId?grant:null;
  },
  readVersion:({id,version,subjectId})=>transaction(async sql=>{
   const {rows}=await sql.query<NativeVersion>(`select m.*,s.nome_publico,s.tipo
     from public.registros_memoria m join public.sujeitos_publicadores s on s.id=m.sujeito_id
     where m.id=$1 and m.versao=$2 and m.sujeito_id=$3 and m.publica=false`,[id,version,subjectId]);
   const row=rows[0];
   if(!row)throw new ActivityError(404,'Memória não encontrada.');
   const view=await memoryView(sql,row);
   return {...view,provenance:{authorAccountId:row.conta_id,operationId:row.pedido_id,digest:row.conteudo_sha256}};
  }),
 });
 return createPrivateMcpHttp({origin,resourcePath,readPrivateMemory:reader.read,
  admit:async bearer=>{
   const principal=await verify(bearer);
   return principal?.accountActive===true&&principal.holderLinkActive===true;
  },
 });
}

export function createPersistentBetaPrivateMcp(origin:string,transaction:Transaction=withTransaction){
 const authority=createBetaGrantAuthority(origin+resourcePath,transaction);
 return createBetaPrivateMcp({transaction,loadGrant:authority.loadGrant,verifyClient:async bearer=>{
  const principal=await authority.verifyClient(bearer);
  if(!principal)return null;
  const holder=await transaction(sql=>ownedProfile(sql,principal.holderUserId,principal.subjectId));
  return holder?.conta_id===principal.accountId?{...principal,accountActive:true,holderLinkActive:true}:null;
 }},origin);
}
