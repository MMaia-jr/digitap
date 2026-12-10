const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {createScene,wordmark,validateContent}=require('../scene.cjs');
const data=require('../content.json');
test('cena e letreiro são ASCII imprimível, retangulares e determinísticos',()=>{const a=createScene({seed:3302205}),b=createScene({seed:3302205});assert.deepEqual(a,b);assert.equal(a.lines.length,82);assert.ok(a.lines.every(l=>l.length===192&&!/[^\x20-\x7e]/.test(l)));assert.ok(wordmark().every(l=>!/[^\x20-\x7e]/.test(l)));assert.ok(!a.lines.join('').includes('⣿'));});
test('todos os marcos têm região navegável sem fingir cartografia',()=>{const a=createScene({seed:3302205});for(const id of ['cristo','ponte','igreja','praca','rio'])assert.ok(a.regions.some(r=>r.id===id));assert.equal(a.georeferenced,false);assert.equal(a.representation,'interpretacao_autoral');});
test('fatos, demonstrações e visão mantêm fontes e natureza distintas',()=>{assert.equal(validateContent(data),true);for(const r of data.records){assert.ok(['documentado','teste_sintetico','visao'].includes(r.nature));assert.ok(r.source_ids.length);for(const s of r.source_ids)assert.ok(data.sources.some(x=>x.id===s));}const fake=structuredClone(data);fake.records[0].source_ids=['INEXISTENTE'];assert.throws(()=>validateContent(fake));});
test('conteúdo de teste não simula uso real nem alcance já realizado',()=>{assert.equal(data.demo.realUsers,false);assert.equal(data.demo.persistent,false);assert.equal(data.demo.network,false);assert.ok(data.records.some(r=>r.nature==='teste_sintetico'));assert.ok(data.records.some(r=>r.nature==='visao'));});
test('artefatos finais conservam a malha, cores e regiões após o letreiro',()=>{
 const root=path.join(__dirname,'..'),m=JSON.parse(fs.readFileSync(path.join(root,'mapa_ascii.json'))),txt=fs.readFileSync(path.join(root,'digitap_ascii.txt'),'utf8');
 assert.equal(txt,m.lines.join('\n')+'\n');assert.equal(m.lines.length,m.height);assert.ok(m.lines.every(l=>l.length===m.width&&!/[^\x20-\x7e]/.test(l)));assert.equal(m.colors.length,m.width*m.height);assert.equal(m.regionCells.length,m.width*m.height);assert.ok(m.regionCells.slice(0,m.width*8).every(v=>v===null));
 const svg=fs.readFileSync(path.join(root,'digitap_ascii.svg'),'utf8');assert.ok(!/<(?:path|image|rect|canvas|foreignObject)\b/i.test(svg));
});
