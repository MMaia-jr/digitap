// @vitest-environment jsdom
import {fireEvent,render,screen,waitFor} from '@testing-library/react';
import {expect,it,vi} from 'vitest';
import {CooperationPanel} from '../../src/components/CooperationPanel';

vi.mock('next/navigation',()=>({useRouter:()=>({refresh:()=>{}})}));

it('accepts form input in Brazilian notation and sends exact cents',async()=>{
 const fetcher=vi.fn().mockResolvedValue({status:422,ok:false,json:async()=>({message:'Retorno do servidor'})});
 vi.stubGlobal('fetch',fetcher);
 try{
  render(<CooperationPanel activity="episode" initial={[{
   names:[{id:'loja',nome_publico:'Loja'},{id:'tecnica',nome_publico:'Pessoa técnica'}],
   requester:'loja',provider:'tecnica',subject:'tecnica',history:[],state:'sem proposta',ownPublicRecord:undefined,
  }]}/>);
  expect(screen.getByLabelText('Ação')).toBeTruthy();
  fireEvent.change(screen.getByLabelText('Condições, responsabilidades e prazo'),{target:{value:'Reparo fictício em bancada.'}});
  fireEvent.change(screen.getByLabelText('Validade da proposta'),{target:{value:'2026-12-02'}});
  fireEvent.change(screen.getByLabelText('Valor em reais'),{target:{value:'240,05'}});
  fireEvent.click(screen.getByRole('button',{name:'Registrar manifestação'}));
  await waitFor(()=>expect(fetcher).toHaveBeenCalledOnce());
  expect(JSON.parse(fetcher.mock.calls[0][1].body)).toMatchObject({amount:24005,expected:0,kind:'proposta',expires:'2026-12-02'});
 }finally{vi.unstubAllGlobals();}
});
