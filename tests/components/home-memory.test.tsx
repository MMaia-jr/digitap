// @vitest-environment jsdom
import {expect,it,vi} from 'vitest';
vi.mock('server-only',()=>({}));
const d=vi.hoisted(()=>({activities:vi.fn(),memories:vi.fn()}));
vi.mock('../../src/lib/queries/public.server',()=>({publicActivities:{list:d.activities}}));
vi.mock('../../src/lib/memory/read.server',()=>({publicMemory:{list:d.memories}}));
vi.mock('../../src/components/Viewer.server',()=>({getViewer:async()=>({kind:'guest'})}));
vi.mock('../../src/lib/queries/initiatives.server',()=>({publicInitiativeLinks:async()=>[]}));
import Home from '../../src/app/page';
it('recupera memórias públicas e atividades independentemente no caminho inicial',async()=>{
 let release!:(x:[])=>void;d.activities.mockReturnValue(new Promise(resolve=>{release=resolve;}));d.memories.mockResolvedValue([]);
 const page=Home();try{await Promise.resolve();await Promise.resolve();expect(d.memories).toHaveBeenCalledTimes(1);}finally{release([]);await page;}
});
