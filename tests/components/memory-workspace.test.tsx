// @vitest-environment jsdom
import {afterEach,expect,it,vi} from 'vitest';
import {cleanup,fireEvent,render,screen,waitFor} from '@testing-library/react';
import {MemoryWorkspace} from '../../src/components/MemoryWorkspace';
vi.mock('server-only',()=>({}));
afterEach(()=>{cleanup();vi.unstubAllGlobals();});
it('edição é manual e privada por padrão; não publica antes de confirmação explícita',async()=>{
 const fetcher=vi.fn().mockResolvedValue({ok:true,json:async()=>({record:{id:'x',version:1,title:'Experiência anterior',public:false},message:'Memória registrada.'})});vi.stubGlobal('fetch',fetcher);
 render(<MemoryWorkspace subjectId="owner" entries={[]} projects={[]}/>);
 fireEvent.change(screen.getByLabelText('Título'),{target:{value:'Experiência anterior'}});
 fireEvent.change(screen.getByLabelText('O que deseja registrar?'),{target:{value:'Uma aprendizagem situada que não constitui certificação.'}});
 fireEvent.change(screen.getByLabelText('Natureza da informação'),{target:{value:'Aprendizado declarado'}});
 fireEvent.change(screen.getByLabelText('Título da fonte 1'),{target:{value:'Registro pessoal autorizado'}});
 fireEvent.change(screen.getByLabelText('Autoria da fonte 1'),{target:{value:'Pessoa sintética'}});
 fireEvent.change(screen.getByLabelText('Tipo da fonte 1'),{target:{value:'Autorrelato'}});
 expect((screen.getByLabelText('Compartilhar publicamente esta versão') as HTMLInputElement).checked).toBe(false);
 fireEvent.click(screen.getByRole('button',{name:'Salvar memória'}));
 await waitFor(()=>expect(fetcher).toHaveBeenCalledTimes(1));
 const input=JSON.parse(fetcher.mock.calls[0][1].body);expect(input.content.public).toBe(false);expect(input.content.start).toBe(null);expect(input.expectedVersion).toBe(0);
 expect(await screen.findByText('Memória registrada.')).toBeTruthy();vi.unstubAllGlobals();
});
it('consulta privada mostra agente declarado, fontes e autoria da versão sem abrir edição ou publicar',async()=>{
 const record={id:'memory',version:1,subjectId:'owner',publisherName:'Presença sintética',createdAt:'2026-12-02T00:00:00Z',title:'Conhecimento documentado',text:'Síntese privada com fontes e limites conhecidos.',kind:'conhecimento' as const,qualification:'Síntese documental',start:null,end:null,precision:'Data desconhecida',sources:[{title:'Operação documental estável',author:'Codex (codex-dog-e01)',nature:'Agente informado; classificação declarada: documentada',date:null,url:null,license:null,pages:null}],limits:'Sem verificação independente.',public:false,projectIds:[],projects:[]};
 const f=vi.fn(async()=>Response.json({records:[{...record,recordedBy:'Titular sintético'}]}));vi.stubGlobal('fetch',f);
 render(<MemoryWorkspace subjectId="owner" entries={[record]} projects={[]}/>);
 fireEvent.click(screen.getByRole('button',{name:'Consultar histórico privado'}));
 expect(await screen.findByText(/Codex \(codex-dog-e01\)/)).toBeTruthy();
 expect(screen.getByText(/Registro desta versão: Titular sintético/)).toBeTruthy();
 expect(screen.getByRole('heading',{name:'Fontes e proveniência desta versão'})).toBeTruthy();
 expect(f).toHaveBeenCalledOnce();expect(screen.queryByRole('link',{name:'Consultar versão pública'})).toBeNull();
});
