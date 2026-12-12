import {expect,it} from 'vitest';
import {readFileSync,readdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
import snapshot from '../../src/lib/mvp-01.snapshot.json';
const evidence=JSON.parse(readFileSync('tests/fixtures/mvp-historical-evidence.json','utf8'));
it('fontes históricas preservam hash/versão e projeção sanitizada verificável sem depender da profundidade do checkout',()=>{
 expect(snapshot.manualUpdate).toBe(true);expect(snapshot.schemaVersion).toBe(1);
 for(const s of snapshot.sources){
  expect(s.id).toBeTruthy();expect(s.version).toBeTruthy();expect(s.locator).toBeTruthy();
  const projected=evidence.sources.find((p:{id:string})=>p.id===s.id);expect(projected).toBeTruthy();
  expect(projected.originalSha256).toBe(s.sha256);expect(projected.sourceVerifiedLocally).toBe(true);
  expect(createHash('sha256').update(projected.excerpt).digest('hex')).toBe(projected.excerptSha256);
  expect(projected.locator).toBe(s.locator);expect(projected.limits).toContain('não substitui');
 }
 const ids=new Set(snapshot.sources.map(s=>s.id));expect(ids.size).toBe(snapshot.sources.length);
 for(const item of [snapshot.objective,snapshot.decision,...snapshot.fronts,...snapshot.fronts.flatMap(f=>f.states),...snapshot.blockers,...snapshot.dependencies,...snapshot.nextActions]){
  expect(item.sources.length).toBeGreaterThan(0);for(const id of item.sources)expect(ids.has(id),id).toBe(true);
 }
 const fronts=new Set(snapshot.fronts.map(f=>f.id));
 for(const d of snapshot.dependencies){expect(fronts.has(d.from)).toBe(true);expect(fronts.has(d.to)).toBe(true);}
});
it('projeção não contém credenciais, caminhos pessoais nem promoção de Draft para integração',()=>{
 const text=JSON.stringify(snapshot);
 expect(text).not.toMatch(/\/Users\/|Bearer\s|eyJ[a-zA-Z0-9_-]{16}|service_role|postgres:\/\/|@gmail\.com/);
 for(const f of snapshot.fronts){
  expect(new Set(f.states.map(s=>s.dimension)).size).toBe(6);
  for(const s of f.states.filter(s=>['main','human','usage'].includes(s.dimension)))expect(s.status).not.toBe('verificado');
 }
});
it('rota é dinâmica, somente de servidor e carrega JSON depois do controle existente; nenhum cliente importa a projeção',()=>{
 const route=readFileSync('src/app/meu-espaco/mvp-01/page.tsx','utf8');
 expect(route).toContain("import 'server-only'");expect(route).toContain("dynamic = 'force-dynamic'");
 expect(route.indexOf('!viewer.editorial')).toBeLessThan(route.indexOf("import('../../.."));
 const walk=(p:string)=>{for(const item of readdirSync(p,{withFileTypes:true})){const file=p+'/'+item.name;if(item.isDirectory())walk(file);else if(/\.[tj]sx?$/.test(file)){
  const text=readFileSync(file,'utf8');if(/^['"]use client['"]/m.test(text))expect(text,file).not.toContain('mvp-01.snapshot');
 }}};walk('src');
 expect(readFileSync('src/components/MvpRealizationView.tsx','utf8')).toContain("import 'server-only'");
});
it('composição oferece reflow, foco, texto e não depende de movimento',()=>{
 const css=readFileSync('src/components/MvpRealizationView.module.css','utf8');
 expect(css).toContain('minmax(0, 1fr)');expect(css).toContain('overflow-wrap: anywhere');expect(css).toContain(':focus-visible');
 expect(css).not.toMatch(/animation\s*:|transition\s*:|min-width:\s*\d{3,}px/);
});
