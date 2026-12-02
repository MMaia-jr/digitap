// @vitest-environment jsdom
import React from 'react';
import {cleanup,fireEvent,render,screen} from '@testing-library/react';
import {afterEach,expect,it,vi} from 'vitest';
import {ProposalForm} from '../../src/components/ProposalForm';
afterEach(()=>{cleanup();vi.unstubAllGlobals();});
it('mostra o corpo e destinatário; só chama interpretação depois da confirmação humana',async()=>{
 const data={id:'22222222-2222-4222-8222-222222222222',digest:'a'.repeat(64),payload:{text:'Minha intenção privada'},recipient:'Vercel AI Gateway → Moonshot AI',purpose:'Revisão humana',expiresAt:'2030-01-01T00:00:00Z',sources:{}};
 const f=vi.fn(async(_url:unknown,init?:RequestInit)=>JSON.parse(String(init?.body)).action==='prepare'?Response.json({operation:data}):Response.json({interpretacao:{estado:'revisao_humana_pendente',verificacao:'nao_verificada',dados:{sujeitos:[],projetos:[],atividades:[],capacidades:[],relacoes:[],fontes:[],informacoes_nao_verificadas:[]}}}));
 vi.stubGlobal('fetch',f);render(<ProposalForm canInterpret/>);
 fireEvent.change(screen.getByLabelText('Sua proposta'),{target:{value:data.payload.text}});fireEvent.click(screen.getByRole('button',{name:'Interpretar proposta'}));
 await screen.findByRole('region',{name:'Dados desta operação'});expect(f).toHaveBeenCalledOnce();expect(screen.getByText(data.recipient)).toBeTruthy();
 fireEvent.click(screen.getByLabelText(/Conferi os dados/));fireEvent.click(screen.getByRole('button',{name:'Autorizar esta operação e interpretar'}));
 await screen.findByRole('heading',{name:'Prévia para revisão humana'});expect(f).toHaveBeenCalledTimes(2);expect(JSON.parse(String(f.mock.calls[1][1]?.body))).toMatchObject({action:'interpret',confirm:true,operationId:data.id,digest:data.digest});
});
