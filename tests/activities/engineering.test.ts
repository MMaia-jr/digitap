import {expect,it,vi} from 'vitest';
import {advance,proposal,command} from '../../src/lib/activities/engineering';

const scope={
 atividade_id:crypto.randomUUID(),repo:'digitap' as const,destino:'main',ref:'feature/a',
 candidato:'a'.repeat(40),base:'b'.repeat(40),testes:'c'.repeat(64),revisao:'d'.repeat(64),
 efeitos:'Avançar main',condicoes:'Revisão concluída',validade:'2030-01-01T00:00:00Z'
};
it('rejects injected authority',()=>{
 expect(proposal.safeParse({...scope,owner:true}).success).toBe(false);
 expect(command.safeParse({acao:'aprovar',id:crypto.randomUUID(),pedido_id:crypto.randomUUID(),motivo:'revisado',papel:'administrador'}).success).toBe(false);
});
it('limits execution to one approved attempt and owner reconciliation',()=>{
 expect(advance('pendente','aprovar')).toBe('aprovada');
 expect(advance('pendente','recusar')).toBe('recusada');
 expect(advance('aprovada','revogar')).toBe('revogada');
 expect(advance('aprovada','executar')).toBe('incerta');
 for(const state of ['pendente','incerta','concluida','falhou','recusada','revogada'])
  expect(()=>advance(state,'executar')).toThrow();
 expect(advance('incerta','concluir')).toBe('concluida');
 expect(advance('incerta','falhar')).toBe('falhou');
});

import {execFileSync} from 'node:child_process';
import {mkdtempSync,rmSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {checkMerge} from '../../src/lib/activities/engineering';

it('blocks expiry and changed candidate, base, evidence or conditions',()=>{
 expect(()=>checkMerge(scope,scope,false)).toThrow();
 for(const patch of [{base:'c'.repeat(40)},{candidato:'e'.repeat(40)},{testes:'e'.repeat(64)},{condicoes:'Outra condição'}])
  expect(()=>checkMerge(scope,{...scope,...patch},true)).toThrow();
});

vi.mock('server-only',()=>({}));
vi.mock('../../src/lib/supabase/server',()=>({}));
vi.mock('../../src/lib/supabase/admin.server',()=>({}));
vi.mock('../../src/lib/auth/gateway.server',()=>({}));
import {observe} from '../../src/lib/activities/engineering.server';

it('merges only a disposable approved fast-forward and recovers the receipt',async()=>{
 const cwd=mkdtempSync(join(tmpdir(),'digitap-merge-'));
 const git=(...args:string[])=>execFileSync('/usr/bin/git',args,{
  cwd,encoding:'utf8',env:{NODE_ENV:'test',PATH:'/usr/bin:/bin',GIT_CONFIG_GLOBAL:'/dev/null',GIT_CONFIG_NOSYSTEM:'1'},
  stdio:['ignore','pipe','pipe']
 }).trim();
 try{
  git('init','-b','main','.');
  const commit=(name:string)=>git('-c','user.name=Fixture','-c','user.email=test@example.invalid','commit','--allow-empty','-m',name);
  commit('base');
  const base=git('rev-parse','HEAD');
  git('switch','-c',scope.ref);
  commit('candidate');
  const candidato=git('rev-parse','HEAD');
  git('switch','main');
  const approved={...scope,base,candidato};
  writeFileSync(join(cwd,'escopo.json'),JSON.stringify(approved));
  vi.stubEnv('DIGITAP_MERGE_FIXTURE',cwd);
  expect(await observe(approved)).toEqual(approved);
  let state='pendente';
  async function execute(){
   const next=advance(state,'executar');
   checkMerge(approved,await observe(approved),true);
   state=next;
   git('merge','--ff-only',candidato);
  }
  await expect(execute()).rejects.toThrow();
  expect(git('rev-parse','main')).toBe(base);
  state=advance(state,'aprovar');
  await execute();
  expect(git('rev-parse','main')).toBe(candidato);
  await expect(execute()).rejects.toThrow();
  state=advance(state,'concluir');
  await expect(execute()).rejects.toThrow();
 }finally{vi.unstubAllEnvs();rmSync(cwd,{recursive:true,force:true});}
});
