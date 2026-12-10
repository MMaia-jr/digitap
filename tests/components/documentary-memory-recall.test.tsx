// @vitest-environment jsdom
import {withOperationPreparation,confirmOperation} from '../helpers/operation-fixture';
import {afterEach,expect,it,vi} from 'vitest';
import {act,cleanup,fireEvent,render,screen,waitFor} from '@testing-library/react';
import {ProposalForm} from '../../src/components/ProposalForm';
import {DocumentaryMemoryRecall} from '../../src/components/DocumentaryMemoryRecall';
const sid='22222222-2222-4222-8222-222222222222',id='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const record={id,subjectId:sid,version:2,publisherName:'Titular sintético',title:'Hipótese de oferta',text:'O DigItap pode delimitar um serviço de integração. Ainda não há demanda verificada.',kind:'conhecimento',qualification:'Hipótese estratégica',limits:'Não comprova cliente ou receita.',sources:[{title:'Roadmap Mestre',author:'DigItap',nature:'Recomendação',date:'2026-12-02',url:'https://example.org/roadmap',license:null,pages:null}],createdAt:'2026-12-02T10:00:00Z',start:null,end:null,precision:'Data do registro',public:false,projectIds:[],projects:[]};
afterEach(()=>{cleanup();vi.unstubAllGlobals();});
async function consult(){
 fireEvent.click(screen.getByRole('button',{name:'Consultar memórias documentais'}));
 await screen.findByRole('option',{name:'Presença sintética'});
 fireEvent.change(screen.getByLabelText('Presença das memórias'),{target:{value:sid}});
 await screen.findByRole('button',{name:'Ler Hipótese de oferta'});
 fireEvent.click(screen.getByRole('button',{name:'Ler Hipótese de oferta'}));
 await screen.findByLabelText('Trecho pertinente à necessidade');
}
function responses(deny=false){return vi.fn(async(url:string)=>({ok:!(deny&&url.includes('historico')),json:async()=>url.includes('/api/e4')?{subjects:[{id:sid,name:'Presença sintética'}]}:url.includes('historico')?{records:[record]}:{records:[record]}}));}
it('recupera fontes autorizadas e só incorpora trecho literal e proveniência após escolha e nova leitura, sem envio à IA',async()=>{
 const fetch=responses(),onReference=vi.fn((text:string)=>Boolean(text));vi.stubGlobal('fetch',fetch);
 render(<DocumentaryMemoryRecall onReference={onReference}/>);expect(fetch).not.toHaveBeenCalled();
 await consult();expect(screen.getByText('Não comprova cliente ou receita.')).toBeTruthy();
 expect(screen.getByRole('link',{name:'Roadmap Mestre'}).getAttribute('href')).toBe('https://example.org/roadmap');
 fireEvent.change(screen.getByLabelText('Trecho pertinente à necessidade'),{target:{value:'O DigItap pode delimitar um serviço de integração.'}});
 fireEvent.click(screen.getByRole('button',{name:'Acrescentar trecho e fontes à proposta'}));
 await waitFor(()=>expect(onReference).toHaveBeenCalledTimes(1));
 const snapshot=onReference.mock.calls[0][0];expect(snapshot).toContain('Hipótese de oferta');expect(snapshot).toContain('versão 2');expect(snapshot).toContain('Hipótese estratégica');expect(snapshot).toContain('Não comprova cliente ou receita.');expect(snapshot).toContain('https://example.org/roadmap');expect(snapshot).not.toContain(id);expect(snapshot).not.toContain(sid);expect(snapshot).not.toContain('Titular sintético');
 expect(fetch.mock.calls.filter(([url])=>url.includes('historico'))).toHaveLength(2);expect(fetch.mock.calls.every(([url])=>!url.includes('interpretar')&&!url.includes('/api/ideias'))).toBe(true);
});
it('não aceita texto inventado como trecho da memória',async()=>{
 const onReference=vi.fn();vi.stubGlobal('fetch',responses());render(<DocumentaryMemoryRecall onReference={onReference}/>);await consult();
 fireEvent.change(screen.getByLabelText('Trecho pertinente à necessidade'),{target:{value:'Cliente confirmado com orçamento.'}});fireEvent.click(screen.getByRole('button',{name:'Acrescentar trecho e fontes à proposta'}));
 await screen.findByRole('alert');expect(onReference).not.toHaveBeenCalled();
});
it('nega a incorporação se a autoridade deixou de permitir a releitura',async()=>{
 const onReference=vi.fn();let reads=0;const f=responses();vi.stubGlobal('fetch',vi.fn(async(url:string)=>url.includes('historico')&&++reads>1?{ok:false,json:async()=>({})}:f(url)));
 render(<DocumentaryMemoryRecall onReference={onReference}/>);await consult();fireEvent.change(screen.getByLabelText('Trecho pertinente à necessidade'),{target:{value:record.text}});fireEvent.click(screen.getByRole('button',{name:'Acrescentar trecho e fontes à proposta'}));await screen.findByRole('alert');expect(onReference).not.toHaveBeenCalled();
});

it('valida inclusão assíncrona contra o texto atual, preservando edição feita durante a releitura',async()=>{
 let reads=0,release!:(value:unknown)=>void;
 const delayed=new Promise(resolve=>{release=resolve;}),f=responses();
 vi.stubGlobal('fetch',vi.fn(async(url:string)=>url.includes('historico')&&++reads===2?await delayed:f(url)));
 render(<ProposalForm onSave={vi.fn()}/>);
 fireEvent.change(screen.getByLabelText('Sua proposta'),{target:{value:'Delimitar hipótese de oferta.'}});
 await consult();fireEvent.change(screen.getByLabelText('Trecho pertinente à necessidade'),{target:{value:record.text}});
 fireEvent.click(screen.getByRole('button',{name:'Acrescentar trecho e fontes à proposta'}));
 await waitFor(()=>expect(reads).toBe(2));
 const current='Minha revisão: '+ 'x'.repeat(19985);
 fireEvent.change(screen.getByLabelText('Sua proposta'),{target:{value:current}});
 await act(async()=>{release({ok:true,json:async()=>({records:[record]})});});
 expect((screen.getByLabelText('Sua proposta') as HTMLTextAreaElement).value).toBe(current);
 expect(screen.getByRole('alert').textContent).toContain('20.000');
});

it('leva a fotografia à operação confirmada e ao comando de salvar, preservando revisão sem executar ação',async()=>{
 const onSave=vi.fn(),f=responses(),calls:string[]=[];
 const interpretation={estado:'revisao_humana_pendente',verificacao:'nao_verificada',dados:{sujeitos:[],projetos:[],atividades:[{descricao:'Delimitar oferta candidata',trecho:'serviço de integração'}],capacidades:[],relacoes:[],fontes:[],informacoes_nao_verificadas:[]}};
 vi.stubGlobal('fetch',withOperationPreparation(vi.fn(async(url:string)=>{
  calls.push(url);return url==='/api/propostas/interpretar'?{ok:true,json:async()=>({interpretacao:interpretation})}:f(url);
 })));
 render(<ProposalForm onSave={onSave}/>);
 fireEvent.change(screen.getByLabelText('Título do rascunho'),{target:{value:'Oferta candidata'}});
 fireEvent.change(screen.getByLabelText('Sua proposta'),{target:{value:'Necessidade: delimitar uma próxima ação empresarial sem inventar demanda.'}});
 await consult();fireEvent.change(screen.getByLabelText('Trecho pertinente à necessidade'),{target:{value:record.text}});fireEvent.click(screen.getByRole('button',{name:'Acrescentar trecho e fontes à proposta'}));
 await screen.findByText(/Trecho e fontes acrescentados/);
 const text=(screen.getByLabelText('Sua proposta') as HTMLTextAreaElement).value;
 expect(text.length).toBeLessThanOrEqual(2000);expect(onSave).not.toHaveBeenCalled();expect(calls).not.toContain('/api/propostas/interpretar');
 fireEvent.click(screen.getByRole('button',{name:'Interpretar proposta'}));await confirmOperation();await screen.findByRole('heading',{name:'Prévia para revisão humana'});
 fireEvent.change(screen.getByLabelText('Descrição — Atividades propostas 1'),{target:{value:'Revisar os limites da oferta, sem contatar cliente'}});
 fireEvent.click(screen.getByRole('button',{name:'Salvar rascunho'}));
 await waitFor(()=>expect(onSave).toHaveBeenCalledTimes(1));
 expect(onSave.mock.calls[0][0]).toMatchObject({originalText:text,revisedInterpretation:{dados:{atividades:[{descricao:'Revisar os limites da oferta, sem contatar cliente',trecho:'serviço de integração'}]}}});
 expect(text).toContain('Não comprova cliente ou receita.');expect(text).not.toContain(id);expect(calls.every(url=>!url.includes('/atividade')&&!url.includes('/realizacao'))).toBe(true);
});
