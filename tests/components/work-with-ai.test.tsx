// @vitest-environment jsdom
import {afterEach,beforeEach,expect,it,vi} from 'vitest';
import {act,cleanup,fireEvent,render,screen,waitFor,within} from '@testing-library/react';
import {MemoryImport} from '../../src/components/MemoryImport';
import example from '../../plugins/digitap-connect/examples/branding-sintetico.json';
import type {MemoryView} from '../../src/lib/memory/read.server';
const subject='22222222-2222-4222-8222-222222222222';
const fetchMock=vi.fn();
beforeEach(()=>{fetchMock.mockReset();vi.stubGlobal('fetch',fetchMock);});
afterEach(()=>{cleanup();vi.unstubAllGlobals();vi.restoreAllMocks();});
it('offers a compact preparation path for an ordinary text-only AI without network or paid inference',()=>{
 render(<MemoryImport subjectId={subject} onImported={()=>{}}/>);
 expect(screen.getByText('Trabalhe com sua IA')).toBeTruthy();
 fireEvent.click(screen.getByRole('button',{name:'Preparar instruções'}));
 const prompt=screen.getByLabelText('Instruções para sua IA') as HTMLTextAreaElement;
 expect(prompt.value).toContain('public');expect(prompt.value).toContain('false');
 expect(prompt.value).not.toContain(subject);expect(prompt.value.length).toBeLessThan(4500);
 expect(fetchMock).not.toHaveBeenCalled();
});
it('shows records and authors before one explicit private import, without duplicating server provenance',async()=>{
 const receive=vi.fn();fetchMock.mockResolvedValue(Response.json({message:'Lote privado importado.',results:[{record:{id:'synthetic-record',version:1}}]}));
 render(<MemoryImport subjectId={subject} onImported={receive}/>);
 const fence=String.fromCharCode(96).repeat(3);
 fireEvent.change(screen.getByLabelText('Resposta da sua IA'),{target:{value:fence+'json\n'+JSON.stringify(example)+'\n'+fence}});
 expect(screen.getByRole('region',{name:'Prévia da contribuição'})).toBeTruthy();
 expect(screen.getByText(example.records[0].content.title)).toBeTruthy();
 expect(screen.getByText(example.records[0].content.sources[0].author)).toBeTruthy();
 expect(screen.getByText(/classificação declarada: inferida/)).toBeTruthy();
 expect(fetchMock).not.toHaveBeenCalled();
 fireEvent.click(screen.getByRole('button',{name:'Importar lote privado'}));
 await waitFor(()=>expect(receive).toHaveBeenCalledOnce());
 const body=JSON.parse(String(fetchMock.mock.calls[0][1].body));
 expect(body.subjectId).toBe(subject);expect(body.records[0].content.sources).toHaveLength(1);
 expect(fetchMock.mock.calls[0][0]).toBe('/api/memorias/importar');
});
it('rejects invalid publication locally and supplies correction instructions without repeating private material',async()=>{
 render(<MemoryImport subjectId={subject} onImported={()=>{}}/>);
 const bad=structuredClone(example);bad.records[0].content.public=true;bad.records[0].content.text='SENTINELA PRIVADA que não deve entrar nas instruções de correção.';
 fireEvent.change(screen.getByLabelText('Resposta da sua IA'),{target:{value:JSON.stringify(bad)}});
 expect(screen.getByRole('alert')).toBeTruthy();
 expect((screen.getByRole('button',{name:'Importar lote privado'}) as HTMLButtonElement).disabled).toBe(true);
 fireEvent.click(screen.getByRole('button',{name:'Preparar correção com minha IA'}));
 const correction=screen.getByLabelText('Instruções de correção') as HTMLTextAreaElement;
 expect(correction.value).toContain('false');expect(correction.value).not.toContain('SENTINELA PRIVADA');expect(correction.value).not.toContain(subject);
 expect(fetchMock).not.toHaveBeenCalled();
});
it('keeps human corrections visible on server conflict without automatic retry or a new operation ID',async()=>{
 const receive=vi.fn();fetchMock.mockResolvedValue(Response.json({message:'Correção humana preservada.'},{status:409}));
 render(<MemoryImport subjectId={subject} onImported={receive}/>);
 fireEvent.change(screen.getByLabelText('Resposta da sua IA'),{target:{value:JSON.stringify(example)}});
 fireEvent.click(screen.getByRole('button',{name:'Importar lote privado'}));
 await screen.findByText('Correção humana preservada.');
 expect(fetchMock).toHaveBeenCalledOnce();expect(receive).not.toHaveBeenCalled();
 expect((screen.getByLabelText('Resposta da sua IA') as HTMLTextAreaElement).value).toBe(JSON.stringify(example));
});
const own={...example.records[0].content,id:'11111111-1111-4111-8111-111111111111',version:1,subjectId:subject,publisherName:'Presença sintética',createdAt:'2026-12-07T00:00:00Z',projects:[]} as MemoryView;
it('exports only selected knowledge after a fresh authorization check, never all cached context',async()=>{
 const create=vi.fn(()=> 'blob:synthetic');vi.stubGlobal('URL',class extends URL{static createObjectURL=create;static revokeObjectURL=vi.fn();});
 vi.spyOn(HTMLAnchorElement.prototype,'click').mockImplementation(()=>{});
 const context=[own,{...own,id:'33333333-3333-4333-8333-333333333333',subjectId:'44444444-4444-4444-8444-444444444444',title:'Conhecimento de outra presença'}];
 fetchMock.mockResolvedValue(Response.json({records:[own]}));
 render(<MemoryImport subjectId={subject} context={context} onImported={()=>{}}/>);
 expect(screen.queryByText('Conhecimento de outra presença')).toBeNull();expect(fetchMock).not.toHaveBeenCalled();
 fireEvent.click(screen.getByRole('checkbox',{name:own.title+' · versão 1'}));
 fireEvent.click(screen.getByRole('button',{name:'Baixar contexto selecionado'}));
 await waitFor(()=>expect(create).toHaveBeenCalledOnce());
 expect(fetchMock).toHaveBeenCalledWith('/api/memorias?presenca='+subject,{cache:'no-store'});
});
it('does not export cached knowledge after revocation or a changed version',async()=>{
 const create=vi.fn();vi.stubGlobal('URL',class extends URL{static createObjectURL=create;static revokeObjectURL=vi.fn();});
 fetchMock.mockResolvedValue(Response.json({message:'Presença indisponível.'},{status:404}));
 render(<MemoryImport subjectId={subject} context={[own]} onImported={()=>{}}/>);
 fireEvent.click(screen.getByRole('checkbox',{name:own.title+' · versão 1'}));
 fireEvent.click(screen.getByRole('button',{name:'Baixar contexto selecionado'}));
 await screen.findByText('Não foi possível confirmar o acesso ao contexto. Nada foi exportado.');
 expect(create).not.toHaveBeenCalled();
 fetchMock.mockResolvedValue(Response.json({records:[{...own,version:2}]}));
 fireEvent.click(screen.getByRole('button',{name:'Baixar contexto selecionado'}));
 await screen.findByText('O contexto mudou. Reabra a presença e revise a seleção antes de exportar.');
 expect(create).not.toHaveBeenCalled();
});

it('prepares selected context as text and previews a follow-up contribution before private import',async()=>{
 const clipboard=vi.fn().mockResolvedValue(undefined);
 vi.stubGlobal('navigator',Object.assign(Object.create(navigator),{clipboard:{writeText:clipboard}}));
 const other={...own,id:'33333333-3333-4333-8333-333333333333',title:'Outra memória não selecionada'};
 const fresh={...own,text:'Decisão sintética preservada com revisão e fonte.',publisherName:'MARCADOR OPERACIONAL'};
 const receive=vi.fn();
 fetchMock.mockResolvedValueOnce(Response.json({records:[fresh,other]}))
  .mockResolvedValueOnce(Response.json({records:[fresh,other]}))
  .mockResolvedValueOnce(Response.json({message:'Lote privado importado.',results:[{record:{id:'followup',version:1}}]}));
 render(<MemoryImport subjectId={subject} context={[own,other]} onImported={receive}/>);
 fireEvent.click(screen.getByRole('checkbox',{name:own.title+' · versão 1'}));
 fireEvent.click(screen.getByRole('button',{name:'Preparar contexto em texto'}));
 const preview=await screen.findByLabelText('Contexto em texto para sua IA') as HTMLTextAreaElement;
 expect(preview.value).toContain(fresh.text);
 expect(preview.value).toContain(fresh.sources[0].author);
 expect(preview.value).toContain('"version": 1');
 expect(preview.value).toContain('Modelo sintético');
 expect(preview.value).not.toContain(other.title);
 expect(preview.value).not.toContain(subject);
 expect(preview.value).not.toContain(own.id);
 expect(preview.value).not.toContain(fresh.publisherName);
 expect(fetchMock).toHaveBeenCalledExactlyOnceWith('/api/memorias?presenca='+subject,{cache:'no-store'});
 expect(clipboard).not.toHaveBeenCalled();
 fireEvent.click(screen.getByRole('button',{name:'Copiar contexto em texto'}));
 await waitFor(()=>expect(clipboard).toHaveBeenCalledExactlyOnceWith(preview.value));
 fireEvent.click(screen.getByRole('checkbox',{name:other.title+' · versão 1'}));
 expect(screen.queryByLabelText('Contexto em texto para sua IA')).toBeNull();
 const followup=structuredClone(example);
 followup.operationId='continuacao-free-first-sintetica';
 followup.records[0].sourceKey='continuacao-free-first-01';
 followup.records[0].content.title='Continuação sintética';
 followup.records[0].content.text='Próxima ação com base nesta decisão recuperada: '+fresh.text;
 followup.records[0].content.sources[0].title=fresh.title+' · versão 1';
 fireEvent.change(screen.getByLabelText('Resposta da sua IA'),{target:{value:JSON.stringify(followup)}});
 const followupPreview=screen.getByRole('region',{name:'Prévia da contribuição'});
 expect(within(followupPreview).getByText(followup.records[0].content.sources[0].title)).toBeTruthy();
 expect(fetchMock).toHaveBeenCalledTimes(2);
 fireEvent.click(screen.getByRole('button',{name:'Importar lote privado'}));
 await waitFor(()=>expect(receive).toHaveBeenCalledExactlyOnceWith([{id:'followup',version:1}]));
 expect(fetchMock.mock.calls[2][0]).toBe('/api/memorias/importar');
 const request=JSON.parse(String(fetchMock.mock.calls[2][1].body));
 expect(request.records[0].content.text).toContain(fresh.text);
 expect(request.records[0].content.public).toBe(false);
});

it('keeps text available for manual copy and clears it when a new confirmation is denied',async()=>{
 const clipboard=vi.fn().mockRejectedValue(Error('Clipboard indisponível'));
 vi.stubGlobal('navigator',Object.assign(Object.create(navigator),{clipboard:{writeText:clipboard}}));
 fetchMock.mockResolvedValueOnce(Response.json({records:[own]}))
  .mockResolvedValueOnce(Response.json({records:[own]}))
  .mockResolvedValueOnce(Response.json({message:'Presença indisponível.'},{status:404}));
 render(<MemoryImport subjectId={subject} context={[own]} onImported={()=>{}}/>);
 fireEvent.click(screen.getByRole('checkbox',{name:own.title+' · versão 1'}));
 fireEvent.click(screen.getByRole('button',{name:'Preparar contexto em texto'}));
 await screen.findByLabelText('Contexto em texto para sua IA');
 fireEvent.click(screen.getByRole('button',{name:'Copiar contexto em texto'}));
 await screen.findByText('Selecione o contexto acima e copie.');
 expect(screen.getByLabelText('Contexto em texto para sua IA')).toBeTruthy();
 fireEvent.click(screen.getByRole('button',{name:'Preparar contexto em texto'}));
 await screen.findByText('Não foi possível confirmar o acesso ao contexto. Nada foi exportado.');
 expect(screen.queryByLabelText('Contexto em texto para sua IA')).toBeNull();
 expect(clipboard).toHaveBeenCalledOnce();
});

it.each([true,false])('hands a reviewed community context to a second synthetic author (restriction %s)',async restriction=>{
 const clipboard=vi.fn().mockResolvedValue(undefined);
 vi.stubGlobal('navigator',Object.assign(Object.create(navigator),{clipboard:{writeText:clipboard}}));
 const original={
  ...own,title:'Oficina em A Praça',kind:'decisao_historica' as const,
  text:'Objetivo: organizar a oficina. Pendência: confirmar a sala alternativa. '+
   (restriction?'Decisão humana registrada: o espaço fecha às 17h. ':'Horário de fechamento não confirmado. ')+
   'NOTA REDUTÍVEL. Referência auxiliar https://entidade.invalid/acesso-interno',
  sources:[{...own.sources[0],author:'IA A sintética',url:'https://entidade.invalid/documento-interno'}]
 };
 const unselected={...own,id:'33333333-3333-4333-8333-333333333333',title:'SENTINELA NÃO SELECIONADA'};
 const received=vi.fn();
 fetchMock.mockResolvedValueOnce(Response.json({records:[original,unselected]}))
  .mockResolvedValueOnce(Response.json({records:[original,unselected]}))
  .mockResolvedValueOnce(Response.json({message:'Lote privado importado.',results:[{record:{id:'new-activity-proposal',version:1}}]}));
 render(<MemoryImport subjectId={subject} context={[original,unselected]} onImported={received}/>);
 fireEvent.click(screen.getByRole('checkbox',{name:original.title+' · versão 1'}));
 fireEvent.click(screen.getByRole('button',{name:'Preparar contexto em texto'}));
 const preview=await screen.findByLabelText('Contexto em texto para sua IA') as HTMLTextAreaElement;
 expect(preview.readOnly).toBe(false);
 expect(preview.value).toContain('Próxima contribuição solicitada');
 expect(preview.value).not.toContain('entidade.invalid');
 expect(preview.value).not.toContain(unselected.title);
 fireEvent.change(preview,{target:{value:preview.value.replace('NOTA REDUTÍVEL. ','')}});
 fireEvent.click(screen.getByRole('button',{name:'Copiar contexto em texto'}));
 await waitFor(()=>expect(clipboard).toHaveBeenCalledOnce());
 const [textForB]=clipboard.mock.calls[0] as unknown as [string];
 expect(textForB).not.toContain('NOTA REDUTÍVEL');
 expect(textForB).toContain('IA A sintética');

 const followup=structuredClone(example);
 followup.agent={id:'fixture-ia-b',name:'IA B sintética'};
 followup.operationId='retomada-oficina-b';
 followup.records[0].sourceKey='oficina-compromisso-proposto';
 followup.records[0].content.title='Próximo compromisso da oficina';
 const proposed=textForB.includes('fecha às 17h') ?
  'Propor oficina às 16h por causa do limite de 17h.' :
  'Manter horário em aberto até confirmar o fechamento.';
 expect(proposed).toBe(restriction?'Propor oficina às 16h por causa do limite de 17h.':
  'Manter horário em aberto até confirmar o fechamento.');
 followup.records[0].content.text=proposed+' Próximo compromisso proposto: a equipe de organização confirma a sala alternativa até sexta-feira.';
 followup.records[0].content.sources[0]={...followup.records[0].content.sources[0],
  title:'Oficina em A Praça · versão 1',author:'IA A sintética'};
 fireEvent.change(screen.getByLabelText('Resposta da sua IA'),{target:{value:JSON.stringify(followup)}});
 expect(within(screen.getByRole('region',{name:'Prévia da contribuição'})).getByText(/IA B sintética/)).toBeTruthy();
 expect(fetchMock).toHaveBeenCalledTimes(2);
 fireEvent.click(screen.getByRole('button',{name:'Importar lote privado'}));
 await waitFor(()=>expect(received).toHaveBeenCalledOnce());
 const posted=JSON.parse(String(fetchMock.mock.calls[2][1].body));
 expect(posted).toMatchObject({subjectId:subject,agent:followup.agent,operationId:followup.operationId});
 expect(posted.records[0]).toMatchObject({sourceKey:followup.records[0].sourceKey,content:{
  text:followup.records[0].content.text,public:false,projectIds:[],
  sources:[{title:'Oficina em A Praça · versão 1',author:'IA A sintética'}]
 }});
});

it.each([
 ['revoked',()=>Promise.resolve(Response.json({},{status:404}))],
 ['version changed',()=>Promise.resolve(Response.json({records:[{...own,version:2}]}))],
 ['request failed',()=>Promise.reject(Error('Offline'))],
])('refuses a direct clipboard copy when authorization changes after preview: %s',async(_,recheck)=>{
 const clipboard=vi.fn().mockResolvedValue(undefined);
 vi.stubGlobal('navigator',Object.assign(Object.create(navigator),{clipboard:{writeText:clipboard}}));
 fetchMock.mockResolvedValueOnce(Response.json({records:[own]})).mockImplementationOnce(recheck);
 render(<MemoryImport subjectId={subject} context={[own]} onImported={()=>{}}/>);
 fireEvent.click(screen.getByRole('checkbox',{name:own.title+' · versão 1'}));
 fireEvent.click(screen.getByRole('button',{name:'Preparar contexto em texto'}));
 const preview=await screen.findByLabelText('Contexto em texto para sua IA');
 fireEvent.change(preview,{target:{value:'Texto editado'}});
 await act(async()=>{fireEvent.click(screen.getByRole('button',{name:'Copiar contexto em texto'}));});
 expect(clipboard).not.toHaveBeenCalled();
 expect(fetchMock).toHaveBeenCalledTimes(2);
 expect(screen.queryByLabelText('Contexto em texto para sua IA')).toBeNull();
});

it.each(['draft','selection'])('discards a successful clipboard check if the %s changed while it was pending',async(change)=>{
 const clipboard=vi.fn().mockResolvedValue(undefined);
 vi.stubGlobal('navigator',Object.assign(Object.create(navigator),{clipboard:{writeText:clipboard}}));
 let complete:(response:Response)=>void=()=>{};
 const pending=new Promise<Response>(resolve=>{complete=resolve;});
 fetchMock.mockResolvedValueOnce(Response.json({records:[own]})).mockReturnValueOnce(pending);
 render(<MemoryImport subjectId={subject} context={[own]} onImported={()=>{}}/>);
 fireEvent.click(screen.getByRole('checkbox',{name:own.title+' · versão 1'}));
 fireEvent.click(screen.getByRole('button',{name:'Preparar contexto em texto'}));
 const preview=await screen.findByLabelText('Contexto em texto para sua IA');
 fireEvent.click(screen.getByRole('button',{name:'Copiar contexto em texto'}));
 if(change==='draft')fireEvent.change(preview,{target:{value:'Edição durante a consulta'}});
 else fireEvent.click(screen.getByRole('checkbox',{name:own.title+' · versão 1'}));
 await act(async()=>{complete(Response.json({records:[own]}));await pending;});
 expect(clipboard).not.toHaveBeenCalled();
 expect(fetchMock).toHaveBeenCalledTimes(2);
 if(change==='draft')expect((preview as HTMLTextAreaElement).value).toBe('Edição durante a consulta');
 else expect(screen.queryByLabelText('Contexto em texto para sua IA')).toBeNull();
});

it.each([
 ['revoked',()=>Response.json({},{status:404})],
 ['version changed',()=>Response.json({records:[{...own,version:2}]})],
 ['request failed',()=>Error('Offline')],
])('clears an edited draft for the same selection when the pending check fails: %s',async(_,outcome)=>{
 const clipboard=vi.fn().mockResolvedValue(undefined);
 vi.stubGlobal('navigator',Object.assign(Object.create(navigator),{clipboard:{writeText:clipboard}}));
 let complete:(result:Response|Error)=>void=()=>{};
 const pending=new Promise<Response>((resolve,reject)=>{complete=result=>result instanceof Error?reject(result):resolve(result);});
 fetchMock.mockResolvedValueOnce(Response.json({records:[own]})).mockReturnValueOnce(pending);
 render(<MemoryImport subjectId={subject} context={[own]} onImported={()=>{}}/>);
 fireEvent.click(screen.getByRole('checkbox',{name:own.title+' · versão 1'}));
 fireEvent.click(screen.getByRole('button',{name:'Preparar contexto em texto'}));
 const preview=await screen.findByLabelText('Contexto em texto para sua IA');
 fireEvent.click(screen.getByRole('button',{name:'Copiar contexto em texto'}));
 fireEvent.change(preview,{target:{value:'Edição durante a consulta'}});
 await act(async()=>{complete(outcome());await pending.catch(()=>{});});
 expect(fetchMock).toHaveBeenCalledTimes(2);
 expect(clipboard).not.toHaveBeenCalled();
 expect(screen.queryByLabelText('Contexto em texto para sua IA')).toBeNull();
});

it('does not report the old denial against a different selection',async()=>{
 const clipboard=vi.fn().mockResolvedValue(undefined);
 vi.stubGlobal('navigator',Object.assign(Object.create(navigator),{clipboard:{writeText:clipboard}}));
 const another={...own,id:'33333333-3333-4333-8333-333333333333',title:'Segunda seleção'};
 let complete:(response:Response)=>void=()=>{};
 const pending=new Promise<Response>(resolve=>{complete=resolve;});
 fetchMock.mockResolvedValueOnce(Response.json({records:[own]})).mockReturnValueOnce(pending);
 render(<MemoryImport subjectId={subject} context={[own,another]} onImported={()=>{}}/>);
 const initial=screen.getByRole('checkbox',{name:own.title+' · versão 1'});
 fireEvent.click(initial);
 fireEvent.click(screen.getByRole('button',{name:'Preparar contexto em texto'}));
 await screen.findByLabelText('Contexto em texto para sua IA');
 fireEvent.click(screen.getByRole('button',{name:'Copiar contexto em texto'}));
 fireEvent.click(initial);
 const next=screen.getByRole('checkbox',{name:'Segunda seleção · versão 1'}) as HTMLInputElement;
 fireEvent.click(next);
 await act(async()=>{complete(Response.json({},{status:404}));await pending;});
 expect(next.checked).toBe(true);
 expect(screen.queryByText('Você não tem mais acesso ao contexto. Nada foi copiado.')).toBeNull();
 expect(clipboard).not.toHaveBeenCalled();
 expect(screen.queryByLabelText('Contexto em texto para sua IA')).toBeNull();
});
