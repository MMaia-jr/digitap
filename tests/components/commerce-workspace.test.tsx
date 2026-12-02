// @vitest-environment jsdom
import {it,expect,vi,afterEach} from 'vitest';
import {render,screen,fireEvent,waitFor,cleanup} from '@testing-library/react';
import {CommerceWorkspace} from '../../src/components/CommerceWorkspace';
import type {CommerceView} from '../../src/lib/commerce/service.server';
afterEach(cleanup);
it('comprador prepara pedido sem projeto e recebe confirmação persistida do serviço',async()=>{
 const fetcher=vi.fn(async(url:string)=>({ok:true,json:async()=>({message:'Pedido salvo',result:url.includes('action=list')?[]:url.includes('action=read')?{id:'pedido',version:1,state:'draft',isBuyer:true,buyer:'comprador',selectedProvider:null,selectedQuote:null,origin:null,access:[],quotes:[],names:[],demand:{title:'Abastecimento semanal',deliveryFrom:'2026-12-01',deliveryBy:'2026-12-03',quality:'Frescos',items:[{description:'Tomate',quantityMilli:50000,unit:'kg'}],baseline:null}}:{id:'pedido',version:1}})}));vi.stubGlobal('fetch',fetcher);
 render(<CommerceWorkspace presences={[{id:'comprador',name:'Comprador de teste'}]} initial={[]} mode="buy"/>);
 fireEvent.change(screen.getByLabelText('O que precisa comprar?'),{target:{value:'Abastecimento semanal'}});
 fireEvent.change(screen.getByLabelText('Receber a partir de'),{target:{value:'2026-12-01'}});
 fireEvent.change(screen.getByLabelText('Receber até'),{target:{value:'2026-12-03'}});
 fireEvent.change(screen.getByLabelText('Qualidade e condições necessárias'),{target:{value:'Frescos'}});
 fireEvent.change(screen.getByLabelText('Item 1'),{target:{value:'Tomate'}});
 fireEvent.change(screen.getByLabelText('Quantidade 1'),{target:{value:'50'}});
 fireEvent.change(screen.getByLabelText('Unidade 1'),{target:{value:'kg'}});
 fireEvent.click(screen.getByRole('button',{name:'Salvar pedido privado'}));
 await waitFor(()=>expect(screen.getByRole('heading',{name:'Abastecimento semanal'})).toBeTruthy());
 const body=JSON.parse((fetcher.mock.calls[0] as unknown as [string,{body:string}])[1].body);expect(body.action).toBe('save');expect(body.content.items[0]).toMatchObject({description:'Tomate',quantity:'50',unit:'kg'});expect(body.content).not.toHaveProperty('projectId');
 vi.unstubAllGlobals();
});

it('identifica a contraparte ao revogar e usa estados compreensíveis',()=>{
 const current={id:'pedido',version:1,state:'open',buyer:'comprador',isBuyer:true,selectedProvider:null,selectedQuote:null,origin:null,demand:{title:'Pedido de teste',deliveryFrom:'2026-11-27',deliveryBy:'2026-12-03',quality:'Frescos',items:[{description:'Tomate',quantityMilli:50000,unit:'kg'}],baseline:null},quotes:[],access:[{provider_id:'provider-A',active:true},{provider_id:'provider-B',active:true}],names:[{id:'provider-A',nome_publico:'Fornecedor A'},{id:'provider-B',nome_publico:'Fornecedor B'}]};
 render(<CommerceWorkspace presences={[{id:'comprador',name:'Comprador'}]} initial={[{id:'pedido',title:'Pedido de teste',version:1,state:'open',buyer_id:'comprador'}]} initialCurrent={current}/>);
 expect(screen.getByRole('button',{name:'Revogar acesso de Fornecedor A'})).toBeTruthy();
 expect(screen.getByRole('button',{name:'Revogar acesso de Fornecedor B'})).toBeTruthy();
 expect(screen.getAllByText(/Em cotação/).length).toBeGreaterThan(0);
});
it('trocar presença não transporta rascunho pessoal para outra empresa',async()=>{vi.stubGlobal('fetch',vi.fn().mockResolvedValue({ok:true,json:async()=>({result:[]})}));render(<CommerceWorkspace presences={[{id:'pessoal',name:'Pessoal'},{id:'empresa',name:'Empresa'}]} initial={[]}/>);fireEvent.change(screen.getByLabelText('O que precisa comprar?'),{target:{value:'Questão privada pessoal'}});fireEvent.change(screen.getByLabelText('Item 1'),{target:{value:'Material pessoal'}});fireEvent.change(screen.getByLabelText('Atuar como'),{target:{value:'empresa'}});await waitFor(()=>expect((screen.getByLabelText('O que precisa comprar?') as HTMLInputElement).value).toBe(''));expect((screen.getByLabelText('Item 1') as HTMLInputElement).value).toBe('');expect(new URL(window.location.href).searchParams.get('presenca')).toBe('empresa');expect(new URL(window.location.href).searchParams.has('pedido')).toBe(false);vi.unstubAllGlobals();});
it('fornecedor identifica a empresa solicitante antes de apresentar cotação',()=>{const current={id:'pedido',version:1,state:'open',buyer:'buyer-company',isBuyer:false,selectedProvider:null,selectedQuote:null,origin:null,permissions:{edit:false,send:false,editRequest:false},demand:{title:'Pedido próprio',deliveryFrom:'2026-11-27',deliveryBy:'2026-12-03',quality:'Lacrado',items:[{description:'Material',quantityMilli:8000,unit:'litro'}],baseline:null},quotes:[],access:[],names:[{id:'buyer-company',nome_publico:'Empresa Compradora'}]};render(<CommerceWorkspace presences={[{id:'supplier-company',name:'Empresa Fornecedora',canEdit:false,canSend:false}]} initial={[]} initialCurrent={current} mode="sell"/>);expect(screen.getByText('Solicitante: Empresa Compradora')).toBeTruthy();expect(screen.queryByRole('button',{name:'Enviar minha cotação'})).toBeNull();});
it('presença demonstrativa continua identificada fora do perfil local',()=>{render(<CommerceWorkspace presences={[{id:'d0200000-0000-4000-8000-000000000001',name:'Persona demonstrativa'}]} initial={[]} synthetic={false}/>);expect(screen.getByRole('note').textContent).toContain('Exercício sintético');});
it('recupera a cotação salva antes de revisá-la sem recarga manual',async()=>{
 const current:CommerceView={id:'pedido',version:1,state:'open',buyer:'buyer',isBuyer:false,selectedProvider:null,selectedQuote:null,origin:null,demand:{title:'Pedido de papel',deliveryFrom:'2026-11-27',deliveryBy:'2026-12-04',quality:'Lacrado',items:[{description:'Papel',quantityMilli:8000,unit:'resma'}],baseline:null},quotes:[],access:[],names:[{id:'buyer',nome_publico:'Compradora'},{id:'supplier',nome_publico:'Fornecedora'}]};
 const posted:number[]=[];let persisted=0;
 const fetcher=vi.fn(async(url:string,init?:RequestInit)=>{if(init?.method==='POST'){const body=JSON.parse(String(init.body));posted.push(body.expectedQuote);persisted++;return{ok:true,json:async()=>({message:'Cotação salva',result:{version:persisted}})};}return{ok:true,json:async()=>({result:url.includes('action=list')?[]:{...current,quotes:[{provider:'supplier',version:persisted,requestVersion:1,created:'2026-11-27T12:00:00Z',state:'aberta',history:[],comparison:{comparable:true,reasons:[],totalCents:9600},value:{items:[{position:1,quantityMilli:8000,unit:'resma',unitCents:1200}],totalCents:9600,expires:'2026-12-04',delivery:'2026-12-01',quality:'Lacrado',payment:'Após entrega',freight:'included',freightCents:null}}]}})};});vi.stubGlobal('fetch',fetcher);
 render(<CommerceWorkspace presences={[{id:'supplier',name:'Fornecedora'}]} initial={[]} initialCurrent={current} mode="sell"/>);
 const submit=()=>{fireEvent.change(screen.getByLabelText('Preço unitário em reais 1'),{target:{value:'12'}});fireEvent.change(screen.getByLabelText('Validade da cotação'),{target:{value:'2026-12-04'}});fireEvent.change(screen.getByLabelText('Data de entrega'),{target:{value:'2026-12-01'}});fireEvent.change(screen.getByLabelText('Condições de pagamento'),{target:{value:'Após entrega'}});fireEvent.click(screen.getByRole('button',{name:'Enviar minha cotação'}));};
 submit();await waitFor(()=>expect(screen.getByRole('heading',{name:'Fornecedora · versão 1'})).toBeTruthy());
 submit();await waitFor(()=>expect(posted).toEqual([0,1]));
 await waitFor(()=>expect(screen.getByRole('heading',{name:'Fornecedora · versão 2'})).toBeTruthy());vi.unstubAllGlobals();
});
