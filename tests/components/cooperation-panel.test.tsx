// @vitest-environment jsdom
import {cleanup,fireEvent,render,screen,waitFor} from '@testing-library/react';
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

it('envia a negociação específica e mantém âncora/origem pelo localizador histórico',async()=>{
 cleanup();const fetcher=vi.fn().mockResolvedValue({status:422,ok:false,json:async()=>({message:'Retorno sintético'})});vi.stubGlobal('fetch',fetcher);
 try{
  render(<CooperationPanel activity="episode" initial={[{negotiationId:'c1',names:[{id:'a',nome_publico:'A'},{id:'b',nome_publico:'B'}],requester:'a',provider:'b',subject:'b',ownPublicRecord:undefined,state:'aceita',history:[{sequence:1,legacySequence:81,version:1,kind:'realizacao',subject:'b',created:'2026-12-01T12:00:00Z',payload:{text:'Entrega'},hasPublicReference:false}]}]}/>);
  expect(document.getElementById('realizacao-81')).toBeTruthy();
  expect(screen.getByRole('link',{name:'Relacionar à minha capacidade'}).getAttribute('href')).toContain('registro=81');
  fireEvent.change(screen.getByLabelText('O que você declara'),{target:{value:'Outra entrega sintética.'}});
  fireEvent.change(screen.getByLabelText('Data da ocorrência'),{target:{value:'2026-12-01'}});
  fireEvent.click(screen.getByRole('button',{name:'Registrar manifestação'}));
  await waitFor(()=>expect(fetcher).toHaveBeenCalledOnce());expect(JSON.parse(fetcher.mock.calls[0][1].body)).toMatchObject({negotiationId:'c1',kind:'realizacao'});
 }finally{vi.unstubAllGlobals();cleanup();}
});
