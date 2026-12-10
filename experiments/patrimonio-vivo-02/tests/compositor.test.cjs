const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const root=path.join(__dirname,'..');
const acervo=JSON.parse(fs.readFileSync(path.join(root,'inputs/acervo_sao_jose_avahy.json')));
const C=require('../compositor.js');
const fixture=()=>{
 const width=200,height=83;
 return {pure:Array.from({length:height},(_,y)=>y>10&&y<70?' '.repeat(20)+'#'.repeat(160)+' '.repeat(20):' '.repeat(width)).join('\n')+'\n',
 width,photoWidth:400,photoHeight:300,features:{edge:Array(width*height).fill(0),ink:Array(width*height).fill(0.5)},
 atlas:Object.fromEntries(Array.from({length:95},(_,i)=>[String.fromCharCode(i+32),0.5])),
 regions:[{id:'fachada',x:20,y:11,width:160,height:59}],candidates:['F0001','F0003'],acervo};
};
test('entrada estrita: ASCII, linhas, larguras, proporção',()=>{
 const f=fixture();assert.equal(C.validateMatrix(f.pure,f).height,83);
 for(const pure of [f.pure.replace('#','⣿'),f.pure.replace('#','\t'),f.pure+'a',f.pure.replace('#','')])assert.throws(()=>C.validateMatrix(pure,f));
 assert.throws(()=>C.validateMatrix(f.pure,{...f,photoHeight:800}));
 assert.throws(()=>C.validateMatrix(f.pure,{...f,width:128}));
});
test('todos os vínculos apontam a registros e fontes existentes',()=>{
 const f=fixture(),r=C.compose(f);assert.ok(r.runs.length);
 for(const run of r.runs){const record=acervo.facts.find(x=>x.id===run.record_id);assert.ok(record);assert.deepEqual(run.source_ids,record.source_ids);assert.equal(run.text,C.ascii(record.visual_token));assert.equal(r.lines[run.y].slice(run.x,run.x+run.text.length),run.text);}
 assert.throws(()=>C.compose({...f,candidates:['F9999']}));
 const corrupt=structuredClone(acervo);corrupt.facts[0].source_ids=['S99'];assert.throws(()=>C.compose({...f,acervo:corrupt}));
});
test('bordas, ocupação e orçamento preservados',()=>{
 const f=fixture();f.features.edge.fill(1);assert.equal(C.compose(f).runs.length,0);
 f.features.edge.fill(0);const r=C.compose(f),base=f.pure.trimEnd().split('\n');
 let changed=0;for(let y=0;y<r.height;y++)for(let x=0;x<r.width;x++){const before=f.pure.split('\n')[y][x],after=r.lines[y][x];assert.equal(before===' ',after===' ');if(before!==after)changed++;}
 assert.ok(changed<=r.width*r.height*0.01);
 f.atlas.A=0.99;f.atlas.V=0.99;f.atlas.H=0.99;f.atlas.Y=0.99;assert.ok(!C.compose(f).runs.some(x=>x.record_id==='F0001'));
});
test('referências bíblicas só do acervo, sem paráfrase apresentada como citação',()=>{
 const f=fixture();f.candidates=['B002'];f.regions[0].id='cruz';const rows=f.pure.split('\n');rows[20]=rows[20].slice(0,30)+'## ####'+rows[20].slice(37);f.pure=rows.join('\n');const r=C.compose(f);assert.equal(r.runs[0].text,'Mt 1,19');assert.deepEqual(r.runs[0].source_ids,['S20']);
});
test('divergências excluídas da fachada e preservadas no explorador',()=>{
 const f=fixture();f.candidates=['F0018','E014','E015'];assert.equal(C.compose(f).runs.length,0);
 assert.equal(C.explorerData(acervo).conflicts.length,4);assert.deepEqual(C.explorerData(acervo).conflicts,acervo.conflicts);
});
test('reprodução determinística, sem mutação do acervo',()=>{
 const f=fixture(),before=JSON.stringify(f);assert.deepEqual(C.compose(f),C.compose(f));assert.equal(JSON.stringify(f),before);
});
test('SVG contém exclusivamente texto no desenho e conserva malha',()=>{
 const r=C.compose(fixture()),svg=C.toSVG(r);assert.ok(!/<(?:path|image|rect|circle|polygon|foreignObject)\b/i.test(svg));assert.equal((svg.match(/<text /g)||[]).length,r.height);assert.match(svg,/xml:space="preserve"/);
});
test('conserva integralmente o acervo explorável',()=>{
 const d=C.explorerData(acervo);for(const k of ['facts','sources','events','scriptural_references','conflicts','regions'])assert.deepEqual(d[k],acervo[k]);assert.ok(!('art' in d));
});
test('dados inválidos de foto e bordas falham de forma fechada',()=>{
 const f=fixture();for(const features of [{edge:[],ink:[]},{edge:Array(16600).fill(NaN),ink:Array(16600).fill(0)}])assert.throws(()=>C.compose({...f,features}));
 assert.throws(()=>C.compose({...f,regions:[{id:'inventada',x:0,y:0,width:200,height:83}]}));
});
