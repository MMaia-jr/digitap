// @vitest-environment jsdom
import {expect,it,vi} from 'vitest';
import {fireEvent,render,screen,waitFor} from '@testing-library/react';
import {MemoryWorkspace} from '../../src/components/MemoryWorkspace';
vi.mock('server-only',()=>({}));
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
