// @vitest-environment jsdom
import {afterEach,beforeEach,expect,it,vi} from 'vitest';
import {cleanup,fireEvent,render,screen,waitFor} from '@testing-library/react';
import {RealizationForm} from '../../src/components/RealizationForm';

const router=vi.hoisted(()=>({push:vi.fn(),refresh:vi.fn()}));
vi.mock('next/navigation',()=>({useRouter:()=>router}));
const id='30000000-0000-4000-8000-000000000071';
const recordId='40000000-0000-4000-8000-000000000072';
const relato='Realizamos uma oficina sintética e registramos os resultados para acompanhamento.';
function submit(){
 fireEvent.change(screen.getByLabelText('O que aconteceu?'),{target:{value:relato}});
 fireEvent.change(screen.getByLabelText('Quantas pessoas participaram?'),{target:{value:'12'}});
 fireEvent.click(screen.getByLabelText(/Autorizo divulgar este relato/));
 fireEvent.submit(screen.getByRole('form',{name:'Registrar que aconteceu'}));
}
beforeEach(()=>vi.clearAllMocks());
afterEach(()=>{cleanup();vi.unstubAllGlobals();});

it('retorna à realização da atividade enviada, preservando IDs e payload',async()=>{
 const fetcher=vi.fn().mockResolvedValue({ok:true,json:async()=>({registro:{id:recordId,repetida:false}})});
 vi.stubGlobal('fetch',fetcher);
 render(<RealizationForm id={id} version={3}/>);submit();
 await waitFor(()=>expect(router.push).toHaveBeenCalledWith(`/dashboard/atividade/${id}#realizacao-atividade`));
 expect(router.refresh).toHaveBeenCalledOnce();
 const [url,options]=fetcher.mock.calls[0];
 expect(url).toBe(`/api/atividades/${id}/realizacao`);
 expect(options.credentials).toBe('same-origin');
 expect(JSON.parse(options.body)).toMatchObject({versao_esperada:3,relato,participantes:12,autoriza_publicacao:true,pedido_id:expect.any(String)});
 expect(router.push.mock.calls[0][0]).not.toContain(recordId);
});

it.each(['http','network','json'])('falha %s permanece no formulário e retry conserva pedido_id',async(kind)=>{
 const failure=kind==='http'?Promise.resolve({ok:false,json:async()=>({message:'Registro indisponível.'})})
  :kind==='json'?Promise.resolve({ok:true,json:async()=>{throw new Error('invalid JSON');}})
  :Promise.reject(new Error('offline'));
 const fetcher=vi.fn().mockReturnValueOnce(failure).mockResolvedValue({ok:true,json:async()=>({registro:{id:recordId,repetida:true}})});
 vi.stubGlobal('fetch',fetcher);
 render(<RealizationForm id={id} version={3}/>);submit();
 await screen.findByRole('alert');
 expect(router.push).not.toHaveBeenCalled();expect(router.refresh).not.toHaveBeenCalled();
 fireEvent.submit(screen.getByRole('form',{name:'Registrar que aconteceu'}));
 await waitFor(()=>expect(router.push).toHaveBeenCalledOnce());
 expect(JSON.parse(fetcher.mock.calls[1][1].body).pedido_id).toBe(JSON.parse(fetcher.mock.calls[0][1].body).pedido_id);
});
