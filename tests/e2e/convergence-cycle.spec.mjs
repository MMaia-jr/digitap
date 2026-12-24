// Native browser scenario, gated by the verified disposable runtime.
// A deterministic proposed contribution is not real AI execution or human acceptance.
import {test as base,expect} from '@playwright/test';
import {nativeBrowserTest} from '../fixtures/native-browser.mjs';
import {cooperativeJourney} from '../fixtures/cooperative-journey.mjs';
const test=nativeBrowserTest(base,process.env.DIGITAP_NATIVE_CDP,{required:process.env.DIGITAP_MVP01==='1'});
import {readFileSync} from 'node:fs';
import {randomUUID} from 'node:crypto';
import {captureSyntheticActor} from '../../operations/productive-memory/mvp-01/physical/remaining/actors.mjs';
import {createClient} from '@supabase/supabase-js';
import {loadConvergenceRuntime,convergencePreparationGate,loadMvpRuntime,mvpProfile} from '../../operations/productive-memory/local-unblock/network-binding/check.mjs';
const profile=JSON.parse(readFileSync(process.env.DIGITAP_MVP01==='1'?'operations/productive-memory/mvp-01/physical/profile.json':'operations/productive-memory/convergencia-01/profile-proposal.json','utf8'));
const origin=profile.frontendOrigin;
const minimalEnv=Object.fromEntries(['HOME','PATH','TMPDIR'].filter(k=>process.env[k]).map(k=>[k,process.env[k]]));
test.use({launchOptions:{chromiumSandbox: true,env:minimalEnv}});
let admin,nativeAuth,mvpActorRoot,verifiedRuntime;
test.beforeAll(async()=>{
 if(process.env?.DIGITAP_MVP01==='1'?JSON.stringify(profile)!==JSON.stringify(mvpProfile)||profile.candidateRoot!==process.cwd():!convergencePreparationGate(profile,process.cwd()).pass)throw Error('CONVERGENCE_PROPOSAL_INVALID');
 const checked=await (process.env?.DIGITAP_MVP01==='1'?loadMvpRuntime():loadConvergenceRuntime());
 verifiedRuntime=checked;
 if(process.env.DIGITAP_MVP01==='1')mvpActorRoot=checked.manifest.privateRoot;
 if(profile.frontendOrigin!==checked.local.APP_ORIGIN||profile.apiOrigin!==checked.local.NEXT_PUBLIC_SUPABASE_URL)throw Error('CONVERGENCE_PROPOSAL_INVALID');
 const local={API_URL:checked.local.NEXT_PUBLIC_SUPABASE_URL,SECRET_KEY:checked.local.SUPABASE_SECRET_KEY};
 // Missing/unverified manifest rejects PHYSICAL_RESOURCE_MANIFEST_REQUIRED before any fixture.
 admin=createClient(local.API_URL,local.SECRET_KEY,{auth:{persistSession:false,autoRefreshToken:false},
  global:{fetch:(input,init)=>{const url=new URL(input instanceof Request?input.url:input);if(url.origin!==profile.apiOrigin||url.username||url.password)throw Error('FIXTURE_DESTINATION_DENIED');return fetch(input,{...init,redirect:'error'});}}});
 nativeAuth=createClient(local.API_URL,checked.local.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false},
  global:{fetch:(input,init)=>{const url=new URL(input instanceof Request?input.url:input);if(url.origin!==profile.apiOrigin||url.username||url.password)throw Error('FIXTURE_DESTINATION_DENIED');return fetch(input,{...init,redirect:'error'});}}});
});
async function identity(){
 const id=randomUUID(),email=`convergencia01-${id}@example.invalid`,password=randomUUID()+'aA1!';
 const created=await admin.auth.admin.createUser({email,password,email_confirm:true});
 if(created.error||!created.data.user)throw Error('SYNTHETIC_IDENTITY_UNAVAILABLE');
 const result=await admin.rpc('criar_pf_com_sujeito',{p_auth_user_id:created.data.user.id,p_nome_publico:'Convergência sintética '+id});
 if(result.error||typeof result.data!=='string')throw Error('SYNTHETIC_PRESENCE_UNAVAILABLE');
 const actor={email,password,subjectId:result.data};
 if(mvpActorRoot)captureSyntheticActor(mvpActorRoot,actor);
 return actor;
}
async function session(browser,actor,viewport){
 const context=await browser.newContext({baseURL:origin,viewport,reducedMotion:'reduce',serviceWorkers:'block'});
 await context.route('**/*',route=>{
  const url=new URL(route.request().url());
  return !url.username&&!url.password&&[origin,profile.apiOrigin].includes(url.origin)?route.continue():route.abort();
 });
 await context.routeWebSocket('**/*',route=>new URL(route.url()).origin===origin.replace('http:','ws:')?route.connectToServer():route.close());
 const page=await context.newPage();
 try{
  await page.goto('/login');await page.getByLabel('E-mail',{exact:true}).fill(actor.email);
  await page.getByLabel('Senha',{exact:true}).fill(actor.password);
  await page.getByRole('button',{name:'Entrar',exact:true}).click();await expect(page).toHaveURL(origin+'/');
  // Login is proved by authenticated native operations below, not this redirect.
  return {context,page};
 }catch(error){await context.close();throw error;}
}
async function records(page,subjectId){
 const response=await page.request.get('/api/memorias?presenca='+subjectId,{maxRedirects:0});
 expect(response.status()).toBe(200);const body=await response.json();expect(Array.isArray(body.records)).toBe(true);return body.records;
}
async function importReviewed(page,batch){
 await page.getByLabel('Resposta da sua IA').fill(JSON.stringify(batch));
 await expect(page.getByRole('region',{name:'Prévia da contribuição'})).toBeVisible();
 const response=page.waitForResponse(r=>new URL(r.url()).pathname==='/api/memorias/importar'&&r.request().method()==='POST');
 await page.getByRole('button',{name:'Importar lote privado',exact:true}).click();
 const result=await response;expect(result.status()).toBe(200);const body=await result.json();
 expect(body.results).toHaveLength(1);expect(body.results[0].record.public).toBe(false);return body.results[0].record;
}
async function nativeJson(page,path,key){
 const response=await page.request.get(path,{maxRedirects:0});expect(response.status()).toBe(200);
 const body=await response.json();return key?body[key]:body;
}
async function privateRealization(page,id){return nativeJson(page,`/api/atividades/${id}/registro`,'registro');}
function memorySnapshot({publisherType:_publisherType,recordedBy:_recordedBy,repeated:_repeated,...record}){return record;}
async function expectOrigin(page,idea,decisionText){
 const originPanel=page.getByRole('region',{name:'Ideia na origem da atividade'});
 await expect(originPanel).toContainText('versão '+idea.version+': '+idea.title);
 await expect(originPanel.locator('blockquote')).toHaveText(idea.revised_text??idea.original_text);
 await expect(originPanel.getByRole('link',{name:'Consultar ideia de origem'})).toHaveAttribute('href',`/meu-espaco/ideia?ideia=${idea.id}&versao=${idea.version}`);
 const decisions=page.getByRole('region',{name:'Decisões na origem da atividade'});
 await expect(decisions).toContainText('Registro privado da versão '+idea.version+' da ideia.');
 const decision=decisions.getByRole('listitem').filter({hasText:decisionText});
 await expect(decision.locator('strong')).toHaveText(decisionText);
 await expect(decision).toContainText('Definido');
}
for(const [device,viewport] of [['desktop',{width:1280,height:900}],['mobile',{width:390,height:844}]])test('ciclo persistente sintético '+device,async({browser})=>{
 test.setTimeout(300000);
 const open=[];
 try{
  const actor=await identity(),other=await identity(),cycleId=randomUUID();
  const first=await session(browser,actor,viewport);open.push(first.context);const page=first.page;
  await page.goto('/meu-espaco/presencas/'+actor.subjectId);
  const content={title:'Fonte sintética para '+cycleId,text:'Distinguir a contribuição proposta da decisão do titular e conferir fontes antes de registrar a próxima ação.',kind:'conhecimento',qualification:'Fonte de ensaio; não é memória histórica real',start:null,end:null,precision:'Data não determinada',sources:[{title:'Documento sintético '+cycleId,author:'Titular sintético',nature:'Referência declarada de ensaio',date:null,url:null,license:null,pages:null}],limits:'Somente teste; nenhuma IA real ou aprendizagem é alegada.',public:false,projectIds:[]};
  const seed={agent:{id:'convergencia-synthetic',name:'Cliente determinístico de ensaio'},operationId:'ciclo-'+randomUUID(),purpose:'ativacao_documental_privada',records:[{sourceKey:'fonte',classification:'documentada',content}]};
  const source=await importReviewed(page,seed);
  const before=await records(page,actor.subjectId);expect(before).toHaveLength(1);
  await page.getByRole('checkbox',{name:source.title+' · versão '+source.version,exact:true}).check();
  const download=page.waitForEvent('download');await page.getByRole('button',{name:'Baixar contexto selecionado',exact:true}).click();
  const file=await download,stream=await file.createReadStream();const chunks=[];for await(const chunk of stream)chunks.push(chunk);
  const exported=JSON.parse(Buffer.concat(chunks).toString('utf8'));
  expect(exported).toMatchObject({format:'digitap-contexto-privado.v1',purpose:'preparacao_documental',public:false});
  expect(exported.records).toHaveLength(1);expect(exported.records[0]).toEqual(source);
  const reused=exported.records[0]; // Consume the verified native export.
  expect(await records(page,actor.subjectId)).toEqual(before);
  const contribution={...seed,operationId:'retorno-'+randomUUID(),records:[{sourceKey:'retorno',classification:'inferida',content:{...content,title:'Contribuição revisada para '+cycleId,text:'Aplicação determinística da fonte '+reused.id+' versão '+reused.version+': '+reused.text+' Próxima ação proposta: conferir fontes no planejamento privado. Revisão de ensaio: proposta não é decisão.',limits:reused.limits,sources:[...reused.sources,{...reused.sources[0],title:'Memória selecionada '+reused.id+' · versão '+reused.version}]}}]};
  const returned=await importReviewed(page,contribution);
  const repeated=await importReviewed(page,contribution);expect(repeated.id).toBe(returned.id);
  const expectedRecords=await records(page,actor.subjectId);expect(expectedRecords).toHaveLength(2);

  // This scripted choice tests human controls; it does not claim actual human acceptance or AI inference.
  const ideaTitle='Ideia humana sintética '+cycleId;
  const sourceIds='Memórias escolhidas: '+[source,returned].map(record=>record.id+' versão '+record.version).join('; ')+'. Escolha sintética: conferir fontes; contribuição inferida não é decisão.';
  await page.goto('/meu-espaco/ideia');
  await page.getByLabel('Título do rascunho',{exact:true}).fill(ideaTitle);
  await page.getByLabel('Sua proposta',{exact:true}).fill(sourceIds);
  const recall=page.getByRole('region',{name:'Conhecimento documental para a proposta'});
  await recall.getByRole('button',{name:'Consultar memórias documentais',exact:true}).click();
  await recall.getByLabel('Presença das memórias',{exact:true}).selectOption(actor.subjectId);
  for(const record of [source,returned]){
   await recall.getByRole('button',{name:'Ler '+record.title,exact:true}).click();
   const recoveredMemory=recall.getByRole('region',{name:'Memória documental recuperada'});
   await expect(recoveredMemory.locator('blockquote')).toHaveText(record.text);
   await expect(recoveredMemory).toContainText('Versão '+record.version);
   for(const declared of record.sources)await expect(recoveredMemory).toContainText(declared.title);
   await recoveredMemory.getByLabel('Trecho pertinente à necessidade',{exact:true}).fill(record.text);
   await recoveredMemory.getByRole('button',{name:'Acrescentar trecho e fontes à proposta',exact:true}).click();
   await expect(recoveredMemory).toHaveCount(0);
  }
  const ideaText=await page.getByLabel('Sua proposta',{exact:true}).inputValue();
  expect(ideaText).toContain(sourceIds);
  for(const record of [source,returned]){
   expect(ideaText).toContain(record.title);expect(ideaText).toContain(record.text);
   for(const declared of record.sources)expect(ideaText).toContain(declared.title);
  }
  const ideaSaved=page.waitForResponse(r=>new URL(r.url()).pathname==='/api/ideias'&&r.request().method()==='POST');
  await page.getByRole('button',{name:'Salvar rascunho',exact:true}).click();
  const draftResponse=await ideaSaved;expect(draftResponse.status()).toBe(200);const draft=(await draftResponse.json()).ideia;
  expect(draft).toMatchObject({title:ideaTitle,original_text:ideaText,version:1});
  await page.getByRole('button',{name:'Consultar decisões',exact:true}).click();
  const editor=page.getByRole('region',{name:'Decisões da ideia'});
  await expect(editor.getByText('Nenhuma decisão confirmada.')).toBeVisible();
  const decisionText='Conferir fontes das memórias '+source.id+' v'+source.version+' e '+returned.id+' v'+returned.version+'; escolha explícita do titular sintético.';
  await editor.getByLabel('Chave da decisão').fill('conferir-fontes');
  await editor.getByLabel('Estado da decisão').selectOption('DEFINIDO');
  await editor.getByLabel('Descrição da decisão').fill(decisionText);
  const confirmed=page.waitForResponse(r=>new URL(r.url()).pathname==='/api/ideias'&&r.request().method()==='POST');
  await editor.getByRole('button',{name:'Confirmar decisão',exact:true}).click();
  const decisionResponse=await confirmed;expect(decisionResponse.status()).toBe(200);const idea=(await decisionResponse.json()).ideia;
  expect(idea).toMatchObject({id:draft.id,title:ideaTitle,version:2,original_text:ideaText});
  const decisionHistory=await nativeJson(page,'/api/ideias?decisions=1&id='+idea.id);
  expect(decisionHistory.decisions).toEqual([expect.objectContaining({chave:'conferir-fontes',estado:'DEFINIDO',descricao:decisionText,versao_ideia:idea.version})]);
  expect(decisionHistory.history).toHaveLength(1);
  await page.getByRole('link',{name:'Usar esta ideia para criar uma atividade',exact:true}).click();
  const activityTitle='Continuidade sintética '+cycleId;
  await page.getByLabel('Título',{exact:true}).fill(activityTitle);
  await page.getByLabel('Descrição',{exact:true}).fill('Ensaio sintético privado de revisão de fontes, sem alegação de trabalho humano real.');
  await page.getByLabel('A atividade está acontecendo agora',{exact:true}).check();
  await page.getByLabel('Orientação de acesso',{exact:true}).fill('Ambiente sintético isolado.');
  const converted=page.waitForResponse(r=>new URL(r.url()).pathname===`/api/ideias/${idea.id}/atividade`&&r.request().method()==='POST');
  await page.getByRole('button',{name:'Criar rascunho privado a partir desta ideia',exact:true}).click();
  const activityResponse=await converted;expect(activityResponse.status()).toBe(200);const activity=(await activityResponse.json()).atividade;
  expect(activity).toMatchObject({titulo:activityTitle,estado_editorial:'rascunho',versao_submetida:1,numero_versao_publicada:null});
  expect(activity.id).toMatch(/^[a-f0-9-]{36}$/);
  await page.goto('/dashboard/atividade/'+activity.id);
  await expectOrigin(page,idea,decisionText);
  const action='Revisar fontes. Memória '+source.id+' versão '+source.version+'; contribuição '+returned.id+' versão '+returned.version+'. Decisão '+idea.id+' versão '+idea.version+'.';
  await page.getByLabel('Descrição do recurso',{exact:true}).fill(action);
  const saved=page.waitForResponse(r=>new URL(r.url()).pathname===`/api/atividades/${activity.id}/planejamento`&&r.request().method()==='POST');
  await page.getByRole('button',{name:'Salvar planejamento',exact:true}).click();expect((await saved).status()).toBe(200);
  const plan=await nativeJson(page,`/api/atividades/${activity.id}/planejamento`);
  const realizationSource=JSON.stringify({tipo:'ensaio-sintetico',ideia:{id:idea.id,versao:idea.version},memorias:[source,returned].map(({id,version})=>({id,version})),decisao:'conferir-fontes'});
  const realizationText='Ensaio determinístico: fontes recuperadas e conferidas no percurso privado. Nenhuma realização humana real ou verificação factual é alegada.';
  const today=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Sao_Paulo',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
  const form=page.getByRole('form',{name:'Registro de realização'});
  await form.getByLabel('Data efetiva',{exact:true}).fill(today);
  await form.getByLabel('Descrição factual',{exact:true}).fill(realizationText);
  await form.getByLabel('Origem da informação',{exact:true}).fill(realizationSource);
  const declared=page.waitForResponse(r=>new URL(r.url()).pathname===`/api/atividades/${activity.id}/registro`&&r.request().method()==='POST');
  await form.getByRole('button',{name:'Salvar declaração privada',exact:true}).click();expect((await declared).status()).toBe(200);
  await expect(page.getByRole('region',{name:'Registro privado'})).toContainText(realizationText);
  const realization=await privateRealization(page,activity.id);
  expect(realization).toMatchObject({atividade_id:activity.id,data_realizacao:today,descricao_factual:realizationText,origem_informacao:realizationSource,estado_apuracao:'declarado',estado_editorial:'rascunho'});
  expect(realization.id).toMatch(/^[a-f0-9-]{36}$/);
  await page.reload();await expect(page.getByRole('region',{name:'Registro privado'})).toContainText(realizationSource);
  await expectOrigin(page,idea,decisionText);
  await page.getByRole('banner').getByRole('button',{name:'Sair',exact:true}).click();await expect(page).toHaveURL(origin+'/login');
  await first.context.close();

  const resumed=await session(browser,actor,viewport);open.push(resumed.context);
  const recoveredIdea=await nativeJson(resumed.page,'/api/ideias?conhecimento=1&id='+idea.id,'ideia');expect(recoveredIdea).toEqual(idea);
  const recoveredDecisions=await nativeJson(resumed.page,'/api/ideias?decisions=1&id='+idea.id);expect(recoveredDecisions).toEqual(decisionHistory);
  await resumed.page.goto('/meu-espaco/ideia?ideia='+idea.id+'&versao='+idea.version);
  await expect(resumed.page.getByLabel('Título do rascunho',{exact:true})).toHaveValue(ideaTitle);
  await expect(resumed.page.getByLabel('Sua proposta',{exact:true})).toHaveValue(ideaText);
  await resumed.page.goto('/dashboard/atividade/'+activity.id);
  await expect(resumed.page.getByRole('heading',{name:activityTitle,exact:true})).toBeVisible();
  await expectOrigin(resumed.page,idea,decisionText);
  await expect(resumed.page.getByLabel('Descrição do recurso',{exact:true})).toHaveValue(action);
  expect(await nativeJson(resumed.page,`/api/atividades/${activity.id}/planejamento`)).toEqual(plan);
  await test.info().attach('productive-cycle-'+device+'.png',{body:await resumed.page.screenshot({fullPage:true}),contentType:'image/png'});
  expect(await privateRealization(resumed.page,activity.id)).toEqual(realization);
  await expect(resumed.page.getByRole('region',{name:'Registro privado'})).toContainText(realizationText);
  await expect(resumed.page.getByRole('region',{name:'Registro privado'})).toContainText(realizationSource);
  expect(await records(resumed.page,actor.subjectId)).toEqual(expectedRecords);
  for(const record of [source,returned]){
   const history=await resumed.page.request.get('/api/memorias?historico=1&id='+record.id,{maxRedirects:0});expect(history.status()).toBe(200);
   expect((await history.json()).records).toEqual(expect.arrayContaining([expect.objectContaining({id:record.id,title:record.title,version:record.version,sources:record.sources,text:record.text,public:false})]));
  }
  expect(await nativeJson(resumed.page,`/api/atividades/${activity.id}`,'atividade')).toMatchObject({id:activity.id,titulo:activityTitle,estado_editorial:'rascunho',numero_versao_publicada:null});
  const publicRecord=await resumed.page.request.get(`/api/public/atividades/${activity.id}/registro`,{maxRedirects:0});expect(publicRecord.status()).toBe(404);
  const foreign=await session(browser,other,viewport);open.push(foreign.context);
  for(const path of [`/api/atividades/${activity.id}`,`/api/atividades/${activity.id}/planejamento`,`/api/atividades/${activity.id}/registro`,'/api/ideias?conhecimento=1&id='+idea.id,'/api/ideias?decisions=1&id='+idea.id,'/api/memorias?historico=1&id='+source.id,'/api/memorias?historico=1&id='+returned.id,'/api/memorias?presenca='+actor.subjectId]){
   const denied=await foreign.page.request.get(path,{maxRedirects:0});expect([403,404]).toContain(denied.status());
   const raw=await denied.text();for(const privateValue of [source.text,returned.text,ideaText,ideaTitle,decisionText,realizationText,realizationSource,activityTitle])expect(raw).not.toContain(privateValue);
  }
  const deniedWrite=await foreign.page.request.patch(`/api/atividades/${activity.id}/planejamento`,{headers:{origin},maxRedirects:0,data:{versao_esperada:plan.plano.version,recursos:[{descricao:'Acesso indevido de ensaio'}]}});expect([403,404]).toContain(deniedWrite.status());
  const deniedDecision=await foreign.page.request.post('/api/ideias',{headers:{origin},maxRedirects:0,data:{action:'confirm-decisions',id:idea.id,expectedVersion:idea.version,decisions:[{chave:'indevida',estado:'DEFINIDO',descricao:'Decisão indevida de ensaio'}]}});expect([403,404]).toContain(deniedDecision.status());
  const deniedRealization=await foreign.page.request.post(`/api/atividades/${activity.id}/registro`,{headers:{origin},maxRedirects:0,data:{pedido_id:randomUUID(),versao_esperada:activity.versao_submetida,data_realizacao:today,descricao_factual:realizationText,origem_informacao:realizationSource}});expect([403,404]).toContain(deniedRealization.status());
  for(const deniedMutation of [deniedWrite,deniedDecision,deniedRealization]){
   const raw=await deniedMutation.text();
   for(const privateValue of [source.text,returned.text,source.title,returned.title,ideaText,ideaTitle,decisionText,realizationText,realizationSource,activityTitle,action]){
    expect(raw).not.toContain(privateValue);
    expect(raw).not.toContain(JSON.stringify(privateValue).slice(1,-1));
   }
  }
  expect(await privateRealization(resumed.page,activity.id)).toEqual(realization);
  expect(await nativeJson(resumed.page,'/api/ideias?decisions=1&id='+idea.id)).toEqual(decisionHistory);
  expect(await nativeJson(resumed.page,`/api/atividades/${activity.id}/planejamento`)).toEqual(plan);

  // Separate synthetic memory: revoke public read access through the normal owner UI.
  // The source memories used by the productive cycle remain unchanged.
  await resumed.page.goto('/meu-espaco/presencas/'+actor.subjectId);
  await resumed.page.getByText('Registrar memória ou conhecimento',{exact:true}).click();
  const withdrawalTitle='Revogação pública sintética '+cycleId;
  const withdrawalText='Memória sintética independente para demonstrar retirada efetiva de leitura pública '+cycleId;
  await resumed.page.getByLabel('Título',{exact:true}).fill(withdrawalTitle);
  await resumed.page.getByLabel('O que deseja registrar?',{exact:true}).fill(withdrawalText);
  await resumed.page.getByLabel('Natureza da informação',{exact:true}).fill('Ensaio sintético de retirada pública');
  await resumed.page.getByLabel('Título da fonte 1',{exact:true}).fill('Fonte sintética de revogação '+cycleId);
  await resumed.page.getByLabel('Autoria da fonte 1',{exact:true}).fill('Titular sintético');
  await resumed.page.getByLabel('Tipo da fonte 1',{exact:true}).fill('Declaração sintética');
  await resumed.page.getByRole('checkbox',{name:'Compartilhar publicamente esta versão',exact:true}).check();
  const shared=resumed.page.waitForResponse(r=>new URL(r.url()).pathname==='/api/memorias'&&r.request().method()==='POST');
  await resumed.page.getByRole('button',{name:'Salvar memória',exact:true}).click();
  const sharedResponse=await shared;expect(sharedResponse.status()).toBe(200);
  const publicMemory=memorySnapshot((await sharedResponse.json()).record);
  expect(publicMemory).toMatchObject({title:withdrawalTitle,text:withdrawalText,public:true,version:1});
  const publicPath='/api/memorias?publica=1&id='+publicMemory.id;
  const publicVisible=await nativeJson(foreign.page,publicPath);
  publicVisible.records=publicVisible.records.map(memorySnapshot);
  expect(publicVisible.records).toEqual([publicMemory]);
  const memoryRow=resumed.page.getByRole('listitem').filter({has:resumed.page.getByRole('heading',{name:withdrawalTitle,exact:true})});
  await memoryRow.getByRole('button',{name:'Corrigir ou retirar compartilhamento',exact:true}).click();
  await resumed.page.getByRole('checkbox',{name:'Compartilhar publicamente esta versão',exact:true}).uncheck();
  const withdrawn=resumed.page.waitForResponse(r=>new URL(r.url()).pathname==='/api/memorias'&&r.request().method()==='POST');
  await resumed.page.getByRole('button',{name:'Salvar memória',exact:true}).click();
  const withdrawnResponse=await withdrawn;expect(withdrawnResponse.status()).toBe(200);
  const privateMemory=memorySnapshot((await withdrawnResponse.json()).record);
  expect(privateMemory).toMatchObject({id:publicMemory.id,version:2,public:false,text:withdrawalText});
  await resumed.page.reload();await expect(memoryRow).toContainText('Privada · versão 2');
  await test.info().attach('public-withdrawal-'+device+'.png',{body:await resumed.page.screenshot({fullPage:true}),contentType:'image/png'});
  const withdrawnRead=await foreign.page.request.get(publicPath,{maxRedirects:0});
  expect(withdrawnRead.status()).toBe(404);
  const withdrawnBody=await withdrawnRead.text();
  for(const privateValue of [withdrawalTitle,withdrawalText,publicMemory.sources[0].title]){
   expect(withdrawnBody).not.toContain(privateValue);
   expect(withdrawnBody).not.toContain(JSON.stringify(privateValue).slice(1,-1));
  }
  const memoryHistory=(await nativeJson(resumed.page,'/api/memorias?historico=1&id='+publicMemory.id,'records')).map(memorySnapshot);
  expect(memoryHistory).toEqual([privateMemory,publicMemory]);
  const recordsAfterVisibility=await records(resumed.page,actor.subjectId);
  expect(recordsAfterVisibility.filter(r=>r.id!==publicMemory.id)).toEqual(expectedRecords);

  // Real native human Auth revocation, separately from public memory withdrawal.
  // Credentials stay in memory; a JWT may remain valid until expiry after signOut.
  const humanLogin=await nativeAuth.auth.signInWithPassword({email:actor.email,password:actor.password});
  expect(Boolean(humanLogin.error)).toBe(false);
  const oldRefresh=humanLogin.data.session?.refresh_token;
  if(!oldRefresh)throw Error('NATIVE_HUMAN_REFRESH_UNAVAILABLE');
  const revoked=await nativeAuth.auth.signOut({scope:'global'});
  expect(Boolean(revoked.error)).toBe(false);
  const replayed=await nativeAuth.auth.refreshSession({refresh_token:oldRefresh});
  expect(Boolean(replayed.error)).toBe(true);
  expect([400,401,403]).toContain(replayed.error?.status);
  expect(Boolean(replayed.data.session)).toBe(false);
  expect(await records(foreign.page,other.subjectId)).toEqual([]);
  const afterRevocation=await session(browser,actor,viewport);open.push(afterRevocation.context);
  expect(await records(afterRevocation.page,actor.subjectId)).toEqual(recordsAfterVisibility);
  expect(await privateRealization(afterRevocation.page,activity.id)).toEqual(realization);
  await test.info().attach('refresh-session-revocation.json',{body:JSON.stringify({device,actors:2,publicReadRevocation:'PASS',humanRefreshRevocation:'PASS',oldRefreshReplay:'DENIED',otherActor:'UNAFFECTED',freshHumanLogin:'PASS',oldAccessTokenInvalidation:'NOT_ASSERTED_UNTIL_JWT_EXPIRY',dataAuthorizationRevocation:'BLOCKED_NATIVE_HOLDER_OPERATION_MISSING',delegatedOAuth:'NOT_TESTED_DOG_E02_BLOCKED'}),contentType:'application/json'});
  if(process.env.DIGITAP_MVP01==='1')await cooperativeJourney({browser,actor,other,viewport,session,verifiedRuntime,origin,open,testInfo:test.info(),privateMemory:source,privateActivityId:activity.id});
 }finally{for(const context of open)await context.close();}
 // Preserve only synthetic fixture state for readback; resource teardown needs its own approved manifest.
});
