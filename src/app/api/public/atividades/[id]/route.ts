import {randomUUID} from 'node:crypto';
import {createPublicQueries,publicActivities,publicResponse} from '../../../../../lib/queries/public.server';
import {protectedDetailTransaction} from '../../../../../lib/database.server';
import {detailWitness} from '../../../../../lib/sql-tls-observation.mjs';

export const runtime='nodejs';
export async function GET(request:Request,{params}:{params:Promise<{id:string}>}){
 const {id}=await params;
 const challenge=request.headers.get('x-digitap-qualification');
 if(challenge===null)return publicResponse(async()=>({atividade:await publicActivities.get(id)}));

 const refuse=()=>Response.json({message:'Qualificação indisponível.'},{status:503,headers:{'cache-control':'no-store'}});
 if(!/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(challenge))return refuse();
 const witness=detailWitness(id);
 let committed=false;
 const transaction=protectedDetailTransaction(request,id,witness.require,()=>{committed=true;});
 if(!transaction)return refuse();
 const activities=createPublicQueries({transaction,observeDetailRows:witness.observe});
 const response=await publicResponse(async()=>({atividade:await activities.get(id)}));
 if(!committed||response.status!==404)return refuse();
 const receipt=randomUUID();
 response.headers.set('cache-control','no-store');
 response.headers.set('x-digitap-qualification-receipt',challenge+'.'+receipt);
 console.info('beta_detail_sql_tls_verified',{challenge,receipt,rawRows:0,command:'COMMIT'});
 return response;
}
