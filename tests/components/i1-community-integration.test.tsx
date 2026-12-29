// @vitest-environment jsdom
import {afterEach,expect,it,vi} from 'vitest';
import {cleanup,fireEvent,render,screen,waitFor} from '@testing-library/react';
import {IdeasWorkspace} from '../../src/components/IdeasWorkspace';
import {MemoryWorkspace} from '../../src/components/MemoryWorkspace';
import {parsePrivateMemoryImport} from '../../src/lib/memory/import-contract';
import type {IdeaView} from '../../src/lib/ideas/service.server';
import type {MemoryView} from '../../src/lib/memory/read.server';
import {contributionFixture,questionId,roundSubject} from '../fixtures/intelligence-round.synthetic';

afterEach(()=>{cleanup();vi.unstubAllGlobals();});
it('compõe questão, Connect, importação, consulta documental, revisão e decisão nos componentes reais com HTTP simulado',async()=>{
 // A lifecycle/contract test. These variables replace HTTP persistence only in
 // this test; no Auth session, database, actual AI or human acceptance is proved.
 let idea:IdeaView|undefined;
 const records:MemoryView[]=[];
 const confirmations:unknown[]=[];
 const fetcher=vi.fn(async(url:string,options?:RequestInit)=>{
  const input=options?.body?JSON.parse(String(options.body)):null;
  if(url==='/api/ideias'&&input?.action==='create'){
   idea={id:questionId,title:input.title,original_text:input.originalText,revised_text:null,original_interpretation:input.originalInterpretation,revised_interpretation:input.revisedInterpretation,version:1,created_at:'2026-12-09T10:00:00Z',updated_at:'2026-12-09T10:00:00Z',decisions:[]};
   return Response.json({ideia:idea});
  }
  if(url==='/api/ideias'&&input?.action==='update'&&idea){
   expect(input.expectedVersion).toBe(idea.version);
   idea={...idea,version:idea.version+1,revised_text:input.revisedText,revised_interpretation:input.revisedInterpretation};return Response.json({ideia:idea});
  }
  if(url==='/api/ideias'&&input?.action==='confirm-decisions'&&idea){
   expect(input.expectedVersion).toBe(idea.version);confirmations.push(input);
   idea={...idea,version:idea.version+1,decisions:input.decisions.map((d:object)=>({...d,versao_ideia:idea!.version+1,confirmada_em:'2026-12-09T11:00:00Z'}))};return Response.json({ideia:idea});
  }
  if(url.startsWith('/api/ideias?contexto=connect')){
    if(!idea)return new Response(null,{status:404});
    return Response.json({contexto:{id:idea.id,title:idea.title,version:idea.version,text:idea.revised_text??idea.original_text}});
  }
  if(url.startsWith('/api/ideias?decisions=1'))return Response.json({decisions:idea?.decisions??[],history:idea?.decisions??[],hasMore:false});
  if(url==='/api/memorias/importar'){
   const parsed=parsePrivateMemoryImport(input);expect(parsed.subjectId).toBe(roundSubject);
   const saved=parsed.records.map((r,i)=>({...r.content,id:`aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa${records.length+i}`,version:1,subjectId:roundSubject,publisherName:'Presença sintética',createdAt:'2026-12-09T10:30:00Z',projects:[]}));
   records.push(...saved);return Response.json({message:'Contribuição privada registrada.',results:saved.map(record=>({record}))});
  }
  if(url==='/api/e4?action=subjects')return Response.json({subjects:[{id:roundSubject,name:'Presença sintética'}]});
  if(url.startsWith('/api/memorias?historico=1&id='))return Response.json({records:records.filter(r=>r.id===new URL(url,'http://example.test').searchParams.get('id'))});
  if(url.startsWith('/api/memorias?presenca='))return Response.json({records});
  throw Error('Operação fora do contrato de teste: '+url);
 });
 vi.stubGlobal('fetch',fetcher);
 let page=render(<IdeasWorkspace initialIdeas={[]} canInterpret={false}/>);
 fireEvent.change(screen.getByLabelText('Título do rascunho'),{target:{value:'Questão de engenharia sintética'}});
 fireEvent.change(screen.getByLabelText('Sua proposta'),{target:{value:'Como preservar fontes e divergências de contribuições de IAs sem confirmar decisões automaticamente?'}});
 fireEvent.click(screen.getByRole('button',{name:'Salvar rascunho'}));await screen.findByText(/Rascunho privado salvo/);
 fireEvent.click(screen.getByRole('button',{name:'Preparar questão para minha IA'}));
 expect((await screen.findByLabelText('Questão preparada para sua IA') as HTMLTextAreaElement).value).toContain(questionId);
 page.unmount();
 page=render(<MemoryWorkspace subjectId={roundSubject} entries={[]} projects={[]}/>);
 for(const agent of ['chatgpt','codex'] as const){
  fireEvent.change(screen.getByLabelText('Resposta da sua IA'),{target:{value:JSON.stringify(contributionFixture(agent))}});
  expect(confirmations).toHaveLength(0);
  fireEvent.click(screen.getByRole('button',{name:'Importar lote privado'}));
  await waitFor(()=>expect(records).toHaveLength(agent==='chatgpt'?1:2));
  await waitFor(()=>expect((screen.getByRole('button',{name:'Importar lote privado'}) as HTMLButtonElement).disabled).toBe(false));
 }
 expect(records[0].sources.at(-1)?.author).toContain('ChatGPT');expect(records[1].sources.at(-1)?.author).toContain('Codex');
 expect(records.every(r=>!r.public&&r.sources[0].title.includes(questionId)&&r.limits.includes('não é decisão'))).toBe(true);
 page.unmount();
 page=render(<IdeasWorkspace initialIdeas={[idea!]} initialIdeaId={questionId} canInterpret={false}/>);
 fireEvent.click(screen.getByRole('button',{name:'Consultar memórias documentais'}));await screen.findByRole('option',{name:'Presença sintética'});
 fireEvent.change(screen.getByLabelText('Presença das memórias'),{target:{value:roundSubject}});
 for(const record of records){
  fireEvent.click(await screen.findByRole('button',{name:'Ler '+record.title}));await screen.findByLabelText('Trecho pertinente à necessidade');
  fireEvent.change(screen.getByLabelText('Trecho pertinente à necessidade'),{target:{value:record.text}});
  fireEvent.click(screen.getByRole('button',{name:'Acrescentar trecho e fontes à proposta'}));
  await waitFor(()=>expect((screen.getByLabelText('Sua proposta') as HTMLTextAreaElement).value).toContain(record.text));
 }
 expect(confirmations).toHaveLength(0);
 fireEvent.click(screen.getByRole('button',{name:'Salvar alterações'}));await screen.findByText(/Rascunho privado salvo/);
 expect(idea!.revised_text).toContain('ChatGPT');expect(idea!.revised_text).toContain('Codex');expect(idea!.revised_text).toContain('divergência');
 fireEvent.click(screen.getByRole('button',{name:'Consultar decisões'}));await screen.findByText('Nenhuma decisão confirmada.');
 fireEvent.change(screen.getByLabelText('Chave da decisão'),{target:{value:'revisao'}});
 fireEvent.change(screen.getByLabelText('Estado da decisão'),{target:{value:'PROVISÓRIO'}});
 fireEvent.change(screen.getByLabelText('Descrição da decisão'),{target:{value:'Manter ambas as contribuições documentadas no texto revisado e exigir homologação física.'}});
 fireEvent.click(screen.getByRole('button',{name:'Confirmar decisão'}));await screen.findByText('Decisão privada confirmada.');
 expect(confirmations).toHaveLength(1);expect(idea!.version).toBe(3);page.unmount();
 page=render(<IdeasWorkspace initialIdeas={[idea!]} initialIdeaId={questionId} canInterpret={false}/>);
 fireEvent.click(screen.getByRole('button',{name:'Consultar decisões'}));
 await screen.findByText(/Versão 3 · PROVISÓRIO/);
 expect((screen.getByLabelText('Sua proposta') as HTMLTextAreaElement).value).toContain('divergência');
 expect(fetcher.mock.calls.every(([url])=>!url.includes('interpretar'))).toBe(true);
 page.unmount();
});
