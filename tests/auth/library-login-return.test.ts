import {expect,it,vi} from 'vitest';
vi.mock('server-only',()=>({}));
vi.mock('../../src/lib/auth/person-access.server',()=>({personState:async()=>({kind:'login'})}));
vi.mock('next/navigation',()=>({redirect:(path:string)=>{throw new Error(path)}}));
import Page from '../../src/app/dashboard/pessoa-fisica/nova/page';
it('RED: adaptar modelo pede identidade conservando a intenção',async()=>{
 await expect(Page({searchParams:Promise.resolve({modelo:'acao-v1-organizacao-coletiva'})})).rejects.toThrow('/login?modelo=acao-v1-organizacao-coletiva');
});
