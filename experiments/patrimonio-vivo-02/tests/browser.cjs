// Usa Playwright já disponível no workspace. Não instala nada e não inicia servidor.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
(async()=>{const os=require('node:os');const privateDirectory=fs.mkdtempSync(path.join(os.tmpdir(),'pv02-browser-'));let b;try{
 b=await chromium.launch(require('../browser-launch.cjs').browserLaunchOptions(process.env,privateDirectory));
 const p=await b.newPage({viewport:{width:1440,height:1000}}),errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.goto('file://'+path.resolve(__dirname,'../igreja_ascii_semantica.html'));
 assert.equal(await p.locator('article[data-kind="facts"]').count(),162);
 await p.locator('#kind').selectOption('conflicts');assert.equal(await p.locator('article:visible').count(),4);
 await p.locator('#reset').click();await p.locator('#search').fill('F0001');assert.equal(await p.locator('article:visible').count(),1);
 await p.locator('#reset').click();await p.locator('#toggleArt').click();assert.equal(await p.locator('#pureArt').isVisible(),true);
 await p.locator('#toggleArt').click();await p.locator('#semanticArt .token[href="#F0001"]').focus();await p.keyboard.press('Enter');assert.equal(await p.evaluate(()=>location.hash),'#F0001');
 await p.locator('#fit').click();assert.equal(errors.length,0);
 await p.locator('#obra').screenshot({path:path.resolve(__dirname,'../evidence/browser-art.png')});
 console.log(JSON.stringify({status:'passed',facts:162,conflicts:4,search:true,keyboard:true,errors}));
}catch(e){console.error(JSON.stringify({status:b?'FAIL':'BLOCKED',phase:'browser',errorName:e.name,code:e.code||null,rawLog:'mantido fora da evidência pública'}));process.exitCode=1;}finally{await b?.close();fs.rmSync(privateDirectory,{recursive:true,force:true});}})();
