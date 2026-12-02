// Component fixtures for existing review/edit/save regressions. Preparation is
// simulated explicitly; the supplied handler represents the execution/save API.
// Dedicated operation-confirmation tests inspect the complete two-request wire flow.
import {vi} from 'vitest';
import {fireEvent,screen} from '@testing-library/react';
export function withOperationPreparation(handler:(...args:never[])=>unknown){
  return vi.fn(async(input:RequestInfo|URL,init?:RequestInit)=>{
    const url=String(input);
    if(url==='/api/propostas/interpretar'&&init?.body){
      const body=JSON.parse(String(init.body));
      if(body.action==='cancel')return Response.json({message:'Cancelamento solicitado'});
      if(body.action==='prepare')return Response.json({operation:{id:'22222222-2222-4222-8222-222222222222',digest:'a'.repeat(64),payload:{text:body.texto},recipient:'Vercel AI Gateway → Moonshot AI',purpose:'Revisão humana sintética',expiresAt:'2030-01-01T00:00:00Z',sources:{}}});
    }
    return handler(...[input,init] as never[]);
  });
}
export async function confirmOperation(){
  await screen.findByRole('region',{name:'Dados desta operação'});
  fireEvent.click(screen.getByLabelText(/Conferi os dados/));
  fireEvent.click(screen.getByRole('button',{name:'Autorizar esta operação e interpretar'}));
}
