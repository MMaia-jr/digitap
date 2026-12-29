import 'server-only';
import { FlowError, type FlowResult } from './flow.server';
import { mutationOrigins } from '../supabase/config.server';
export const privateHeaders = { 'Cache-Control':'private, no-store, max-age=0', 'Pragma':'no-cache', 'Referrer-Policy':'no-referrer' };
export async function handleMutation(request: Request, origin: string, execute: (input: unknown) => Promise<FlowResult>, maxBytes=8192, method: 'POST' | 'PATCH'='POST'): Promise<Response> {
  const json=(value: unknown,status=200)=>Response.json(value,{status,headers:privateHeaders});
  try {
    if(request.method!==method) return json({message:'Método não permitido.'},405);
    const requestedOrigin=request.headers.get('origin');
    const selected=requestedOrigin===origin?origin:mutationOrigins(origin).find(allowed=>allowed===requestedOrigin);
    if(!selected||(request.headers.get('host')!==null&&request.headers.get('host')!==new URL(selected).host)||request.headers.get('sec-fetch-site')==='cross-site') throw new FlowError(403,'Origem não permitida.');
    if(request.headers.get('content-type')?.split(';')[0].trim()!=='application/json') throw new FlowError(415,'Envie JSON.');
    const reader=request.body?.getReader();
    if(!reader) throw new FlowError(400,'Pedido inválido.');
    let size=0;let body='';const decoder=new TextDecoder();
    for(;;){
      const chunk=await reader.read();if(chunk.done) break;
      size+=chunk.value.byteLength;
      if(size>(Number.isSafeInteger(maxBytes)&&maxBytes>=1&&maxBytes<=262144?maxBytes:8192)){await reader.cancel();throw new FlowError(413,'Pedido muito grande.');}
      body+=decoder.decode(chunk.value,{stream:true});
    }
    body+=decoder.decode();let input:unknown;
    try{input=JSON.parse(body);}catch{throw new FlowError(400,'Pedido inválido.');}
    return json(await execute(input));
  } catch(error) {
    if(error instanceof FlowError) return json({message:error.message,...(error.fields?{fields:error.fields}:{})},error.status);
    return json({message:'Serviço indisponível. Tente novamente.'},503);
  }
}
