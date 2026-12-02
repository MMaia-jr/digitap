// @vitest-environment jsdom
import {afterEach,expect,it,vi} from 'vitest';
import {cleanup,render,screen} from '@testing-library/react';
vi.mock('server-only',()=>({}));
vi.mock('../../src/lib/queries/profiles.server',()=>({editablePresences:async()=>[{id:'10000000-0000-4000-8000-000000000001',name:'Presença pessoal sintética',type:'pessoa_fisica'}]}));
import Presences from '../../src/app/meu-espaco/presencas/page';
afterEach(cleanup);
it('oferece acesso explícito às memórias privadas sem passar por Criar atividade',async()=>{render(await Presences());expect(screen.getByRole('link',{name:'Memórias e importação privada de Presença pessoal sintética'}).getAttribute('href')).toBe('/meu-espaco/presencas/10000000-0000-4000-8000-000000000001#memory-workspace');});
