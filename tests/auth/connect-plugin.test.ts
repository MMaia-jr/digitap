import {afterEach,expect,it} from 'vitest';
import {createHash} from 'node:crypto';
import {spawnSync} from 'node:child_process';
import {cpSync,existsSync,mkdtempSync,readFileSync,rmSync,symlinkSync,writeFileSync,mkdirSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {dirname,resolve} from 'node:path';
import {connectInstructions} from '../../src/lib/memory/connect-instructions';

const repo=process.cwd(),plugin=resolve(repo,'plugins/digitap-connect'),script=resolve(repo,'scripts/package-digitap-connect.py');
const temps:string[]=[];
afterEach(()=>{for(const path of temps.splice(0))rmSync(path,{recursive:true,force:true});});
function fixture(){const root=mkdtempSync(resolve(tmpdir(),'connect-plugin-'));temps.push(root);cpSync(plugin,resolve(root,'plugins/digitap-connect'),{recursive:true});cpSync(resolve(repo,'LICENSE'),resolve(root,'LICENSE'));return root;}
function python(code:string,args:string[]=[]){return spawnSync('python3',['-c',code,...args],{encoding:'utf8',maxBuffer:2*1024*1024});}
function pack(root:string,out=resolve(root,'bundle.zip'),members?:string[]){return python('import runpy,sys,json; p=runpy.run_path(sys.argv[1]); args={} if len(sys.argv)<5 else {"members":json.loads(sys.argv[4])}; p["build_archive"](sys.argv[2],sys.argv[3],**args)',[script,root,out,...(members?[JSON.stringify(members)]:[])]);}
function zipEntries(file:string){const p=python('import json,sys,zipfile,hashlib; z=zipfile.ZipFile(sys.argv[1]); print(json.dumps([{"name":i.filename,"mode":i.external_attr>>16,"date":list(i.date_time),"sha256":hashlib.sha256(z.read(i)).hexdigest()} for i in z.infolist()]))',[file]);expect(p.status,p.stderr).toBe(0);return JSON.parse(p.stdout) as {name:string;mode:number;date:number[];sha256:string}[];}
const json=(file:string)=>JSON.parse(readFileSync(file,'utf8'));

it('usa manifesto Agent Plugins root e duas skills sem capacidades executáveis',()=>{
 const manifest=json(resolve(plugin,'plugin.json'));
 expect(manifest).toMatchObject({$schema:'https://agent-plugins.org/schemas/1.0.0/plugin.schema.json',name:'digitap-connect',version:'0.1.0',license:'AGPL-3.0-only'});
 expect(Object.keys(manifest).sort()).toEqual(['$schema','description','license','name','version']);
 for(const name of ['preparar-patrimonio','contribuir-digitap']){
  const file=resolve(plugin,'skills',name,'SKILL.md'),body=readFileSync(file,'utf8');
  expect(body).toMatch(new RegExp('^---\\nname: '+name+'\\ndescription: .+\\n---\\n'));
  for(const ref of ['instructions.json','contract.md','memory-import.schema.json'])expect(body).toContain('../../references/'+ref);
  for(const match of body.matchAll(/\]\(([^)]+)\)/g))expect(existsSync(resolve(dirname(file),match[1]))).toBe(true);
  expect(body).not.toMatch(/mcpServers|allowed-tools|hooks:|scripts\/|curl |fetch\(/);
 }
});
it('mantém catálogo apenas AVAILABLE no repositório sem instalação implícita',()=>{
 const catalog=json(resolve(repo,'.agents/plugins/marketplace.json'));
 expect(catalog.plugins).toHaveLength(1);
 expect(catalog.plugins[0]).toMatchObject({name:'digitap-connect',source:{source:'local',path:'./plugins/digitap-connect'},policy:{installation:'AVAILABLE',authentication:'ON_INSTALL'},category:'Productivity'});
});
it('reusa núcleo do serializer da UI e exemplos sem duplicar regras nas skills',()=>{
 const core=json(resolve(plugin,'references/instructions.json'));
 expect(connectInstructions()).toContain(core.preparation);
 for(const name of ['preparar-patrimonio','contribuir-digitap']){
  const skill=readFileSync(resolve(plugin,'skills',name,'SKILL.md'),'utf8');
  expect(skill).not.toContain(core.preparation);
  expect(skill).not.toContain(core.retry);
  expect(skill).toContain('../../examples/');
 }
});
it('gera ZIP determinístico com allowlist exata, raiz nativa e licença intacta',()=>{
 const root=fixture(),a=resolve(root,'a.zip'),b=resolve(root,'b.zip');
 expect(pack(root,a).status).toBe(0);expect(pack(root,b).status).toBe(0);
 expect(readFileSync(a)).toEqual(readFileSync(b));
 const entries=zipEntries(a),names=entries.map(e=>e.name);
 const expected=['plugin.json','README.md','LICENSE','skills/preparar-patrimonio/SKILL.md','skills/contribuir-digitap/SKILL.md','references/instructions.json','references/contract.md','references/memory-import.schema.json','examples/branding-sintetico.json','examples/engenharia-sintetica.json','adapters/COMPATIBILITY.md','adapters/openai.json','adapters/anthropic.json','adapters/gemini.json','adapters/kimi.json','adapters/deepseek-harness.json'].sort();
 expect(names).toEqual(expected);
 for(const entry of entries){expect(entry.mode).toBe(0o100644);expect(entry.date).toEqual([1980,1,1,0,0,0]);expect(entry.sha256).toBe(createHash('sha256').update(readFileSync(resolve(plugin,entry.name))).digest('hex'));}
 expect(readFileSync(resolve(plugin,'LICENSE'))).toEqual(readFileSync(resolve(repo,'LICENSE')));
});
it('exclui arquivos estratégicos, segredos e árvores internas fora da allowlist',()=>{
 const root=fixture(),p=resolve(root,'plugins/digitap-connect');
 for(const file of ['BATCH-estrategico-privado.json','.env','operations/private.json','docs/segredo.md']){const target=resolve(p,file);mkdirSync(dirname(target),{recursive:true});writeFileSync(target,'PRIVATE-SENTINEL-DO-NOT-SHIP');}
 const out=resolve(root,'safe.zip');expect(pack(root,out).status).toBe(0);
 expect(readFileSync(out).includes(Buffer.from('PRIVATE-SENTINEL-DO-NOT-SHIP'))).toBe(false);
 expect(zipEntries(out).some(e=>/BATCH|\.env|operations|docs\//.test(e.name))).toBe(false);
});
it.each(['../escape.json','/absolute.json','skills/../../escape.json','references\\escape.json'])('rejeita caminho de membro arbitrário: %s',member=>{
 const root=fixture();expect(pack(root,resolve(root,'bad.zip'),[member]).status).not.toBe(0);expect(existsSync(resolve(root,'bad.zip'))).toBe(false);
});
it('rejeita link simbólico em fonte aprovada antes de escrever ZIP',()=>{
 const root=fixture(),source=resolve(root,'plugins/digitap-connect/references/instructions.json');
 rmSync(source);symlinkSync(resolve(root,'LICENSE'),source);
 expect(pack(root).status).not.toBe(0);expect(existsSync(resolve(root,'bundle.zip'))).toBe(false);
});
it('rejeita diretório simbólico e saída simbólica sem tocar destino',()=>{
 const root=fixture(),skills=resolve(root,'plugins/digitap-connect/skills'),external=resolve(root,'external-skills');cpSync(skills,external,{recursive:true});rmSync(skills,{recursive:true});symlinkSync(external,skills);
 expect(pack(root).status).not.toBe(0);
 const clean=fixture(),target=resolve(clean,'sentinel');writeFileSync(target,'PRESERVE');symlinkSync(target,resolve(clean,'bundle.zip'));
 expect(pack(clean).status).not.toBe(0);expect(readFileSync(target,'utf8')).toBe('PRESERVE');
});
it('rejeita drift do núcleo e exemplos em versão congelada',()=>{
 for(const file of ['references/instructions.json','references/memory-import.schema.json','examples/branding-sintetico.json']){
  const root=fixture(),path=resolve(root,'plugins/digitap-connect',file),value=json(path);value.unreviewed='drift';writeFileSync(path,JSON.stringify(value));
  expect(pack(root).status).not.toBe(0);expect(existsSync(resolve(root,'bundle.zip'))).toBe(false);
 }
});
it('rejeita licenciamento divergente e manifesto com execução embutida',()=>{
 for(const mode of ['license','manifest']){
  const root=fixture(),p=resolve(root,'plugins/digitap-connect');
  if(mode==='license')writeFileSync(resolve(p,'LICENSE'),'MIT');else{const manifest=json(resolve(p,'plugin.json'));manifest.hooks={command:'run'};writeFileSync(resolve(p,'plugin.json'),JSON.stringify(manifest));}
  expect(pack(root).status).not.toBe(0);
 }
});
