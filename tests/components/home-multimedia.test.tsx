// @vitest-environment jsdom
import {afterEach,beforeEach,expect,it,vi} from 'vitest';
import {cleanup,render,screen,within} from '@testing-library/react';
vi.mock('server-only',()=>({}));
const m=vi.hoisted(()=>({activities:vi.fn(),memories:vi.fn(),media:vi.fn(),ids:vi.fn()}));
vi.mock('../../src/lib/queries/public.server',()=>({publicActivities:{list:m.activities}}));
vi.mock('../../src/lib/memory/read.server',()=>({publicMemory:{list:m.memories}}));
vi.mock('../../src/lib/queries/initiatives.server',()=>({publicInitiativeLinks:async()=>[]}));
vi.mock('../../src/components/Viewer.server',()=>({getViewer:async()=>({kind:'visitor'})}));
vi.mock('../../src/lib/portfolio-media/portraits.server',()=>({publicMediaSubjectIds:m.ids,publicPortfolioMedia:m.media,publicPortraits:async()=>({})}));
import Home from '../../src/app/page';
const sid='20000000-0000-4000-8000-000000000001';
const activity={tipo:'atividade-publica.v2',id:'30000000-0000-4000-8000-000000000001',versao:1,titulo:'Experiência pública',descricao:'Registro autorizado da experiência.',inicio_previsto:'2030-04-12T18:30:00Z',sujeito:{id:sid,tipo:'pessoa_fisica',nome_publico:'Presença autorizada'},estado_programacao:'programada',referencia_oficial:'https://digitap-beta-fechado-20261116.vercel.app/territorio-demo/pecas.webp'};
const image={id:'21000000-0000-4000-8000-000000000001',tipo:'galeria',descricao:'Imagem autorizada do portfólio',publica:true,pronta:true};
const video={...image,id:'21000000-0000-4000-8000-000000000002',tipo:'video',descricao:'Vídeo autorizado do portfólio'};
const memory={id:'40000000-0000-4000-8000-000000000001',public:true,subjectId:sid,publisherName:'Presença autorizada',publisherType:'pessoa_fisica',title:'Conhecimento público recuperável',text:'Experiência documentada com seus limites e fontes.',kind:'conhecimento',qualification:'Síntese documental',version:1,createdAt:'2026-11-27T00:00:00Z',projects:[],sources:[{author:'Autoria original',title:'Fonte pública',nature:'Documento',url:'https://example.org/fonte'}]};
beforeEach(()=>{vi.clearAllMocks();m.ids.mockResolvedValue({});m.activities.mockResolvedValue([activity]);m.memories.mockResolvedValue([memory]);m.media.mockResolvedValue({[sid]:[image,video]});});
afterEach(cleanup);
it('preserves a real authorized video in discovery below the ASCII hero, never autoplay',async()=>{
 render(await Home());const player=document.querySelector('[data-home-media] video');expect(player).not.toBeNull();expect(document.querySelector('[data-vis-hero] video')).toBeNull();expect(player?.getAttribute('src')).toBe('/api/perfil/'+sid+'/midias/'+video.id);expect(player?.hasAttribute('controls')).toBe(true);expect(player?.hasAttribute('autoplay')).toBe(false);expect(m.media).toHaveBeenCalledOnce();
});
it('keeps portfolio media attached to its owner, without inferring activity evidence',async()=>{
 render(await Home());const works=document.getElementById('trabalhos');expect(works).not.toBeNull();expect(within(works!).getByAltText(image.descricao).getAttribute('src')).toBe('/api/perfil/'+sid+'/midias/'+image.id);expect(within(works!).getByRole('link',{name:/Conhecer portfólio/}).getAttribute('href')).toBe('/perfil/'+sid);expect(document.querySelector('.activity-card-cover img')?.getAttribute('src')).toBe('/territorio-demo/pecas.webp');expect(document.querySelector('.activity-card-cover img')?.getAttribute('alt')).toContain('Referência');
});
it('editorial memory uses authorized records and recoverable sources, not invented illustrations',async()=>{
 render(await Home());const editorial=document.getElementById('conhecimentos');expect(editorial).not.toBeNull();expect(within(editorial!).getByRole('link',{name:memory.title}).getAttribute('href')).toBe('/memoria/'+memory.id);expect(within(editorial!).getByText(/Autoria original/)).toBeTruthy();expect(editorial?.querySelector('img')).toBeNull();expect(within(editorial!).getByRole('link',{name:/Biblioteca/}).getAttribute('href')).toBe('/biblioteca-acoes');
});
it('fails closed on private or incomplete media even if a fixture adapter returns it',async()=>{
 m.media.mockResolvedValue({[sid]:[{...image,publica:false},{...video,pronta:false}]});m.memories.mockResolvedValue([{...memory,public:false,title:'PRIVATE_SENTINEL'}]);render(await Home());expect(document.querySelector('video')).toBeNull();expect(screen.queryByAltText(image.descricao)).toBeNull();expect(screen.queryByText('PRIVATE_SENTINEL')).toBeNull();
});
it('never invents an activity illustration from an unrelated portfolio or external reference',async()=>{
 m.activities.mockResolvedValue([{...activity,referencia_oficial:'https://example.org/unrelated.jpg'}]);render(await Home());expect(document.querySelector('.activity-card-cover img')).toBeNull();expect(document.querySelector('img[src="https://example.org/unrelated.jpg"]')).toBeNull();
});
it('preserves the visitor entry and useful manual exploration when media is unavailable',async()=>{
 m.media.mockRejectedValue(Error('fixture unavailable'));render(await Home());expect(screen.getByRole('link',{name:'Continuar meu trabalho'}).getAttribute('href')).toBe('/meu-espaco');expect(screen.getByRole('link',{name:'Explorar'}).getAttribute('href')).toBe('#explorar');expect(document.querySelector('video')).toBeNull();expect(screen.getByRole('link',{name:memory.title})).toBeTruthy();
});

it('resolves a published legacy organization to its actual media-owning presence without borrowing another portfolio',async()=>{
 const legacy='20000000-0000-4000-8000-000000000009';m.activities.mockResolvedValue([{...activity,tipo:'atividade-publica.v1',organizacao:{id:legacy,nome_publico:'Organização autorizada'}}]);m.memories.mockResolvedValue([]);m.ids.mockResolvedValue({[legacy]:sid});render(await Home());expect(m.media).toHaveBeenCalledWith([sid]);expect(within(document.getElementById('trabalhos')!).getByAltText(image.descricao).getAttribute('src')).toBe('/api/perfil/'+sid+'/midias/'+image.id);
});
it('keeps the first published name when legacy and canonical snapshots identify the same presence',async()=>{
 const legacy='20000000-0000-4000-8000-000000000009';m.activities.mockResolvedValue([{...activity,tipo:'atividade-publica.v1',organizacao:{id:legacy,nome_publico:'Nome mais recente autorizado'}},{...activity,id:'30000000-0000-4000-8000-000000000002',sujeito:{id:sid,tipo:'organizacao',nome_publico:'Nome anterior'}}]);m.memories.mockResolvedValue([]);m.ids.mockResolvedValue({[legacy]:sid,[sid]:sid});render(await Home());const trajectories=screen.getByRole('region',{name:'Trajetórias para conhecer'});expect(within(trajectories).getByRole('link',{name:'Ver perfil e portfólio de Nome mais recente autorizado'})).toBeTruthy();expect(within(trajectories).queryByText('Nome anterior')).toBeNull();
});
it('uses the canonical portrait byte endpoint in a legacy publisher card without rewriting its snapshot',async()=>{
 const legacy='20000000-0000-4000-8000-000000000009',portrait={...image,tipo:'retrato',descricao:'Logotipo autorizado'};
 const snapshot={...activity,tipo:'atividade-publica.v1',organizacao:{id:legacy,nome_publico:'Organização autorizada'}};
 m.activities.mockResolvedValue([snapshot]);m.memories.mockResolvedValue([]);m.ids.mockResolvedValue({[legacy]:sid});m.media.mockResolvedValue({[sid]:[portrait]});render(await Home());const avatar=document.querySelector('.card-organizer img');expect(avatar?.getAttribute('src')).toBe('/api/perfil/'+sid+'/midias/'+portrait.id);expect(snapshot.organizacao.id).toBe(legacy);
});
