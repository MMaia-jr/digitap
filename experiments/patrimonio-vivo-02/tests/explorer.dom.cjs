// Teste funcional do HTML real em DOM simulado; não comprova layout nem leitor de tela.
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {JSDOM,VirtualConsole}=require(process.env.JSDOM_MODULE||'jsdom');
test('explorador real: filtros, vínculos, controles e conteúdo integral',async t=>{
 const errors=[],console=new VirtualConsole();console.on('jsdomError',e=>errors.push(e.message));
 const dom=new JSDOM(fs.readFileSync(path.join(__dirname,'../igreja_ascii_semantica.html'),'utf8'),{runScripts:'dangerously',url:'file:///experimento/igreja_ascii_semantica.html',virtualConsole:console,beforeParse(window){window.HTMLElement.prototype.scrollIntoView=function(){};}});
 const w=dom.window,d=w.document,$=id=>d.getElementById(id),visible=()=>[...d.querySelectorAll('#records article')].filter(x=>!x.hidden);
 const change=(id,value,event='input')=>{$(id).value=value;$(id).dispatchEvent(new w.Event(event,{bubbles:true}));};
 try {
 await t.test('todos os registros e 162 afirmações disponíveis',()=>{assert.equal(d.querySelectorAll('article[data-kind="facts"]').length,162);assert.equal(visible().length,240);assert.equal(errors.length,0);});
 await t.test('quatro divergências e fontes preservadas',()=>{change('kind','conflicts');assert.equal(visible().length,4);for(const el of visible())assert.ok(el.querySelector('a[href^="https://"]'));$('reset').click();});
 await t.test('busca por identificador e região',()=>{change('search','F0001');assert.equal(visible().length,1);assert.equal(visible()[0].id,'F0001');$('reset').click();change('region','fachada');assert.ok(visible().length>1);assert.ok(visible().every(x=>x.dataset.region==='fachada'));$('reset').click();});
 await t.test('zoom, modo puro, cor e destaque',()=>{change('zoom','12');assert.equal($('semanticArt').style.fontSize,'12px');$('toggleArt').click();assert.equal($('pureArt').hidden,false);assert.equal($('semanticArt').hidden,true);$('toggleArt').click();assert.equal($('semanticArt').hidden,false);$('mono').click();assert.ok($('semanticArt').classList.contains('monochrome'));change('focusRegion','fachada','change');assert.ok(d.querySelectorAll('.token.selected').length>0);});
 await t.test('ativação do trecho abre e foca o registro integral',async()=>{const link=d.querySelector('#semanticArt .token[href="#F0001"]');link.click();await new Promise(resolve=>w.setTimeout(resolve,25));assert.equal(w.location.hash,'#F0001');assert.equal(d.activeElement.id,'F0001');assert.match($('F0001').textContent,/A denominação institucional da paróquia é São José do Avahy/);});
 await t.test('relações de fonte retornam registros do acervo',()=>{const source=$('S01');assert.ok(source.querySelector('button'));source.querySelector('button').click();assert.equal($('search').value,'S01');assert.ok(visible().some(x=>x.id==='F0001'));assert.equal(errors.length,0);});
 }finally{dom.window.close();}
});
