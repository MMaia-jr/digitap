// @vitest-environment jsdom
import {afterEach,beforeEach,expect,it,vi} from 'vitest';
import {cleanup,fireEvent,render,screen,waitFor} from '@testing-library/react';
const push=vi.hoisted(()=>vi.fn());
vi.mock('next/navigation',()=>({useRouter:()=>({push,refresh:vi.fn()})}));
import {StartCooperation} from '../../src/components/CooperationPanel';
const activity='a1100000-0000-4000-8000-000000000001',subject='a1100000-0000-4000-8000-000000000004';
const selection={activityId:activity,needId:'a1100000-0000-4000-8000-000000000002',interestId:'a1100000-0000-4000-8000-000000000003',providerId:subject,subjectId:subject};
beforeEach(()=>push.mockReset());afterEach(()=>{cleanup();vi.unstubAllGlobals();});
it('somente ação humana inicia e retry após perda de resposta preserva requestId',async()=>{const next=`/atividade/${activity}/cooperacao?negotiation=a1100000-0000-4000-8000-000000000006&subject=${subject}`;const f=vi.fn().mockRejectedValueOnce(Error('network')).mockResolvedValueOnce({ok:true,status:200,json:async()=>({next})});vi.stubGlobal('fetch',f);render(<StartCooperation selection={selection}/>);expect(f).not.toHaveBeenCalled();const button=screen.getByRole('button',{name:'Iniciar negociação independente'});fireEvent.click(button);await screen.findByRole('status');fireEvent.click(button);await waitFor(()=>expect(push).toHaveBeenCalledWith(next));expect(f).toHaveBeenCalledTimes(2);const bodies=f.mock.calls.map(([,init])=>JSON.parse(init.body));expect(bodies[0]).toEqual(bodies[1]);expect(bodies[0]).toMatchObject({action:'start',selection,requestId:expect.any(String)});});
it('recusa destino externo sem navegar nem expor resposta',async()=>{vi.stubGlobal('fetch',vi.fn().mockResolvedValue({ok:true,status:200,json:async()=>({next:'https://evil.invalid',private:'PRIVATE'})}));render(<StartCooperation selection={selection}/>);fireEvent.click(screen.getByRole('button',{name:'Iniciar negociação independente'}));await screen.findByRole('status');expect(push).not.toHaveBeenCalled();expect(document.body.textContent).not.toContain('PRIVATE');});
