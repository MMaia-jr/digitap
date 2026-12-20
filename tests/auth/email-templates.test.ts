import {readFileSync,existsSync,mkdtempSync,mkdirSync,writeFileSync} from 'node:fs';
import {resolve,join,dirname} from 'node:path';
import {tmpdir} from 'node:os';
import {describe,expect,it} from 'vitest';
import {validateMegazordTemplateConfig} from '../../scripts/e2e-server.mjs';
import {verifyArtifacts} from '../../scripts/verify-engineering-artifacts.mjs';
const config=readFileSync(resolve('supabase/config.toml'),'utf8');
const isolatedProject='project_id = "mz-homolog-20261205-01"';
const names=['confirmation','recovery'] as const;
type Name=typeof names[number];
async function templateContract(text:string,name:Name,root=resolve('.')){
 const lines=text.split(/\r?\n/).map(line=>line.trim()).filter(line=>line&&!line.startsWith('#'));
 if(lines.includes(isolatedProject)){
  // The default-template exception belongs only to this exact isolated project.
  expect(lines.filter(line=>line.startsWith('project_id'))).toEqual([isolatedProject]);
  validateMegazordTemplateConfig(text);
  const manifest=JSON.parse(readFileSync(resolve(root,'supabase/homologation-manifest.json'),'utf8')) as {projectId:string;templates:{path:string;sha256:string}[]};
  expect(manifest.projectId).toBe('mz-homolog-20261205-01');
  expect(manifest.templates.map(entry=>entry.path)).toEqual(names.map(value=>'supabase/templates/'+value+'.html'));
  const report=await verifyArtifacts(root,{version:1,files:manifest.templates});
  expect(report.status).toBe('PASS');
  return;
 }
 // Preserve the original custom-template assertions for every other profile.
 const section=text.split(`[auth.email.template.${name}]`)[1]?.split('\n[')[0];
 const relative=section?.match(/content_path\s*=\s*"([^"]+)"/)?.[1];
 expect(relative).toBeTruthy();
 const file=resolve(root,relative!);
 expect(file.startsWith(resolve(root,'supabase/templates')+'/')).toBe(true);
 expect(existsSync(file)).toBe(true);
}
function fixture({omit,tamper}:{omit?:Name;tamper?:Name}={}){
 const root=mkdtempSync(join(tmpdir(),'digitap-email-template-contract-'));
 const manifest=JSON.parse(readFileSync(resolve('supabase/homologation-manifest.json'),'utf8')) as {templates:{path:string;sha256:string}[]};
 for(const entry of manifest.templates){const name=entry.path.includes('confirmation')?'confirmation':'recovery';if(name===omit)continue;const file=resolve(root,entry.path);mkdirSync(dirname(file),{recursive:true});writeFileSync(file,readFileSync(resolve(entry.path)));if(name===tamper)writeFileSync(file,'Synthetic tampered template');}
 mkdirSync(resolve(root,'supabase'),{recursive:true});writeFileSync(resolve(root,'supabase/homologation-manifest.json'),JSON.stringify(manifest));
 return root;
}
describe('templates de Auth preservados pelo contrato de cada perfil',()=>{
 it.each(names)('%s mantém o contrato vigente e os originais locais',async name=>{await templateContract(config,name);});
 it.each(names)('perfil diferente mantém arquivo customizado %s e confinamento original',async name=>{
  const root=fixture(),foreign='project_id = "foreign-project"\n'+names.map(n=>`[auth.email.template.${n}]\ncontent_path = "supabase/templates/${n}.html"`).join('\n');await templateContract(foreign,name,root);
 });
 it('perfil estrangeiro sem templates não herda a exceção Megazord',async()=>{await expect(templateContract('project_id = "foreign-project"','confirmation',fixture())).rejects.toThrow();});
 it('perfil estrangeiro não aceita arquivo customizado fora de supabase/templates',async()=>{const root=fixture();await expect(templateContract('project_id = "foreign-project"\n[auth.email.template.confirmation]\ncontent_path = "package.json"','confirmation',root)).rejects.toThrow();});
 it.each(names)('Megazord nega original %s alterado',async name=>{await expect(templateContract(isolatedProject,name,fixture({tamper:name}))).rejects.toThrow();});
 it.each(names)('Megazord nega original %s ausente',async name=>{await expect(templateContract(isolatedProject,name,fixture({omit:name}))).rejects.toThrow();});
 it.each([
  '[auth.email.template.confirmation]\ncontent_path = "custom.html"',
  '[auth.email]\ntemplate = { confirmation = { content_path = "custom.html" } }',
  'auth.email.template.confirmation.content_path = "custom.html"',
  '["auth"."email"."template"."confirmation"]\ncontent_path = "custom.html"',
  '[auth.email]\n"template" = {}',
 ])('Megazord nega customização ou TOML ambíguo usando o supervisor: %s',async suffix=>{await expect(templateContract(isolatedProject+'\n'+suffix,'confirmation',fixture())).rejects.toThrow('MZ_TEMPLATE_CONFIG');});
 it('nega project_id duplicado em vez de presumir o perfil vigente',async()=>{await expect(templateContract(isolatedProject+'\nproject_id = "foreign-project"','confirmation',fixture())).rejects.toThrow();});
});
