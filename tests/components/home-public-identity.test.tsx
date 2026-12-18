// @vitest-environment jsdom
import {afterEach,beforeEach,expect,it,vi} from 'vitest';
import {cleanup,render,screen,within} from '@testing-library/react';
vi.mock('server-only',()=>({}));
const mock=vi.hoisted(()=>({identities:vi.fn(),activities:vi.fn(),media:vi.fn()}));
vi.mock('../../src/lib/portfolio-media/identity-publication.server',()=>({publicIdentityPresences:mock.identities}));
vi.mock('../../src/lib/portfolio-media/portraits.server',()=>({publicMediaSubjectIds:async()=>({}),publicPortfolioMedia:mock.media}));
vi.mock('../../src/lib/queries/public.server',()=>({publicActivities:{list:mock.activities}}));
vi.mock('../../src/lib/memory/read.server',()=>({publicMemory:{list:async()=>[]}}));
vi.mock('../../src/lib/queries/initiatives.server',()=>({publicInitiativeLinks:async()=>[]}));
vi.mock('../../src/components/Viewer.server',()=>({getViewer:async()=>({kind:'visitor'})}));
import Home from '../../src/app/page';
const sid='20000000-0000-4000-8000-000000000001';
const presence={id:sid,tipo:'pessoa_fisica',nome_publico:'Presença com identidade publicada'};
const portrait={id:'21000000-0000-4000-8000-000000000001',tipo:'retrato',descricao:'Identidade expressamente publicada',pronta:true,publica:true};
beforeEach(()=>{vi.clearAllMocks();mock.identities.mockResolvedValue([presence]);mock.activities.mockResolvedValue([]);mock.media.mockResolvedValue({[sid]:[portrait]});});
afterEach(cleanup);
it('VIS03 discovers an expressly public identity without requiring any prior activity or public memory',async()=>{
 render(await Home());const region=screen.getByRole('region',{name:'Trajetórias para conhecer'});
 expect(within(region).getByRole('link',{name:'Ver perfil e portfólio de '+presence.nome_publico}).getAttribute('href')).toBe('/perfil/'+sid);
 expect(within(region).getByRole('img',{name:portrait.descricao}).getAttribute('src')).toBe('/api/perfil/'+sid+'/midias/'+portrait.id);
 expect(mock.identities).toHaveBeenCalledOnce();expect(mock.media).toHaveBeenCalledWith([sid]);
 expect(document.querySelector('main video')).toBeNull();expect(document.querySelector('.activity-card-cover img')).toBeNull();
});
it('VIS03 supplements discovery without overriding the first authorized snapshot name',async()=>{
 mock.activities.mockResolvedValue([{tipo:'atividade-publica.v2',id:'30000000-0000-4000-8000-000000000001',versao:1,titulo:'Experiência autorizada',descricao:'Registro público',inicio_previsto:'2030-01-01T12:00:00Z',estado_programacao:'programada',sujeito:{...presence,nome_publico:'Nome do snapshot autorizado'}}]);
 render(await Home());const region=screen.getByRole('region',{name:'Trajetórias para conhecer'});
 expect(within(region).getByRole('link',{name:'Ver perfil e portfólio de Nome do snapshot autorizado'})).toBeTruthy();expect(within(region).queryByText(presence.nome_publico)).toBeNull();expect(mock.media).toHaveBeenCalledWith([sid]);
});
it('VIS03 does not invent identities or widen discovery when the identity source is unavailable',async()=>{
 mock.identities.mockRejectedValue(Error('unavailable'));mock.media.mockResolvedValue({});render(await Home());expect(screen.queryByRole('region',{name:'Trajetórias para conhecer'})).toBeNull();expect(screen.getByRole('link',{name:'Continuar meu trabalho'}).getAttribute('href')).toBe('/meu-espaco');
});
