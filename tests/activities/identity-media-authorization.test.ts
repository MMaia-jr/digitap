import {beforeEach,expect,it,vi} from 'vitest';
vi.mock('server-only',()=>({}));
const m=vi.hoisted(()=>({query:vi.fn(),user:vi.fn(),owner:vi.fn(),activities:vi.fn(),eligible:vi.fn(),download:vi.fn(),remove:vi.fn()}));
vi.mock('../../src/lib/database.server',()=>({withTransaction:(run:(sql:unknown)=>unknown)=>run({query:m.query})}));
vi.mock('../../src/lib/queries/profiles.server',()=>({profileUser:m.user,ownedProfile:m.owner}));
vi.mock('../../src/lib/queries/public.server',()=>({publicActivities:{byPublisher:m.activities}}));
vi.mock('../../src/lib/portfolio-media/identity-publication.server',()=>({identityMediaKind:(kind:string)=>['retrato','capa'].includes(kind),publicIdentitySubjects:m.eligible,portfolioMediaEnabled:()=>true}));
vi.mock('../../src/lib/supabase/admin.server',()=>({adminClient:()=>({storage:{getBucket:async()=>({data:{public:false,file_size_limit:3145728}}),from:()=>({download:m.download,remove:m.remove})}})}));
import {readMedia,changeMedia,listMedia} from '../../src/lib/portfolio-media/service.server';
const sid='20000000-0000-4000-8000-000000000001',mid='21000000-0000-4000-8000-000000000001';
let kind='retrato',published=true;
beforeEach(()=>{vi.resetAllMocks();kind='retrato';published=true;vi.stubEnv('SUPABASE_PORTFOLIO_MEDIA_BUCKET','digitap-portfolio-media');m.user.mockResolvedValue(null);m.owner.mockResolvedValue({id:sid});m.activities.mockResolvedValue([]);m.eligible.mockResolvedValue(new Set([sid]));m.download.mockResolvedValue({data:new Blob(['authorized synthetic bytes'])});m.remove.mockResolvedValue({});m.query.mockImplementation(async()=>({rows:[{id:mid,tipo:kind,publica:published,pronta:true}],rowCount:1}));});
for(const type of ['pessoa_fisica','organizacao','coletivo_informal'])for(const mediaKind of ['retrato','capa']){
 it(type+' exposes explicitly published '+mediaKind+' without a previous activity',async()=>{kind=mediaKind;await expect(readMedia(sid,mid)).resolves.toMatchObject({mime:'image/webp'});expect(m.download).toHaveBeenCalledOnce();expect(m.activities).not.toHaveBeenCalled();expect(m.eligible).toHaveBeenCalledWith(expect.anything(),[sid]);});
}
it.each(['galeria','video'])('does not extend the exception to %s without an activity',async k=>{kind=k;await expect(readMedia(sid,mid)).rejects.toMatchObject({status:404});expect(m.download).not.toHaveBeenCalled();});
it('hiding a published identity immediately denies the next anonymous byte read',async()=>{published=false;await expect(readMedia(sid,mid)).rejects.toMatchObject({status:404});expect(m.download).not.toHaveBeenCalled();});
it('does not expose identity belonging to an ineligible presence',async()=>{m.eligible.mockResolvedValue(new Set());await expect(readMedia(sid,mid)).rejects.toMatchObject({status:404});expect(m.download).not.toHaveBeenCalled();});
it('blocks explicit identity publication for an authorized but ineligible presence',async()=>{m.eligible.mockResolvedValue(new Set());await expect(changeMedia('owner',sid,mid,'publicar')).rejects.toMatchObject({status:403});expect(m.query.mock.calls.some(([sql])=>sql.startsWith('update public.midias_portfolio'))).toBe(false);});
it('rechecks authority before publication when representation is suspended',async()=>{m.owner.mockResolvedValue(null);await expect(changeMedia('suspended',sid,mid,'publicar')).rejects.toMatchObject({status:404});expect(m.query).not.toHaveBeenCalled();});
it('uses the persisted kind and scoped media ID for publication, not a client-selected exception',async()=>{await changeMedia('owner',sid,mid,'publicar');expect(m.eligible).toHaveBeenCalledWith(expect.anything(),[sid]);expect(m.query).toHaveBeenCalledWith(expect.stringContaining('where sujeito_id=$1 and id=$2'),expect.arrayContaining([sid,mid]));});
it('public profile listing keeps only identity when no activity is public',async()=>{m.query.mockResolvedValue({rows:[{id:mid,tipo:'retrato',publica:true,pronta:true},{id:'cover',tipo:'capa',publica:true,pronta:true},{id:'gallery',tipo:'galeria',publica:true,pronta:true},{id:'video',tipo:'video',publica:true,pronta:true}]});const media=await listMedia(sid);expect(media.map(item=>item.tipo)).toEqual(['retrato','capa']);});
it('an unauthorized account cannot obtain private identity bytes',async()=>{published=false;m.user.mockResolvedValue({id:'other',email_confirmed_at:'confirmed'});m.owner.mockResolvedValue(null);await expect(readMedia(sid,mid)).rejects.toMatchObject({status:404});expect(m.download).not.toHaveBeenCalled();});
it('missing or removed media is denied before Storage access',async()=>{m.query.mockResolvedValue({rows:[]});await expect(readMedia(sid,mid)).rejects.toMatchObject({status:404});expect(m.download).not.toHaveBeenCalled();});
