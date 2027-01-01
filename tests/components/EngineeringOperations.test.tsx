// @vitest-environment jsdom
import {it,expect,vi} from 'vitest';
import {render,screen,cleanup} from '@testing-library/react';
import {EngineeringOperations} from '../../src/components/EngineeringOperations';

it('shows owner recovery without offering another execution',async()=>{
 vi.stubGlobal('fetch',vi.fn().mockResolvedValue({ok:true,json:async()=>({operacoes:[
  {id:'op',estado:'incerta',escopo:{ref:'patch',destino:'main'},recibos:[]}
 ]})}));
 try{
  render(<EngineeringOperations/>);
  expect(await screen.findByText('Confirmar merge observado')).toBeTruthy();
  expect(screen.queryByText('Reservar execução')).toBeNull();
 }finally{cleanup();vi.unstubAllGlobals();}
});
