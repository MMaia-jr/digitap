// Opt-in native fixture + real authenticated UI. No services, mocks or real participants.
// Project membership/editorial publication are synthetic setup, not a tested onboarding flow.
import {expect} from '@playwright/test';
import {Client} from 'pg';
import {createHash,randomUUID} from 'node:crypto';
import {createSubjectSnapshot} from '../../src/lib/activities/publication';

export async function cooperativeJourney({browser,actor,other,viewport,session,verifiedRuntime,origin,open,testInfo,privateMemory,privateActivityId}){
 if(process.env.DIGITAP_MVP01!=='1'||verifiedRuntime.manifest.project!=='digitap-mvp01-homolog-20261210'||verifiedRuntime.manifest.state!=='READY_NATIVE_SCHEMA')throw Error('COOPERATIVE_RUNTIME_REQUIRED');
 const target=new URL(verifiedRuntime.local.SUPABASE_DB_URL);
 if(target.protocol!=='postgresql:'||target.hostname!=='127.0.0.1'||target.port!=='59652'||target.pathname!=='/postgres'||target.username!=='postgres'||target.search||target.hash)throw Error('COOPERATIVE_FIXTURE_DESTINATION');
 if(actor.subjectId===other.subjectId||![actor,other].every(a=>/^convergencia01-[0-9a-f-]+@example\.invalid$/.test(a.email)))throw Error('COOPERATIVE_SYNTHETIC_ACTORS_ONLY');
 const db=new Client({connectionString:target.href,connectionTimeoutMillis:3000,application_name:'mvp01-cooperative-synthetic-setup'});
 const project=randomUUID(),needs=[randomUUID(),randomUUID()],interests=[randomUUID(),randomUUID()];
 const owner=await session(browser,actor,viewport),provider=await session(browser,other,viewport);open.push(owner.context,provider.context);
 let activity,sharedMemory,people;
 const post=async(page,path,data,status=200)=>{
  const response=await page.request.post(path,{headers:{origin},maxRedirects:0,data});expect(response.status()).toBe(status);return response.json();
 };
 try{
  await db.connect();
  people=(await db.query(`select s.id,s.nome_publico,c.id account,c.auth_user_id,u.email from public.sujeitos_publicadores s join public.vinculos_publicadores v on v.sujeito_id=s.id join public.contas_acesso c on c.id=v.conta_id join auth.users u on u.id=c.auth_user_id where s.id=any($1::uuid[]) and s.tipo='pessoa_fisica'`,[[actor.subjectId,other.subjectId]])).rows;
  expect(people).toHaveLength(2);
  for(const a of [actor,other])expect(people.find(p=>p.id===a.subjectId)?.email).toBe(a.email);
  await db.query('begin');
  try{
   await db.query("set local statement_timeout='5s'");
   await db.query("update public.sujeitos_publicadores set estado='ativo',risco='baixo' where id=any($1::uuid[])",[[actor.subjectId,other.subjectId]]);
   await db.query("insert into public.projetos(id,sujeito_id,titulo,ano) values($1,$2,'Ensaio sintético de continuidade cooperativa',2026)",[project,actor.subjectId]);
   await db.query("insert into public.vinculos_colaboracao(sujeito_id,projeto_id,papel,status,origem) values($1,$2,'colaborador','ativo','convite')",[other.subjectId,project]);
   for(let n=0;n<2;n++){
    await db.query("insert into public.necessidades_projeto(id,projeto_id,criado_por_conta_id,descricao,categorias,visibilidade) values($1,$2,$3,$4,array['educacao'],'visivel')",[needs[n],project,people.find(p=>p.id===actor.subjectId).account,'Ensaio sintético: revisar fonte e separar relato, hipótese e lacuna '+n]);
    const person=people.find(p=>p.id===other.subjectId);
    await db.query('insert into public.interesses_necessidade(id,necessidade_id,sujeito_id,criado_por_conta_id,owner_auth_user_id,request_id,request_hash) values($1,$2,$3,$4,$5,$6,$7)',[interests[n],needs[n],other.subjectId,person.account,person.auth_user_id,randomUUID(),'a'.repeat(64)]);
   }
   await db.query('commit');
  }catch(error){await db.query('rollback');throw error;}
  // The normal owner session explicitly selects and shares only this synthetic source.
  const content={title:'Fonte selecionada para cooperação '+project,text:privateMemory.text,kind:'conhecimento',qualification:'Declaração sintética revisada; não é observação de campo',start:null,end:null,precision:'Data não determinada',sources:[{title:'Memória sintética selecionada '+privateMemory.id+' versão '+privateMemory.version,author:'Titular sintético',nature:'Referência interna de ensaio',date:null,url:null,license:null,pages:null}],limits:'Somente ensaio; interpretação determinística, sem IA real ou conclusão sobre participantes reais.',public:true,projectIds:[project]};
  sharedMemory=(await post(owner.page,'/api/memorias',{subjectId:actor.subjectId,expectedVersion:0,requestId:randomUUID(),content})).record;
  expect(sharedMemory).toMatchObject({version:1,public:true,text:privateMemory.text});
  const memoryResponse=await provider.page.request.get('/api/memorias?publica=1&id='+sharedMemory.id,{maxRedirects:0});expect(memoryResponse.status()).toBe(200);
  expect((await memoryResponse.json()).records[0]).toMatchObject({id:sharedMemory.id,version:sharedMemory.version,sources:sharedMemory.sources,limits:sharedMemory.limits});
  const created=await post(owner.page,'/api/atividades',{presenca:actor.subjectId,titulo:'Cooperação sintética '+project,descricao:'Selecionar explicitamente a fonte '+sharedMemory.id+' versão '+sharedMemory.version+' e registrar uma melhoria de continuidade com limites verificáveis.',inicio_previsto:new Date(Date.now()+86400000).toISOString(),orientacao_acesso:'Somente ambiente sintético de homologação.',referencia_oficial:null,projeto_id:project});
  activity=created.atividade;expect((await db.query('select sujeito_id from public.atividades where id=$1',[activity.id])).rows[0].sujeito_id).toBe(actor.subjectId);
  const publisher=people.find(p=>p.id===actor.subjectId);
  const snapshot=createSubjectSnapshot(activity,{id:actor.subjectId,tipo:'pessoa_fisica',nome_publico:publisher.nome_publico},'programada',new Date(),new Date());
  const authorization=randomUUID();
  // Reuses the COOP-06 physical fixture contract. This setup is not editorial homologation.
  await db.query('begin');
  try{
   await db.query("insert into public.autorizacoes_publicacao(id,objeto_tipo,objeto_id,escopo_autorizado,papel_autorizante,comprovante_restrito,autorizada_em) values($1,'atividade',$2,array['divulgacao','atividade:versao:1'],'Responsável sintético','Fixture explícita: publicação sintética autorizada somente neste ambiente',clock_timestamp())",[authorization,activity.id]);
   await db.query("update public.atividades set estado_editorial='publicada',versao_publicada=$2,numero_versao_publicada=1,publicada_em=clock_timestamp() where id=$1 and sujeito_id=$3",[activity.id,JSON.stringify(snapshot),actor.subjectId]);
   await db.query("insert into public.eventos_editoriais(objeto_tipo,objeto_id,acao,executada_por_conta_id,estado_anterior,estado_novo,justificativa_restrita) values('atividade',$1,'atividade_publicada',$2,'aprovada','publicada',$3)",[activity.id,publisher.account,JSON.stringify({tipo:'publicacao.v1',pedido_id:randomUUID(),versao_esperada:1,autorizacao_id:authorization,aprovacao_evento_id:randomUUID(),snapshot_sha256:createHash('sha256').update(JSON.stringify(snapshot)).digest('hex')})]);
   await db.query('commit');
  }catch(error){await db.query('rollback');throw error;}
  const selected=n=>`/atividade/${activity.id}/cooperacao?need=${needs[n]}&interest=${interests[n]}&provider=${other.subjectId}&subject=${other.subjectId}`;
  const start=async n=>{
   const count=Number((await db.query('select count(*) n from public.cooperation_negotiations where activity_id=$1',[activity.id])).rows[0].n);
   await provider.page.goto(selected(n));await expect(provider.page.getByRole('heading',{name:/^Preparar cooperação ·/})).toBeVisible();
   await expect(provider.page.getByRole('heading',{name:'Necessidade selecionada',exact:true})).toBeVisible();await expect(provider.page.getByText(/atividade versão 1 · manifestação versão 1/)).toBeVisible();
   expect(Number((await db.query('select count(*) n from public.cooperation_negotiations where activity_id=$1',[activity.id])).rows[0].n)).toBe(count);
   await provider.page.getByRole('button',{name:'Iniciar negociação independente',exact:true}).click();
   await expect(provider.page).toHaveURL(new RegExp('/cooperacao\\?negotiation=[0-9a-f-]+&subject='+other.subjectId+'$'));
   return new URL(provider.page.url()).searchParams.get('negotiation');
  };
  const independentNegotiation=await start(1),negotiation=await start(0);expect(negotiation).not.toBe(independentNegotiation);
  const url=subject=>`/atividade/${activity.id}/cooperacao?negotiation=${negotiation}&subject=${subject}`;
  await provider.page.getByLabel('Modalidade',{exact:true}).selectOption('voluntaria');
  await provider.page.getByLabel('Validade da proposta',{exact:true}).fill('2099-12-31');
  const proposal='Proposta sintética: aplicar a fonte '+sharedMemory.id+' versão '+sharedMemory.version+' para distinguir relato, hipótese e lacuna; revisão pertence a cada titular.';
  await provider.page.getByLabel('Condições, responsabilidades e prazo',{exact:true}).fill(proposal);
  await provider.page.getByRole('button',{name:'Registrar manifestação',exact:true}).click();await expect(provider.page.getByText('Em negociação',{exact:true})).toBeVisible();
  await provider.page.getByLabel('Ação',{exact:true}).selectOption('aceite');
  await provider.page.getByRole('button',{name:'Aceitar explicitamente esta versão',exact:true}).click();
  await expect(provider.page.getByText('Em negociação',{exact:true})).toBeVisible();
  await owner.page.goto(url(actor.subjectId));await expect(owner.page.getByText(proposal,{exact:true})).toBeVisible();
  await owner.page.getByLabel('Ação',{exact:true}).selectOption('aceite');
  await owner.page.getByRole('button',{name:'Aceitar explicitamente esta versão',exact:true}).click();
  await expect(owner.page.getByText('Aceite das duas partes registrado',{exact:true})).toBeVisible();
  // Both acceptances are separate ordinary authenticated mutations, not fixture SQL.
  const expectedVersion=1;
  const acceptance=(await db.query("select subject_id,version from public.cooperation_events where negotiation_id=$1 and kind='aceite' order by subject_id",[negotiation])).rows;
  expect(acceptance).toEqual([actor.subjectId,other.subjectId].sort().map(subject_id=>({subject_id,version:expectedVersion})));
  const stale=await provider.page.request.post(`/api/atividades/${activity.id}/cooperacao`,{headers:{origin},maxRedirects:0,data:{subject:other.subjectId,provider:other.subjectId,negotiationId:negotiation,requestId:randomUUID(),kind:'aceite',expected:0}});expect(stale.status()).toBe(409);
  const negativeAuthority=await provider.page.request.post(`/api/atividades/${activity.id}/cooperacao`,{headers:{origin},maxRedirects:0,data:{subject:actor.subjectId,provider:other.subjectId,negotiationId:negotiation,requestId:randomUUID(),kind:'realizacao',expected:1,text:'Tentativa sintética de agir pela outra presença',occurred:new Date().toISOString().slice(0,10)}});expect([403,404]).toContain(negativeAuthority.status());
  const privateRead=await provider.page.request.get('/api/memorias?historico=1&id='+privateMemory.id,{maxRedirects:0});expect([403,404]).toContain(privateRead.status());expect(await privateRead.text()).not.toContain(privateMemory.text);
  const privateActivity=await provider.page.request.get('/api/atividades/'+privateActivityId,{maxRedirects:0});expect([403,404]).toContain(privateActivity.status());
  await provider.page.goto(url(other.subjectId));await provider.page.getByLabel('Ação',{exact:true}).selectOption('realizacao');
  const delivery='Realização sintética: fonte '+sharedMemory.id+' versão '+sharedMemory.version+' aplicada à revisão de continuidade. Relato: contexto foi selecionado; hipótese: reduz retransmissão; lacuna: utilidade humana ainda não medida.';
  await provider.page.getByLabel('O que você declara',{exact:true}).fill(delivery);await provider.page.getByLabel('Data da ocorrência',{exact:true}).fill(new Date().toISOString().slice(0,10));
  await provider.page.getByRole('button',{name:'Registrar manifestação',exact:true}).click();await expect(provider.page.getByText(delivery,{exact:true})).toBeVisible();
  await owner.page.goto(url(actor.subjectId));await owner.page.getByLabel('Ação',{exact:true}).selectOption('recebimento');
  const received='Recebimento sintético revisado: a entrega preserva fonte e limites; não declara utilidade humana homologada.';
  await owner.page.getByLabel('O que você declara',{exact:true}).fill(received);await owner.page.getByLabel('Data da ocorrência',{exact:true}).fill(new Date().toISOString().slice(0,10));await owner.page.getByRole('button',{name:'Registrar manifestação',exact:true}).click();
  await expect(owner.page.getByText(received,{exact:true})).toBeVisible();
  const history=(await db.query('select negotiation_sequence,kind,version,subject_id,payload from public.cooperation_events where negotiation_id=$1 order by negotiation_sequence',[negotiation])).rows;
  expect(history.map(e=>e.kind)).toEqual(['proposta','aceite','aceite','realizacao','recebimento']);expect(history.every(e=>e.version===expectedVersion)).toBe(true);
  expect(history[4].payload.target).toBe(history[3].negotiation_sequence);
  expect((await db.query('select count(*)::int n from public.cooperation_events where negotiation_id=$1',[independentNegotiation])).rows[0].n).toBe(0);
  await owner.context.close();await provider.context.close();
  const freshSession=await session(browser,actor,viewport),freshProvider=await session(browser,other,viewport);open.push(freshSession.context,freshProvider.context);
  for(const [s,subject] of [[freshSession,actor.subjectId],[freshProvider,other.subjectId]]){
   await s.page.goto(url(subject));await expect(s.page.getByText('Aceite das duas partes registrado',{exact:true})).toBeVisible();
   await expect(s.page.getByText('Realização declarada · versão 1',{exact:true})).toBeVisible();await expect(s.page.getByText('Recebimento manifestado · versão 1',{exact:true})).toBeVisible();
   for(const text of [proposal,delivery,received])await expect(s.page.getByText(text,{exact:true})).toBeVisible();
   await s.page.reload();await expect(s.page.getByText(received,{exact:true})).toBeVisible();
  }
  expect((await db.query('select negotiation_sequence,kind,version,subject_id,payload from public.cooperation_events where negotiation_id=$1 order by negotiation_sequence',[negotiation])).rows).toEqual(history);
  await freshProvider.page.goto(`/atividade/${activity.id}/cooperacao?negotiation=${independentNegotiation}&subject=${other.subjectId}`);await expect(freshProvider.page.getByText('Aguardando proposta',{exact:true})).toBeVisible();await expect(freshProvider.page.getByText(delivery,{exact:true})).toHaveCount(0);
  await testInfo.attach('cooperative-cycle-'+viewport.width+'.png',{body:await freshSession.page.screenshot({fullPage:true}),contentType:'image/png'});
  await testInfo.attach('cooperative-cycle-'+viewport.width+'.json',{body:JSON.stringify({synthetic:true,actors:2,source:{id:sharedMemory.id,version:sharedMemory.version},explicitContext:true,separateAcceptances:true,independentNegotiation:true,realizationAndReceipt:true,freshSession:true,negativeAuthority:true,editorialAndMembership:'SYNTHETIC_PRIVILEGED_SETUP_NOT_ONBOARDING_PROOF',inference:'DETERMINISTIC_NOT_REAL_AI',humanAcceptance:'PENDING'}),contentType:'application/json'});
 }finally{await db.end();}
}
