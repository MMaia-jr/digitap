import {expect,it,vi} from 'vitest';
import type {Sql} from '../../src/lib/database.server';
import {createCodexGroupOperation} from '../../src/lib/discussions/codex.server';
vi.mock('server-only',()=>({}));
vi.mock('../../src/lib/database.server',()=>({withTransaction:vi.fn()}));
const id='11111111-1111-4111-8111-111111111111';
const peer='22222222-2222-4222-8222-222222222222';
const expiry=new Date(Date.now()+60_000);
const mandate={id,group_id:id,project_id:id,request_id:id,read:true,expires:expiry,agent_name:'Codex'};
const review={codexMandateId:id,museMandateId:peer,groupId:id,requestId:id,codexContributionId:peer,museBindingId:peer,credentialDigest:'d'.repeat(64),expiresAt:expiry.toISOString(),museRegrant:false};
it('nega recuperação sem autorização explícita do par',async()=>{
 const query=vi.fn().mockResolvedValueOnce({rows:[]}).mockResolvedValue({rows:[mandate]});
 const run=createCodexGroupOperation(work=>work({query} as Sql),{cooperation:true,requireClientBinding:true});
 await expect(run('Bearer '+'a'.repeat(64),{action:'recover'})).rejects.toMatchObject({status:404});
 expect(query).toHaveBeenCalledTimes(2);
});
it('restringe recuperação ao par e grupo explicitamente autorizados',async()=>{
 const entries=[{id:peer,text:'revisão',author:'Muse/TxAI'}];
 const query=vi.fn().mockResolvedValueOnce({rows:[]}).mockResolvedValueOnce({rows:[mandate]}).mockResolvedValueOnce({rows:entries});
 const run=createCodexGroupOperation(work=>work({query} as Sql),{cooperation:true,requireClientBinding:true,reviews:()=>[review]});
 expect(await run('Bearer '+'a'.repeat(64),{action:'recover'})).toEqual({agent:'Codex',entries});
 expect(query.mock.calls[2][1]).toEqual([id,id,peer,peer,id,null]);
 expect(query.mock.calls[2][0]).toContain("m.agente='Muse/TxAI'");
});
it('nega autorização de outro grupo ou vencida antes de ler contribuições',async()=>{
 for(const wrong of [{...review,groupId:peer},{...review,expiresAt:'2020-01-01T00:00:00.000Z'}]){
 const query=vi.fn().mockResolvedValueOnce({rows:[]}).mockResolvedValue({rows:[mandate]});
 const run=createCodexGroupOperation(work=>work({query} as Sql),{cooperation:true,requireClientBinding:true,reviews:()=>[wrong]});
 await expect(run('Bearer '+'a'.repeat(64),{action:'recover'})).rejects.toMatchObject({status:404});expect(query).toHaveBeenCalledTimes(2);
 }
});
