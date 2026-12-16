import {test as base,expect} from '@playwright/test';
import {writeFile} from 'node:fs/promises';
const nativeEndpoint=process.env.DIGITAP_NATIVE_CDP;
if(nativeEndpoint && nativeEndpoint!=='http://127.0.0.1:9331')throw Error('UNAUTHORIZED_BROWSER_ENDPOINT');
// Attach only to an explicitly admitted disposable native browser, never an existing personal profile.
const test=nativeEndpoint?base.extend({browser:async({playwright},provideBrowser)=>{
 const browser=await playwright.chromium.connectOverCDP(nativeEndpoint,{noDefaults:true});
 try{await provideBrowser(browser);}finally{await browser.close();}
}}):base;
import {homedir} from 'node:os';

// Read-only public UI QA. No server launch, fixture accounts or database operations.
test.use({channel:process.env.DIGITAP_ASCII_BROWSER_CHANNEL==='chrome'?'chrome':undefined,launchOptions:{...(process.env.DIGITAP_ASCII_BROWSER_CHANNEL==='cache1208'?{executablePath:homedir()+'/Library/Caches/ms-playwright/chromium_headless_shell-1208/chrome-headless-shell-mac-x64/chrome-headless-shell'}:{}),chromiumSandbox:true,env:{PATH:process.env.PATH??'/usr/bin:/bin',TMPDIR:process.env.TMPDIR??'/tmp'}}});
for(const viewport of [{width:320,height:800},{width:390,height:844},{width:1280,height:900}]){
 test(`ASCII integrado: marcos, teclado e texto ${viewport.width}`,async({page})=>{
  await page.setViewportSize(viewport);await page.emulateMedia({reducedMotion:'reduce'});
  const mutations=[],external=[];
  await page.route('**/*',route=>{
   const url=new URL(route.request().url());
   if(url.origin!=='http://127.0.0.1:3215'){external.push(url.origin);return route.abort();}
   return route.continue();
  });
  page.on('request',request=>{if(!['GET','HEAD'].includes(request.method()))mutations.push(request.method());});
  await page.goto('/');
  await page.waitForLoadState('networkidle');
  const interactionRequests=[];
  page.on('request',request=>{if(['fetch','xhr','eventsource'].includes(request.resourceType()))interactionRequests.push(request.resourceType());});
  page.on('websocket',()=>interactionRequests.push('websocket'));
  const piece=page.getByRole('region',{name:'Território, memória e possibilidades',exact:true});
  await expect(piece).toBeVisible();
  await expect(page.locator('[data-vis-hero] [data-territory-art]')).toHaveCount(1);
  await expect(page.locator('[data-territory-art]')).toHaveCount(1);
  expect(await page.evaluate(()=>document.body.matches('body:has(.home-feed[data-home-terminal])'))).toBe(true);
  const onboarding=page.locator('details[data-home-onboarding]');
  await expect(onboarding).not.toHaveAttribute('open');
  await onboarding.locator('summary').focus();await page.keyboard.press('Enter');
  await expect(onboarding).toHaveAttribute('open','');
  await expect(onboarding.locator('li')).toHaveCount(3);
  await onboarding.locator('summary').focus();await page.keyboard.press('Enter');
  await expect(onboarding).not.toHaveAttribute('open');
  await expect(page.locator('[data-vis-hero]').getByRole('link',{name:'Explorar',exact:true})).toHaveAttribute('href','#explorar');
  await expect(page.getByRole('heading',{level:1})).toHaveCount(1);
  const art=piece.locator('[data-territory-art]');
  expect((await art.textContent()).split('\n')).toHaveLength(82);
  const bridge=piece.getByRole('button',{name:'Ponte',exact:true});await bridge.focus();await page.keyboard.press('Enter');
  await expect(bridge).toBeFocused();await expect(bridge).toHaveAttribute('aria-pressed','true');
  await expect(piece.getByRole('region',{name:'Contexto do marco selecionado'})).toContainText('Censo 2022');
  await piece.getByRole('button',{name:'Praça',exact:true}).click();
  await expect(piece.getByRole('region',{name:'Contexto do marco selecionado'})).toContainText('Visão artística');
  await piece.getByRole('button',{name:'Ampliar paisagem',exact:true}).click();
  await expect(piece.locator('[data-ascii-viewport]')).toHaveAttribute('data-expanded','true');
  const scroller=piece.getByRole('region',{name:'Paisagem ampliada, com rolagem horizontal'});
  await scroller.focus();await expect(scroller).toBeFocused();
  if(viewport.width<=390){
   await expect.poll(()=>scroller.evaluate(el=>el.scrollWidth>el.clientWidth)).toBe(true);
   await page.keyboard.press('ArrowRight');
   await expect.poll(()=>scroller.evaluate(el=>el.scrollLeft)).toBeGreaterThan(0);
   await scroller.evaluate(el=>{el.scrollLeft=el.scrollWidth;});
   await expect.poll(()=>scroller.evaluate(el=>el.scrollLeft+el.clientWidth>=el.scrollWidth-1)).toBe(true);
  }
  await piece.getByRole('button',{name:'Ampliar paisagem',exact:true}).click();
  await piece.getByText('Origem, revisão e limites da obra',{exact:true}).click();await expect(piece.getByText(/autorização declarada pelo fundador/)).toBeVisible();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  expect(mutations).toEqual([]);
  expect(interactionRequests).toEqual([]);expect(external).toEqual([]);
  await page.locator('[data-vis-hero]').screenshot({path:`operations/productive-memory/mvp-01/territorial-composition-01/native-qa-01/controls-${viewport.width}.png`});
  const paths=page.getByRole('group',{name:'Ações principais'});
  await expect(paths.getByRole('link')).toHaveCount(3);
  for(const name of ['Explorar','Continuar meu trabalho','Contribuir'])await expect(paths.getByRole('link',{name,exact:true})).toBeVisible();
  const contribute=paths.getByRole('link',{name:'Contribuir',exact:true});
  await contribute.focus();await page.keyboard.press('Enter');await expect(page).toHaveURL(/#contribuir$/);
  const choices=page.getByRole('region',{name:'Como você quer contribuir?',exact:true});
  const summary=choices.locator('summary');await summary.focus();await page.keyboard.press('Enter');
  await expect(choices.locator('details')).toHaveAttribute('open','');
  await expect(choices.getByRole('link',{name:'Conhecer necessidades públicas'})).toHaveAttribute('href','/encontros');
  await expect(choices.getByRole('link',{name:'Entrar para contribuir'})).toHaveAttribute('href','/login');
  await expect(choices).toContainText('login comum retorna à página inicial');
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  await choices.screenshot({path:`operations/productive-memory/mvp-01/territorial-composition-01/native-qa-01/contribute-${viewport.width}.png`});
  await summary.focus();await page.keyboard.press('Enter');await expect(choices.locator('details')).not.toHaveAttribute('open');
  await paths.getByRole('link',{name:'Explorar',exact:true}).click();await expect(page).toHaveURL(/#explorar$/);
  await expect(page.getByRole('heading',{name:'Conheça as possibilidades'})).toBeVisible();
  // Visitor-only public check. A real authorized session is a separate physical gate.
  await paths.getByRole('link',{name:'Continuar meu trabalho',exact:true}).click();await expect(page).toHaveURL(/\/login$/);
  await expect(page.getByRole('heading',{name:'Entre na sua conta',exact:true})).toBeVisible();
  expect(mutations).toEqual([]);

  expect(await page.evaluate(()=>document.body.getAttribute('data-digitap-interface'))).toBe('terminal');
 });
}

// Public visual comparison only. Requires separately authorized frontend/native browser operation.
for(const width of [320,390,768,1280,1440]){
 test(`Branding territorial: comparação ${width}`,async({page})=>{
  const phase=process.env.DIGITAP_VISUAL_PHASE;
  test.skip(!['before','after'].includes(phase??''),'Visual comparison needs an explicitly authorized phase; regular public QA remains separate.');
  if(!['before','after'].includes(phase??''))throw Error('EXPLICIT_COMPARISON_PHASE_REQUIRED');
  const operation=process.env.DIGITAP_VISUAL_OPERATION;
  if(operation&&!['approved-brand-01'].includes(operation))throw Error('UNAUTHORIZED_VISUAL_OPERATION');
  const out=operation?`operations/productive-memory/mvp-01/${operation}/visual-qa`:'operations/productive-memory/mvp-01/territorial-composition-01';
  const capturePrefix=process.env.DIGITAP_CAPTURE_PREFIX??phase;
  if(!['before','after','height-red','after-rich','after-continuous'].includes(capturePrefix))throw Error('INVALID_CAPTURE_PREFIX');
  const mutations=[],external=[];
  await page.route('**/*',route=>{
   const request=route.request();const url=new URL(request.url());
   if(!['GET','HEAD'].includes(request.method())){mutations.push(request.method());return route.abort();}
   if(url.origin!=='http://127.0.0.1:3215'){external.push(url.origin);return route.abort();}
   return route.continue();
  });
  await page.setViewportSize({width,height:1000});await page.emulateMedia({reducedMotion:'reduce'});
  await page.goto('/');await expect(page.getByRole('heading',{level:1})).toBeVisible();
  await page.evaluate(()=>document.fonts.ready);await page.waitForTimeout(300);
  if(operation==='approved-brand-01'){
   const logo=page.locator('.app-header').getByRole('img',{name:'DigItap — do território para o mundo'});
   await expect(logo).toBeVisible();await expect(logo).toHaveAttribute('src','/branding/digitap-horizontal-approved.png');
   expect(await logo.evaluate(el=>el.complete&&el.naturalWidth===481&&el.naturalHeight===184)).toBe(true);
   await expect(page.locator('[data-vis-hero] .digitap-logo')).toHaveCount(0);
   const scene=page.getByRole('img',{name:/Ilustração territorial aprovada/});await expect(scene).toBeVisible();
   expect(await scene.evaluate(el=>el.complete&&el.naturalWidth===662&&el.naturalHeight===314)).toBe(true);
  }
  const paths=page.getByRole('group',{name:'Ações principais'});await expect(paths.getByRole('link')).toHaveCount(3);
  for(const name of ['Explorar','Continuar meu trabalho','Contribuir'])await expect(paths.getByRole('link',{name,exact:true})).toBeVisible();
  const metrics=await page.evaluate(()=>{
   const hero=document.querySelector('[data-vis-hero]'),paths=document.querySelector('[aria-label="Ações principais"]'),header=document.querySelector('.app-header'),art=document.querySelector('[data-territory-art]');
   const rect=el=>{const r=el.getBoundingClientRect();return {x:r.x,y:r.y,width:r.width,height:r.height};};
   const library=getComputedStyle(document.querySelector('#conhecimentos a[href="/biblioteca-acoes"]'));
   return {libraryForeground:library.color,libraryBackground:library.backgroundColor,viewport:innerWidth,viewportHeight:innerHeight,pageWidth:document.documentElement.scrollWidth,hero:rect(hero),paths:rect(paths),header:rect(header),art:rect(art),areas:getComputedStyle(hero).gridTemplateAreas,approvedArt:document.querySelector('[data-approved-territory] img')?rect(document.querySelector('[data-approved-territory] img')):null,controls:Array.from(paths.querySelectorAll('a')).map(rect)};
  });
  await page.screenshot({path:`${out}/${capturePrefix}-home-${width}.png`,fullPage:true});
  await page.locator('.app-header').screenshot({path:`${out}/${capturePrefix}-header-${width}.png`});
  await writeFile(`${out}/${capturePrefix}-metrics-${width}.json`,JSON.stringify(metrics,null,2)+'\n');
  expect(metrics.viewport).toBe(width);expect(metrics.pageWidth).toBeLessThanOrEqual(width);
  if(phase==='after'){
   const lum=value=>{const values=value.match(/[\d.]+/g).slice(0,3).map(Number).map(n=>n/255).map(n=>n<=.04045?n/12.92:((n+.055)/1.055)**2.4);return values[0]*.2126+values[1]*.7152+values[2]*.0722;};
   const a=lum(metrics.libraryForeground),b=lum(metrics.libraryBackground);expect((Math.max(a,b)+.05)/(Math.min(a,b)+.05),'Editorial CTA contrast').toBeGreaterThanOrEqual(4.5);
  }
  if(phase==='after'&&width>=1280)expect(metrics.paths.y+metrics.paths.height,'Three choices must be visible in the desktop viewport').toBeLessThanOrEqual(metrics.viewportHeight);
  const explore=paths.getByRole('link',{name:'Explorar',exact:true});await explore.focus();await page.keyboard.press('Enter');await expect(page).toHaveURL(/#explorar$/);
  const contribute=paths.getByRole('link',{name:'Contribuir',exact:true});await contribute.focus();await page.keyboard.press('Enter');await expect(page).toHaveURL(/#contribuir$/);
  const choice=page.getByRole('region',{name:'Como você quer contribuir?',exact:true});await choice.locator('summary').focus();await page.keyboard.press('Enter');await expect(choice.locator('details')).toHaveAttribute('open','');
  const territory=page.getByRole('region',{name:'Território, memória e possibilidades',exact:true});
  if(capturePrefix==='after-continuous'){
   await expect(territory.locator('[data-approved-territory]')).toHaveAttribute('data-view','macro');
   expect(await territory.locator('[data-approved-territory] img').evaluate(el=>getComputedStyle(el).transform)).toBe('none');
   for(const [label,view] of [['Cristo — história e patrimônio','cristo'],['Rio Muriaé — águas e ambiente','rio']]){
    const topic=territory.getByRole('button',{name:label,exact:true});await topic.focus();await page.keyboard.press('Enter');
    await expect(topic).toHaveAttribute('aria-pressed','true');
    await expect(territory.locator('[data-approved-territory]')).toHaveAttribute('data-view',view);
    await expect(territory.getByRole('region',{name:'Aprofundamento conceitual'})).toContainText('ainda não reunidos');
    expect(await territory.locator('[data-approved-territory] img').evaluate(el=>getComputedStyle(el).transform)).not.toBe('none');
    if([390,1440].includes(width))await territory.screenshot({path:`${out}/concept-${view}-${width}.png`});
   }
   const macro=territory.getByRole('button',{name:'Paisagem inteira',exact:true});await macro.focus();await page.keyboard.press('Enter');
   await expect(macro).toHaveAttribute('aria-pressed','true');
   await expect(territory.getByRole('region',{name:'Aprofundamento conceitual'})).toHaveCount(0);
   expect(await territory.locator('[data-approved-territory] img').evaluate(el=>getComputedStyle(el).transform)).toBe('none');
  }
  for(const name of ['Cristo','Ponte','Igreja','Praça','Rio']){
   const button=territory.getByRole('button',{name,exact:true});await button.focus();await page.keyboard.press('Enter');await expect(button).toHaveAttribute('aria-pressed','true');await expect(territory.getByRole('region',{name:'Contexto do marco selecionado'})).toBeVisible();
  }
  const zoom=territory.getByRole('button',{name:'Ampliar paisagem',exact:true});await zoom.focus();await page.keyboard.press('Enter');await expect(zoom).toHaveAttribute('aria-pressed','true');
  await expect(territory.getByRole('region',{name:'Paisagem ampliada, com rolagem horizontal'})).toBeVisible();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  await page.keyboard.press('Enter');await expect(zoom).toHaveAttribute('aria-pressed','false');

  expect(mutations).toEqual([]);expect(external).toEqual([]);
 });
}
