import 'server-only';
import {createHash} from 'node:crypto';
import {withTransaction,type Transaction} from '../database.server';
import type {PrivateMemoryGrant,PrivateMemoryPrincipal} from './service.server';

type GrantKey=Pick<PrivateMemoryPrincipal,'holderUserId'|'accountId'|'subjectId'|'clientId'|'sessionId'|'grantId'>;
type GrantRow={id:string;titular_id:string;conta_id:string;sujeito_id:string;cliente_id:string;
 memoria_id:string;versao:number;finalidade:string;expira_em:Date;audiencia:string};
const live=`select id,titular_id,conta_id,sujeito_id,cliente_id,memoria_id,versao,finalidade,expira_em,audiencia
 from public.concessoes_leitura_memoria
 where audiencia=$1 and revogada_em is null and expira_em>clock_timestamp()`;

export function createBetaGrantAuthority(audience:string,transaction:Transaction=withTransaction){
 return {
  async verifyClient(token:string){
   if(!/^g3_[A-Za-z0-9_-]{43}$/.test(token))return null;
   const fingerprint=createHash('sha256').update(token).digest('hex');
   const {rows:[row]}=await transaction(sql=>sql.query<GrantRow>(`${live} and credencial_sha256=$2`,[audience,fingerprint]));
   if(!row)return null;
   // For this scoped bearer, sessionId binds the credential lifetime. MCP sessions are stateless.
   // The native owner/account lookup in createBetaPrivateMcp decides whether content may be read.
   return {holderUserId:row.titular_id,accountId:row.conta_id,subjectId:row.sujeito_id,clientId:row.cliente_id,
    sessionId:row.id,grantId:row.id,audience:row.audiencia};
  },
  async loadGrant(key:GrantKey):Promise<PrivateMemoryGrant|null>{
   if(key.sessionId!==key.grantId)return null;
   const {rows:[row]}=await transaction(sql=>sql.query<GrantRow>(`${live}
      and id=$2 and titular_id=$3 and conta_id=$4 and sujeito_id=$5 and cliente_id=$6`,
   [audience,key.grantId,key.holderUserId,key.accountId,key.subjectId,key.clientId]));
   return row?{...key,purpose:row.finalidade,expiresAt:row.expira_em.getTime(),revokedAt:null,
    selections:[{id:row.memoria_id,version:row.versao}]}:null;
  },
 };
}
