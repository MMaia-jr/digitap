import {betaOrigin,createPersistentBetaPrivateMcp} from '../../../../lib/memory/mcp-private-beta.server';

export const runtime='nodejs';
export const dynamic='force-dynamic';
export const maxDuration=30;

export async function POST(request:Request){
 const host=process.env.VERCEL_URL;
 const origin=process.env.G3_QUALIFICATION_ORIGIN;
 if(process.env.VERCEL!=='1'||process.env.APP_ORIGIN!==betaOrigin||
    !host||! /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.vercel\.app$/.test(host)||
    origin!==`https://${host}`||origin===betaOrigin){
  return new Response(null,{status:404,headers:{'Cache-Control':'no-store'}});
 }
 return createPersistentBetaPrivateMcp(origin)(request);
}
