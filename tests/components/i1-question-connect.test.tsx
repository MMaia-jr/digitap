// @vitest-environment jsdom
import {afterEach,expect,it,vi} from 'vitest';
import {cleanup,fireEvent,render,screen} from '@testing-library/react';
import {IdeasWorkspace} from '../../src/components/IdeasWorkspace';
import type {IdeaView} from '../../src/lib/ideas/service.server';
import {questionId} from '../fixtures/intelligence-round.synthetic';

const empty={estado:'revisao_humana_pendente' as const,verificacao:'nao_verificada' as const,dados:{sujeitos:[],projetos:[],atividades:[],capacidades:[],relacoes:[],fontes:[],informacoes_nao_verificadas:[]}};
const idea:IdeaView={id:questionId,title:'Questão privada sintética',original_text:'Como preservar contribuições divergentes sem promover propostas a decisões?',revised_text:null,original_interpretation:empty,revised_interpretation:empty,version:1,created_at:'2026-12-09T10:00:00Z',updated_at:'2026-12-09T10:00:00Z',decisions:[]};
const context={id:idea.id,title:idea.title,text:idea.original_text,version:idea.version};
afterEach(()=>{cleanup();vi.unstubAllGlobals();});
function start(){render(<IdeasWorkspace initialIdeas={[idea]} initialIdeaId={idea.id} canInterpret={false}/>);}
it('prepara a questão salva no Connect somente após releitura autorizada, sem inferência nem dados da conta',async()=>{
 const fetcher=vi.fn().mockResolvedValue(Response.json({contexto:{...context,owner_id:'CONTA_NAO_EXPORTAR',extra:'NAO_EXPORTAR'}}));vi.stubGlobal('fetch',fetcher);start();
 expect(fetcher).not.toHaveBeenCalled();expect(screen.queryByLabelText('Questão preparada para sua IA')).toBeNull();
 fireEvent.click(screen.getByRole('button',{name:'Preparar questão para minha IA'}));
 const prompt=(await screen.findByLabelText('Questão preparada para sua IA') as HTMLTextAreaElement).value;
 for(const s of [idea.id,idea.original_text,'versão 1','divergências','decisão humana','public'])expect(prompt).toContain(s);
 expect(prompt).not.toContain('CONTA_NAO_EXPORTAR');expect(prompt).not.toContain('NAO_EXPORTAR');
 expect(fetcher).toHaveBeenCalledExactlyOnceWith('/api/ideias?contexto=connect&versao=1&id='+idea.id,{credentials:'same-origin',cache:'no-store'});
 expect(screen.getByRole('link',{name:'Trazer contribuição pela Memória Viva'}).getAttribute('href')).toBe('/meu-espaco/memoria');
});
it.each([401,403,404,503])('nega preparação quando a releitura retorna %s, sem aproveitar o texto em cache',async status=>{
 vi.stubGlobal('fetch',vi.fn().mockResolvedValue(Response.json({message:'Indisponível'},{status})));start();
 fireEvent.click(screen.getByRole('button',{name:'Preparar questão para minha IA'}));
 await screen.findByRole('alert');expect(screen.queryByLabelText('Questão preparada para sua IA')).toBeNull();
});
it.each([{...context,version:2},{...context,id:'33333333-3333-4333-8333-333333333333'},null])('recusa versão/questão divergente ou resposta incompleta',async result=>{
 vi.stubGlobal('fetch',vi.fn().mockResolvedValue(Response.json({contexto:result})));start();
 fireEvent.click(screen.getByRole('button',{name:'Preparar questão para minha IA'}));
 await screen.findByRole('alert');expect(screen.queryByLabelText('Questão preparada para sua IA')).toBeNull();
});
it('retira o contexto preparado quando a questão muda, preservando a separação da decisão',async()=>{
 vi.stubGlobal('fetch',vi.fn().mockResolvedValue(Response.json({contexto:context})));start();
 fireEvent.click(screen.getByRole('button',{name:'Preparar questão para minha IA'}));await screen.findByLabelText('Questão preparada para sua IA');
 fireEvent.click(screen.getByRole('button',{name:'Escrever outra ideia'}));
 expect(screen.queryByLabelText('Questão preparada para sua IA')).toBeNull();
 expect(screen.queryByRole('button',{name:'Preparar questão para minha IA'})).toBeNull();
});
