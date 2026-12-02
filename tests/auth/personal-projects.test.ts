import {beforeEach,expect,it,vi} from 'vitest';
vi.mock('server-only',()=>({}));
const d=vi.hoisted(()=>({owner:vi.fn(),query:vi.fn(),profile:vi.fn()}));
vi.mock('next/navigation',()=>({redirect:(path:string)=>{throw Error(path)}}));
vi.mock('next/cache',()=>({revalidatePath:vi.fn()}));
vi.mock('../../src/lib/database.server',()=>({withTransaction:async(fn:(s:unknown)=>unknown)=>fn({query:d.query})}));
vi.mock('../../src/lib/queries/profiles.server',()=>({profileUser:d.profile,ownedProfile:d.owner}));
import {createProject} from '../../src/app/dashboard/actions';
import {ownedProject} from '../../src/lib/queries/collaboration.server';
const subject='10000000-0000-4000-8000-000000000001',project='20000000-0000-4000-8000-000000000001';
beforeEach(()=>{vi.clearAllMocks();d.profile.mockResolvedValue({id:'owner',email_confirmed_at:'2026-11-27'});d.owner.mockResolvedValue({id:subject,tipo:'pessoa_fisica',conta_id:'account'});d.query.mockResolvedValue({rows:[]});});
it('PF cria iniciativa pessoal sob sua titularidade, sem constituir organização',async()=>{
 const form=new FormData();form.set('sujeito_id',subject);form.set('titulo','Memória compartilhada');form.set('descricao','Acervo sob curadoria pessoal, sem mandato sobre movimentos.');form.set('ano','2026');
 await expect(createProject(form)).rejects.toThrow('/dashboard/pessoa-fisica?salvo=projeto');
 expect(d.query).toHaveBeenCalledWith(expect.stringContaining('insert into public.projetos'),[subject,'Memória compartilhada','Acervo sob curadoria pessoal, sem mandato sobre movimentos.',2026]);
});
it('titular PF recupera seu projeto; administrador sem vínculo não ganha autoridade',async()=>{
 d.query.mockResolvedValue({rows:[{id:project,sujeito_id:subject,titulo:'Acervo',descricao:'Curadoria',ano:2026}]});
 expect((await ownedProject({query:d.query} as never,'owner',project)).owner.id).toBe(subject);
 d.owner.mockResolvedValue(null);await expect(ownedProject({query:d.query} as never,'admin',project)).rejects.toMatchObject({status:403});
});
