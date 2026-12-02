import {beforeEach,expect,it,vi} from 'vitest';
vi.mock("server-only",()=>({}));const mock=vi.hoisted(()=>({owner:vi.fn(),user:vi.fn(),visible:vi.fn(),query:vi.fn(),bucket:vi.fn(),download:vi.fn(),storage:vi.fn()}));
vi.mock('../../src/lib/database.server',()=>({withTransaction:(run: (sql:unknown)=>unknown)=>run({query:mock.query})}));
vi.mock('../../src/lib/queries/profiles.server',()=>({profileUser:mock.user,ownedProfile:mock.owner}));
vi.mock('../../src/lib/queries/public.server',()=>({publicActivities:{byPublisher:mock.visible}}));
vi.mock('../../src/lib/supabase/admin.server',()=>({adminClient:()=>({storage:{getBucket:mock.bucket,from:mock.storage}})}));
import {changeMedia,readMedia,mediaEditor} from '../../src/lib/portfolio-media/service.server';
const sid='20000000-0000-4000-8000-000000000001', mid='21000000-0000-4000-8000-000000000001';
beforeEach(()=>{
  vi.resetAllMocks();
  vi.stubEnv('SUPABASE_PORTFOLIO_MEDIA_BUCKET','digitap-portfolio-media');
  mock.bucket.mockResolvedValue({data:{public:false,file_size_limit:3*1024*1024}});
  mock.storage.mockReturnValue({download:mock.download});
  mock.download.mockResolvedValue({data:new Blob(['sanitized'])});
  mock.query.mockResolvedValue({rows:[{id:mid,tipo:'galeria',publica:true}]});
  mock.user.mockResolvedValue(null);
});
it('delivers public bytes only from a readable profile and dedicated private bucket',async()=>{
  mock.visible.mockResolvedValue([{}]);
  expect((await readMedia(sid,mid)).mime).toBe('image/webp');
  expect(mock.storage).toHaveBeenCalledWith('digitap-portfolio-media');
  expect(mock.download).toHaveBeenCalledWith(sid+'/'+mid+'.webp');
  expect(mock.user).not.toHaveBeenCalled();
});
it('hides bytes when the last public activity is withdrawn',async()=>{
  mock.visible.mockResolvedValue([]);
  await expect(readMedia(sid,mid)).rejects.toMatchObject({status:404});
  expect(mock.storage).not.toHaveBeenCalled();
});
it('requires a confirmed titular to read private bytes',async()=>{
  mock.query.mockResolvedValue({rows:[{id:mid,tipo:'capa',publica:false}]});
  mock.user.mockResolvedValue({id:'other',email_confirmed_at:'confirmed'});
  mock.owner.mockResolvedValue(null);
  await expect(readMedia(sid,mid)).rejects.toMatchObject({status:404});
  expect(mock.download).not.toHaveBeenCalled();
  mock.owner.mockResolvedValue({id:sid});
  await expect(readMedia(sid,mid)).resolves.toMatchObject({mime:'image/webp'});
});
it('rejects editing a profile without a titular link and changing another subject’s media',async()=>{
  mock.user.mockResolvedValue({id:'other',email_confirmed_at:'confirmed'});
  await expect(mediaEditor(sid)).rejects.toMatchObject({status:404});
  mock.owner.mockResolvedValue({id:sid});
  mock.query.mockResolvedValue({rows:[]});
  await expect(changeMedia('owner',sid,mid,'publicar')).rejects.toMatchObject({status:404});
  expect(mock.query).toHaveBeenCalledWith(expect.stringContaining('where sujeito_id=$1 and id=$2'),[sid,mid]);
  expect(mock.query.mock.calls.some(([sql])=>sql.startsWith('update public.midias_portfolio'))).toBe(false);
});
it('fails closed if the bucket becomes public or evidence and portfolio point to one bucket',async()=>{
  mock.visible.mockResolvedValue([{}]);
  mock.bucket.mockResolvedValue({data:{public:true,file_size_limit:3*1024*1024}});
  await expect(readMedia(sid,mid)).rejects.toMatchObject({status:503});
  vi.stubEnv('SUPABASE_PRIVATE_EVIDENCE_BUCKET','digitap-portfolio-media');
  await expect(readMedia(sid,mid)).rejects.toMatchObject({status:404});
  expect(mock.download).not.toHaveBeenCalled();
});
