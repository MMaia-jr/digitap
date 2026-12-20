import {afterEach,expect,it,vi} from 'vitest';
vi.mock('server-only',()=>({}));
vi.mock('../../src/lib/supabase/config.server',()=>({appOrigin:()=> 'http://127.0.0.1:3215',mutationOrigins:(origin:string)=>[origin]}));
import {activities} from '../../src/lib/activities/service.server';
import {ActivityError} from '../../src/lib/activities/domain';
import {POST} from '../../src/app/api/atividades/[id]/realizacao/route';
const id='30000000-0000-4000-8000-000000000071';
const registro={id:'40000000-0000-4000-8000-000000000072',repetida:false};
const input={pedido_id:'50000000-0000-4000-8000-000000000073',versao_esperada:3,relato:'Relato sintético da oficina, registrado para recuperar e acompanhar depois.',participantes:12,autoriza_publicacao:true};
function request(){return new Request(`http://127.0.0.1:3215/api/atividades/${id}/realizacao`,{method:'POST',headers:{origin:'http://127.0.0.1:3215','content-type':'application/json'},body:JSON.stringify(input)});}
afterEach(()=>vi.restoreAllMocks());
it('API devolve o registro e o destino de acompanhamento pela atividade, não pelo ID do registro',async()=>{
 const save=vi.spyOn(activities,'registerRealization').mockResolvedValue(registro);
 const response=await POST(request(),{params:Promise.resolve({id})});
 expect(response.status).toBe(200);expect(response.headers.get('cache-control')).toContain('no-store');
 expect(save).toHaveBeenCalledWith(id,input);
 expect(await response.json()).toMatchObject({registro,next:`/dashboard/atividade/${id}#realizacao-atividade`});
});
it.each([401,404,409,422,503])('API preserva falha %s sem destino de sucesso',async(status)=>{
 vi.spyOn(activities,'registerRealization').mockRejectedValue(new ActivityError(status,'Não foi possível registrar.'));
 const response=await POST(request(),{params:Promise.resolve({id})});
 expect(response.status).toBe(status);expect(await response.json()).toEqual({message:'Não foi possível registrar.'});
});
