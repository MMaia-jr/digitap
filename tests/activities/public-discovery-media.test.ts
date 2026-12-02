import {beforeEach,expect,it,vi} from 'vitest';
vi.mock('server-only',()=>({}));
const mock=vi.hoisted(()=>({query:vi.fn(),byIds:vi.fn(),identities:vi.fn()}));
vi.mock('../../src/lib/database.server',()=>({withTransaction:(run:(sql:unknown)=>unknown)=>run({query:mock.query})}));
vi.mock('../../src/lib/queries/public.server',()=>({publicActivities:{byIds:mock.byIds}}));
vi.mock('../../src/lib/portfolio-media/identity-publication.server',async importOriginal=>({...await importOriginal<typeof import('../../src/lib/portfolio-media/identity-publication.server')>(),publicIdentitySubjects:mock.identities}));
import {publicPortfolioMedia} from '../../src/lib/portfolio-media/portraits.server';
const subject='20000000-0000-4000-8000-000000000001',other='20000000-0000-4000-8000-000000000002';
const media={id:'21000000-0000-4000-8000-000000000001',sujeito_id:subject,tipo:'galeria',descricao:'Estudo gráfico fictício',publica:true,pronta:true};
const activity={id:'public-activity'};
beforeEach(()=>{vi.resetAllMocks();mock.identities.mockResolvedValue(new Set([subject]));vi.stubEnv('SUPABASE_PORTFOLIO_MEDIA_BUCKET','digitap-portfolio-media');mock.query.mockImplementation((sql:string)=>Promise.resolve({rows:sql.includes('midias_portfolio')?[media]:[{id:activity.id,sujeito_id:subject}]}));mock.byIds.mockResolvedValue([activity]);});
it('retrieves a public gallery and video in one subject batch without assigning activity ownership',async()=>{
 const rows=[media,{...media,id:'video',tipo:'video'},{...media,id:'portrait',tipo:'retrato'},{...media,id:'cover',tipo:'capa'}];
 mock.query.mockImplementation((sql:string)=>Promise.resolve({rows:sql.includes('midias_portfolio')?rows:[{id:activity.id,sujeito_id:subject}]}));
 const result=await publicPortfolioMedia([subject,subject,other]);
 expect(result[subject]).toHaveLength(4);expect(result[subject].map(item=>item.tipo)).toEqual(['galeria','video','retrato','capa']);
 expect(result[subject][0]).toEqual({id:media.id,tipo:'galeria',descricao:media.descricao,publica:true,pronta:true});
 expect(mock.query).toHaveBeenCalledTimes(2);expect(mock.query.mock.calls[0][1]).toEqual([[subject,other]]);expect(mock.byIds).toHaveBeenCalledOnce();
 expect(mock.query.mock.calls[0][0]).toContain('pronta and publica');
});
it('does not treat public media or public memory as permission without a readable activity',async()=>{mock.byIds.mockResolvedValue([]);expect(await publicPortfolioMedia([subject])).toEqual({});});
it.each([{...media,publica:false},{...media,pronta:false},{...media,tipo:'arquivo'},{...media,sujeito_id:other}])('does not project private/incomplete/unknown/foreign media from a malformed adapter',async row=>{mock.query.mockImplementation((sql:string)=>Promise.resolve({rows:sql.includes('midias_portfolio')?[row]:[{id:activity.id,sujeito_id:subject}]}));expect(await publicPortfolioMedia([subject])).toEqual({});});
it('retains the approved current project gate and validates its public activity before exposing media',async()=>{
 await publicPortfolioMedia([subject]);const query=mock.query.mock.calls[1][0];
 expect(query).toContain('a.sujeito_id=s.id');expect(query).toContain("ps.estado in ('pendente','ativo')");expect(query).toContain("a.projeto_aprovacao='aprovada'");expect(query).toContain('a.projeto_versao_aprovada=a.numero_versao_publicada');
 mock.byIds.mockResolvedValue([{id:'unrelated'}]);expect(await publicPortfolioMedia([subject])).toEqual({});
});
it('does not return storage paths, bytes or account information',async()=>{mock.query.mockImplementation((sql:string)=>Promise.resolve({rows:sql.includes('midias_portfolio')?[{...media,path:'private/object',bytes:'hidden',conta_id:'hidden'}]:[{id:activity.id,sujeito_id:subject}]}));expect(JSON.stringify(await publicPortfolioMedia([subject]))).not.toMatch(/private\/object|bytes|conta_id|sujeito_id/);});
it('avoids storage and authorization queries for an empty batch, absent media or disabled feature',async()=>{
 expect(await publicPortfolioMedia([])).toEqual({});expect(mock.query).not.toHaveBeenCalled();
 mock.query.mockResolvedValue({rows:[]});expect(await publicPortfolioMedia([subject])).toEqual({});expect(mock.byIds).not.toHaveBeenCalled();
 mock.query.mockClear();vi.stubEnv('SUPABASE_PORTFOLIO_MEDIA_BUCKET','');expect(await publicPortfolioMedia([subject])).toEqual({});expect(mock.query).not.toHaveBeenCalled();
});
it('fails closed on publication validation failure instead of presenting unchecked gallery data',async()=>{mock.byIds.mockRejectedValue(Error('unavailable'));await expect(publicPortfolioMedia([subject])).rejects.toThrow('unavailable');});

it('VIS03 separates published identity from galleries and videos when no public activity exists',async()=>{
 const rows=[media,{...media,id:'video',tipo:'video'},{...media,id:'portrait',tipo:'retrato'},{...media,id:'cover',tipo:'capa'}];
 mock.query.mockImplementation((sql:string)=>Promise.resolve({rows:sql.includes('midias_portfolio')?rows:[]}));mock.byIds.mockResolvedValue([]);
 const result=await publicPortfolioMedia([subject]);expect(result[subject].map(item=>item.tipo)).toEqual(['retrato','capa']);
});
it('VIS03 rejects identity of an ineligible presence without weakening the activity gate for other media',async()=>{
 const rows=[media,{...media,id:'video',tipo:'video'},{...media,id:'portrait',tipo:'retrato'},{...media,id:'cover',tipo:'capa'}];
 mock.query.mockImplementation((sql:string)=>Promise.resolve({rows:sql.includes('midias_portfolio')?rows:[{id:activity.id,sujeito_id:subject}]}));mock.identities.mockResolvedValue(new Set());
 expect((await publicPortfolioMedia([subject]))[subject].map(item=>item.tipo)).toEqual(['galeria','video']);
});
it('VIS03 queries identity eligibility once for a batch of portrait and cover without activity recovery',async()=>{
 mock.query.mockResolvedValue({rows:[{...media,tipo:'retrato'},{...media,id:'cover',tipo:'capa'}]});
 expect((await publicPortfolioMedia([subject,subject]))[subject]).toHaveLength(2);expect(mock.identities).toHaveBeenCalledOnce();expect(mock.identities.mock.calls[0][1]).toEqual([subject]);expect(mock.byIds).not.toHaveBeenCalled();
});
