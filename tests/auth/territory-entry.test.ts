// @vitest-environment jsdom
import {beforeEach,expect,it,vi} from 'vitest';
import {renderToStaticMarkup} from 'react-dom/server';
vi.mock('server-only',()=>({}));const m=vi.hoisted(()=>({viewer:vi.fn()}));
vi.mock('../../src/components/Viewer.server',()=>({getViewer:m.viewer}));
vi.mock('next/navigation',()=>({redirect:(p:string)=>{throw Error('redirect:'+p);}}));
import Entry from '../../src/app/meu-espaco/territorio/page';
beforeEach(()=>vi.clearAllMocks());
it('keeps the private entry protected and does not replace missing identity by a demo account',async()=>{m.viewer.mockResolvedValue({kind:'visitor'});await expect(Entry({})).rejects.toThrow('redirect:/login');});
it('fails closed when identity cannot be verified',async()=>{m.viewer.mockResolvedValue({kind:'unavailable'});expect(renderToStaticMarkup(await Entry({}))).toContain('Acesso indisponível');});
