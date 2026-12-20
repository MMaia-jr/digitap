// @vitest-environment jsdom
import {beforeEach,expect,it,vi} from 'vitest';
import {renderToStaticMarkup} from 'react-dom/server';
const m=vi.hoisted(()=>({viewer:vi.fn(),presences:vi.fn(),profile:vi.fn(),memories:vi.fn(),activities:vi.fn()}));
vi.mock('server-only',()=>({}));
vi.mock('next/navigation',()=>({redirect:(p:string)=>{throw Error('redirect:'+p);},notFound:()=>{throw Error('not-found');}}));
vi.mock('../../src/components/Viewer.server',()=>({getViewer:m.viewer}));
vi.mock('../../src/lib/queries/profiles.server',()=>({editablePresences:m.presences}));
vi.mock('../../src/lib/queries/projects.server',()=>({managedProfile:m.profile}));
vi.mock('../../src/lib/memory/service.server',()=>({memory:{own:m.memories}}));
vi.mock('../../src/lib/activities/service.server',()=>({createActivityService:()=>({list:m.activities})}));
vi.mock('../../src/components/TerritoryExplorer',()=>({TerritoryExplorer:()=> <p>Static collection</p>}));
vi.mock('../../src/components/NativeTerritoryMap',()=>({NativeTerritoryMap:()=> <p>Map reference only</p>}));
vi.mock('../../src/components/PublisherPresentation',()=>({PublisherPresentation:({subject}:{subject:{nome_publico:string}})=><p>Editor: {subject.nome_publico}</p>}));
vi.mock('../../src/components/MemoryWorkspace',()=>({MemoryWorkspace:({entries}:{entries:{title:string}[]})=><section>{entries.map(e=><p key={e.title}>{e.title}</p>)}</section>}));
vi.mock('../../src/components/SubjectAuthorRecords.server',()=>({SubjectAuthorRecords:()=> <p>Realizações da presença</p>}));
import Entry from '../../src/app/meu-espaco/territorio/page';
const a='11111111-1111-4111-8111-111111111111',b='22222222-2222-4222-8222-222222222222',c='33333333-3333-4333-8333-333333333333';
beforeEach(()=>{vi.clearAllMocks();m.viewer.mockResolvedValue({kind:'ready',dashboard:'/dashboard/pessoa-fisica'});m.presences.mockResolvedValue([{id:a,name:'Pessoa sintética A',type:'pessoa_fisica'},{id:b,name:'Coletivo sintético B',type:'coletivo_informal'},{id:c,name:'Organização sintética C',type:'organizacao'}]);m.profile.mockResolvedValue({subject:{id:a,nome_publico:'Pessoa sintética A',tipo:'pessoa_fisica'},projects:[]});m.memories.mockResolvedValue([{title:'Conhecimento vindo do banco'}]);m.activities.mockResolvedValue([]);});
it('lists actual authorized presences for all three types, without four hardcoded identities',async()=>{const html=renderToStaticMarkup(await Entry({}));for(const name of ['Pessoa sintética A','Coletivo sintético B','Organização sintética C'])expect(html).toContain(name);expect(html).not.toContain('Static collection');expect(m.memories).not.toHaveBeenCalled();});
it('composes existing editors and reads persisted knowledge for an explicitly selected presence',async()=>{const html=renderToStaticMarkup(await Entry({searchParams:Promise.resolve({presenca:a})}));expect(m.profile).toHaveBeenCalledWith(a);expect(m.memories).toHaveBeenCalledWith(a);expect(html).toContain('Editor: Pessoa sintética A');expect(html).toContain('Conhecimento vindo do banco');expect(html).toContain('Realizações da presença');});
it('rejects a foreign presence before loading its private content',async()=>{await expect(Entry({searchParams:Promise.resolve({presenca:'44444444-4444-4444-8444-444444444444'})})).rejects.toThrow('not-found');expect(m.profile).not.toHaveBeenCalled();expect(m.memories).not.toHaveBeenCalled();});
it('rejects manipulated multi-value presence parameters',async()=>{await expect(Entry({searchParams:Promise.resolve({presenca:[a,b]})})).rejects.toThrow('not-found');expect(m.profile).not.toHaveBeenCalled();});
it('fails closed rather than inserting a demonstration identity on membership service failure',async()=>{m.presences.mockRejectedValue(Error('private backend detail'));const html=renderToStaticMarkup(await Entry({}));expect(html).toContain('Não foi possível consultar suas presenças');expect(html).not.toContain('private backend detail');expect(html).not.toContain('Static collection');});
it('revalidates authority when a binding is revoked between selection and loading',async()=>{m.profile.mockRejectedValue(Error('Acesso indisponível.'));await expect(Entry({searchParams:Promise.resolve({presenca:a})})).rejects.toThrow('not-found');expect(m.memories).not.toHaveBeenCalled();});
it('routes a new account without presences to existing admission, without manufacturing a binding',async()=>{m.presences.mockResolvedValue([]);const html=renderToStaticMarkup(await Entry({}));expect(html).toContain('Você ainda não tem uma presença');expect(html).toContain('href="/meu-espaco"');expect(m.profile).not.toHaveBeenCalled();});
it('keeps reference cartography separate from publishing a participant association',async()=>{const html=renderToStaticMarkup(await Entry({searchParams:Promise.resolve({presenca:a})}));expect(html).toContain('Associações territoriais ainda não são publicadas');expect(html).not.toContain('Static collection');expect(localStorage.length).toBe(0);});

it('offers five ordinary intentions using the existing subject-scoped journeys',async()=>{const html=renderToStaticMarkup(await Entry({searchParams:Promise.resolve({presenca:a})}));for(const label of ['Compartilhar algo','Criar uma iniciativa','Pedir ajuda','Oferecer ajuda','Acompanhar'])expect(html).toContain(label);expect(html).toContain('/meu-espaco/capacidades?presenca='+a);});
