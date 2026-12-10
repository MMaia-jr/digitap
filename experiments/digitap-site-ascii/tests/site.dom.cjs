const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {JSDOM,VirtualConsole}=require(process.env.JSDOM_MODULE||'jsdom');
test('proposta navegável conserva fontes e demonstração local',async()=>{
 const errors=[],console=new VirtualConsole();console.on('jsdomError',e=>errors.push(e.message));let calls=0;
 const dom=new JSDOM(fs.readFileSync(path.join(__dirname,'../index.html'),'utf8'),{runScripts:'dangerously',url:'file:///proposal/index.html',virtualConsole:console,beforeParse(w){w.HTMLElement.prototype.scrollIntoView=function(){};w.fetch=()=>{calls++;throw Error('NETWORK_FORBIDDEN')};}});
 try{const w=dom.window,d=w.document;assert.equal(errors.length,0);assert.equal(d.querySelectorAll('[data-landmark]').length,5);
 d.querySelector('[data-landmark="ponte"]').click();assert.match(d.getElementById('landmark-story').textContent,/Censo 2022/);assert.equal(d.querySelector('[data-landmark="ponte"]').getAttribute('aria-pressed'),'true');
 d.getElementById('compose-demo').click();assert.match(d.getElementById('demo-result').textContent,/pelo menos dois/);
 d.querySelector('[data-point="pessoas"]').click();d.getElementById('compose-demo').click();assert.match(d.getElementById('demo-result').textContent,/SUGESTÃO DEMONSTRATIVA/);
 d.getElementById('toggle-sources').click();assert.equal(d.getElementById('source-panel').hidden,false);
 for(const link of d.querySelectorAll('a[href^="#"]'))assert.ok(d.getElementById(link.getAttribute('href').slice(1)));
 assert.equal(calls,0);assert.equal(d.querySelectorAll('img,canvas,svg').length,0);assert.equal(errors.length,0);
 }finally{dom.window.close();}
});
