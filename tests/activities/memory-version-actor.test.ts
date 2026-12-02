import {beforeEach,expect,it,vi} from 'vitest';
import type {Sql,Transaction} from '../../src/lib/database.server';
vi.mock('server-only',()=>({}));
vi.mock('../../src/lib/database.server',()=>({withTransaction:vi.fn()}));
const mock=vi.hoisted(()=>({owner:vi.fn(),views:vi.fn()}));
vi.mock('../../src/lib/queries/profiles.server',()=>({profileUser:vi.fn(),ownedProfile:mock.owner}));
vi.mock('../../src/lib/memory/read.server',()=>({latestMemory:'with latest as() ',memoryView:vi.fn(),memoryViews:mock.views}));
import {createMemoryService} from '../../src/lib/memory/service.server';
beforeEach(()=>{mock.views.mockImplementation(async(_sql:unknown,rows:{id:string;versao:number}[])=>rows.map(r=>({id:r.id,version:r.versao})));});
const id='10000000-0000-4000-8000-000000000001';
function setup(){const query=vi.fn().mockResolvedValue({rows:[{id,versao:2,sujeito_id:id,registrado_por_nome:'Ator B público'},{id,versao:1,sujeito_id:id,registrado_por_nome:'Ator A público'}]});return{query,service:createMemoryService({actor:async()=>({id:'actor',email_confirmed_at:'confirmed'}),transaction:(async(fn:(sql:Sql)=>Promise<unknown>)=>fn({query} as unknown as Sql))as Transaction})};}
it('recovers the technical actor of each private version separately from source authors',async()=>{mock.owner.mockResolvedValue({id});const s=setup();expect(await s.service.history(id)).toEqual([{id,version:2,recordedBy:'Ator B público'},{id,version:1,recordedBy:'Ator A público'}]);expect(s.query.mock.calls[0][0]).toContain('pessoas_fisicas');});
it('does not disclose historical actor names to an account without authority',async()=>{mock.owner.mockResolvedValue(null);await expect(setup().service.history(id)).rejects.toMatchObject({status:404});});
it('does not attach private actor labels to ordinary projections',async()=>{mock.owner.mockResolvedValue({id});expect((await setup().service.own(id)).some(r=>Object.hasOwn(r,'recordedBy'))).toBe(false);});

it('keeps actor attribution aligned by immutable version when another version is omitted',async()=>{mock.owner.mockResolvedValue({id});mock.views.mockResolvedValueOnce([{id,version:1}]);expect(await setup().service.history(id)).toEqual([{id,version:1,recordedBy:'Ator A público'}]);});
