import { test, expect, devices } from '@playwright/test';
import { execFileSync } from 'node:child_process';
import { createHash, randomUUID } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import { Client } from 'pg';
import { createClient } from '@supabase/supabase-js';

const origin = 'http://127.0.0.1:3215';
const supabaseOrigin = 'http://127.0.0.1:56151';
const mockCapability = 'G4-03B-PRIVATE-SYNTHETIC-20261123-01';
test.use({ ...devices['iPhone 13'], defaultBrowserType: 'chromium', actionTimeout: 15000, launchOptions: { chromiumSandbox: true } });

test('QA-01 mobile: declaração, ideia assistida e continuidade privada', async ({ page, browser }, testInfo) => {
  test.setTimeout(120_000);
  const id = process.env.AI_BETA_AUTH_USER_ID;
  if (process.env.A_PRACA_ALLOW_FIXTURE_CLEANUP !== '1' || process.env.DIGITAP_G4_03B_GATEWAY_MOCK !== '1' ||
    process.env.AI_GATEWAY_API_KEY !== 'g4-03b-synthetic-only' ||
    !/^[0-9a-f-]{36}$/.test(id ?? '')) throw new Error('QA-01 exige fixture Auth local e Gateway simulado.');
  const env = JSON.parse(execFileSync('./node_modules/.bin/supabase', ['status', '--output', 'json'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }));
  const dbUrl = new URL(env.DB_URL);
  if (env.API_URL !== supabaseOrigin || dbUrl.hostname !== '127.0.0.1' || dbUrl.port !== '56152' || dbUrl.pathname !== '/postgres') {
    throw new Error('QA-01 exige Supabase exclusivamente local.');
  }
  const db = new Client(env.DB_URL);
  const admin = createClient(supabaseOrigin, env.SECRET_KEY, { auth: { persistSession: false, autoRefreshToken: false } });
  const fixtures = [];
  const observations = [];
  const network = [];
  const pageErrors = [];
  const consoleDiagnostics = [];
  const capture = async (name, locator) => {
    const image = await locator.screenshot({ path: testInfo.outputPath(name + '.png') });
    await testInfo.attach(name, { body: image, contentType: 'image/png' });
  };
  const privateSession = async (label, fixtureId) => {
    const email = 'qa-01-' + randomUUID() + '@example.invalid';
    const password = randomUUID() + 'aA1!';
    const created = await admin.auth.admin.createUser({ email, password, email_confirm: true, ...(fixtureId ? { id: fixtureId } : {}) });
    expect(created.error).toBeNull();
    const actor = { id: created.data.user.id, subject: null, email, password };
    fixtures.push(actor);
    const profile = await admin.rpc('criar_pf_com_sujeito', { p_auth_user_id: actor.id, p_nome_publico: 'PF QA sintética ' + label });
    expect(profile.error).toBeNull();
    actor.subject = profile.data;
    return actor;
  };
  const isolate = async context => context.route('**/*', route => new URL(route.request().url()).origin === origin ? route.continue() : route.abort());
  const signIn = async (p, fixture) => {
    await p.goto('/login');
    await p.getByLabel('E-mail', { exact: true }).fill(fixture.email);
    await p.getByLabel('Senha', { exact: true }).fill(fixture.password);
    await p.getByRole('button', { name: 'Entrar', exact: true }).click();
    await expect(p).toHaveURL(origin + '/');
  };
  await db.connect();
  let other;
  try {
    const own = await privateSession('titular', id);
    const unrelated = await privateSession('terceira');
    await isolate(page.context());
    page.on('pageerror', e => pageErrors.push(e.name));
    page.on('console', e => {
      if (e.type() === 'error' && e.text().includes('Encountered two children with the same key')) consoleDiagnostics.push('duplicate-react-key');
    });
    page.on('response', res => {
      const path = new URL(res.url()).pathname;
      if (['/api/e4','/api/propostas/interpretar','/api/ideias'].includes(path)) network.push({ path, method: res.request().method(), status: res.status() });
    });
    await signIn(page, own);
    await page.goto('/dashboard/pessoa-fisica');
    const tabs = page.getByRole('navigation', { name: 'Taps para participar' });
    await expect(tabs.getByRole('link')).toHaveCount(7);
    const renderedTaps = await tabs.getByRole('link').evaluateAll(links => links.map(link => [
      document.getElementById(link.getAttribute('aria-labelledby'))?.textContent ?? link.textContent,
      link.getAttribute('href'),
    ]));
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await tabs.getByRole('link').first().focus();
    await page.keyboard.press('Tab');
    const capTap = tabs.getByRole('link', { name: 'Apresentar minhas capacidades' });
    await expect(capTap).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(page.getByRole('heading', { name: 'Minhas capacidades' })).toBeVisible();
    await expect(page.getByText('Nenhuma capacidade registrada.')).toBeVisible();
    observations.push({ checkpoint: 'mobile-pf-taps', renderedTaps, keyboardActivation: true, horizontalOverflow: false });
    const description = page.getByLabel('Descrição', { exact: true });
    const conditions = page.getByLabel('Condições de colaboração');
    await description.fill('Produção inválida <teste>');
    await page.getByRole('button', { name: 'Salvar capacidade privada' }).click();
    await expect(page.getByRole('alert')).toBeVisible();
    await expect(description).toHaveValue('Produção inválida <teste>');
    await description.fill(mockCapability);
    await conditions.fill('Mediação em português.\nTerça-feira, conforme a inscrição.');
    await page.getByRole('button', { name: 'Salvar capacidade privada' }).click();
    await expect(page.getByRole('status')).toContainText('Capacidade salva');
    const capacity = page.getByRole('article').filter({ hasText: mockCapability });
    await expect(capacity).toContainText('Privada');
    await page.reload();
    await expect(capacity).toContainText('Terça-feira');
    await capacity.getByRole('button', { name: 'Editar' }).click();
    await conditions.fill('Circulação de ações.\nCondições da edição em português.');
    await page.getByRole('button', { name: 'Salvar capacidade', exact: true }).click();
    await expect(page.getByRole('status')).toContainText('Capacidade salva');
    await page.reload();
    await expect(capacity).toContainText('Condições da edição em português.');
    other = await browser.newContext({ ...devices['iPhone 13'] });
    await isolate(other);
    const otherPage = await other.newPage();
    await signIn(otherPage, unrelated);
    await otherPage.goto('/meu-espaco/capacidades');
    await expect(otherPage.getByText('Nenhuma capacidade registrada.')).toBeVisible();
    const denied = await otherPage.request.get(origin + '/api/e4?action=capabilities&subject_id=' + own.subject, { maxRedirects: 0 });
    expect(denied.status()).toBe(403);
    const stored = await db.query('select condicoes,visibilidade from public.capacidades where sujeito_id=$1', [own.subject]);
    expect(stored.rows).toEqual([{ condicoes: 'Circulação de ações.\nCondições da edição em português.', visibilidade: 'privada' }]);
    observations.push({ checkpoint: 'cap-create-edit-reload', invalidStayed: true, foreignStatus: denied.status(), private: true });
    await capture('capacidade-privada', capacity);
    await page.goto('/dashboard/pessoa-fisica');
    await tabs.getByRole('link', { name: 'Organizar uma ideia' }).click();
    await expect(page).toHaveURL(origin + '/meu-espaco/ideia');
    await page.getByLabel('Título do rascunho').fill('Roda de leitura QA');
    const proposal = page.getByLabel('Sua proposta');
    const ideaText = 'Organizar uma oficina gratuita de leitura para a vizinhança.';
    await proposal.fill(ideaText);
    await page.getByLabel('Usar contexto autorizado').check();
    await expect(page.getByText(/provedor externo de IA/i)).toBeVisible();
    await page.getByLabel('Sujeito do contexto').selectOption(own.subject);
    const consent = page.getByLabel('Autorizo o envio do contexto selecionado ao provedor de IA');
    await consent.check();
    const interpret = page.getByRole('button', { name: 'Interpretar proposta', exact: true });
    let ingress;
    const entered = new Promise(resolve => { ingress = resolve; });
    // Hold a mock HTTP request until the cancel affordance is exercised. Never send it.
    let release;
    const released = new Promise(resolve => { release = resolve; });
    const held = async route => { ingress(); await released; await route.abort().catch(() => {}); };
    await page.route('**/api/propostas/interpretar', held);
    try {
      await interpret.click();
      await entered;
      await expect(page.getByRole('status').filter({ hasText: 'Aguarde a interpretação.' })).toBeVisible();
      await page.getByRole('button', { name: /cancelar/i }).click();
      await expect(proposal).toHaveValue(ideaText);
      await expect(page.getByRole('heading', { name: 'Prévia para revisão humana' })).toHaveCount(0);
    } finally {
      release();
      await page.unroute('**/api/propostas/interpretar', held);
    }
    const failure = ideaText + ' G4-03B-GATEWAY-FAIL';
    await proposal.fill(failure);
    await consent.check();
    const failed = page.waitForResponse(r => r.url() === origin + '/api/propostas/interpretar' && r.status() === 503);
    await interpret.click();
    await failed;
    await expect(page.getByRole('alert').filter({ hasText: 'Não foi possível interpretar agora' })).toBeVisible();
    await expect(proposal).toHaveValue(failure);
    await proposal.fill(ideaText);
    await consent.check();
    await interpret.click();
    await expect(page.getByRole('heading', { name: 'Prévia para revisão humana' })).toBeVisible();
    await page.getByLabel('Descrição — Atividades propostas 1').fill('Roda de leitura revisada pela titular.');
    await page.getByRole('button', { name: 'Salvar rascunho', exact: true }).click();
    await expect(page.getByRole('status').filter({ hasText: 'Rascunho privado salvo' })).toBeVisible();
    await page.reload();
    await expect(page.getByText('Roda de leitura QA', { exact: true })).toBeVisible();
    await page.getByRole('button', { name: 'Retomar', exact: true }).click();
    await page.getByRole('button', { name: 'Consultar decisões' }).click();
    const editor = page.getByRole('region', { name: 'Decisões da ideia' });
    await editor.getByLabel('Chave da decisão').fill('formato');
    await editor.getByLabel('Estado da decisão').selectOption('DEFINIDO');
    await editor.getByLabel('Descrição da decisão').fill('Presencial, decidido pela titular.');
    await editor.getByRole('button', { name: 'Confirmar decisão', exact: true }).click();
    await expect(editor.getByRole('status')).toContainText('Decisão privada confirmada.');
    await page.reload();
    await page.getByRole('button', { name: 'Retomar', exact: true }).click();
    await page.getByRole('button', { name: 'Consultar decisões' }).click();
    await expect(editor).toContainText('Presencial, decidido pela titular.');
    observations.push({ checkpoint: 'idea-mock', processing: true, cancel: true, errorPreservedText: true, humanDecisionReload: true });
    await capture('decisao-privada', editor);
    await page.getByRole('link', { name: 'Usar esta ideia para criar uma atividade' }).click();
    await page.getByLabel('Título', { exact: true }).fill('Atividade privada QA');
    await page.getByLabel('Descrição', { exact: true }).fill('Rascunho sintético.');
    const date = new Intl.DateTimeFormat('sv-SE', { timeZone: 'America/Sao_Paulo', dateStyle: 'short', timeStyle: 'short', hourCycle: 'h23' }).format(new Date(Date.now() + 3 * 86400000)).replace(' ', 'T');
    await page.getByLabel('Data e horário (America/Sao_Paulo)', { exact: true }).fill(date);
    await page.getByLabel('Orientação de acesso', { exact: true }).fill('Acesso a combinar.');
    await page.getByRole('button', { name: 'Criar rascunho privado a partir desta ideia' }).click();
    await expect(page.getByRole('heading', { name: 'Atividade privada QA', exact: true })).toBeVisible();
    await expect(tabs.getByRole('link')).toHaveCount(8);
    await tabs.getByRole('link', { name: 'Acompanhar a atividade mais recentemente criada' }).click();
    await expect(page).toHaveURL(/\/dashboard\/atividade\/[^/]+#acompanhamento$/);
    await expect(page.getByRole('region', { name: 'Decisões na origem da atividade' })).toContainText('Presencial, decidido pela titular.');
    const activity = await db.query('select estado_editorial,versao_publicada from public.atividades where sujeito_id=$1', [own.subject]);
    expect(activity.rows).toEqual([{ estado_editorial: 'rascunho', versao_publicada: null }]);
    observations.push({ checkpoint: 'idea-conversion', visibility: 'private', decisionSnapshot: true });
    await page.goto('/meu-espaco/capacidades');
    await capacity.getByRole('button', { name: 'Arquivar' }).click();
    await expect(page.getByRole('status')).toContainText('Capacidade arquivada');
    await page.reload();
    await expect(capacity).toContainText('Arquivada');
    expect((await db.query('select estado,visibilidade from public.capacidades where sujeito_id=$1', [own.subject])).rows).toEqual([{ estado: 'arquivada', visibilidade: 'privada' }]);
    observations.push({ checkpoint: 'cap-archive-reload', state: 'arquivada', private: true });
    const shortcuts = [];
    for (const [label, href] of renderedTaps.filter(([label]) =>
      !['Apresentar minhas capacidades', 'Organizar uma ideia', 'Acompanhar a atividade mais recentemente criada'].includes(label))) {
      await page.goto('/dashboard/pessoa-fisica');
      await tabs.getByRole('link', { name: label, exact: true }).click();
      await page.waitForURL(url => url.href !== origin + '/dashboard/pessoa-fisica');
      const location = new URL(page.url());
      const target = location.hash ? page.locator(location.hash) : page.getByRole('heading', { level: 1 }).first();
      await expect(target).toBeVisible();
      shortcuts.push({ label, href, destination: location.pathname + location.hash, heading: await target.getByRole('heading').first().textContent({ timeout: 500 }).catch(() => target.textContent()) });
    }
    observations.push({ checkpoint: 'mobile-tap-destinations', shortcuts });
    expect(pageErrors).toEqual([]);
  } finally {
    try {
      await other?.close();
      for (const f of fixtures) {
        await db.query('begin');
        try {
          await db.query("delete from public.eventos_editoriais where objeto_id=$1 or (objeto_tipo='atividade' and objeto_id in (select id from public.atividades where sujeito_id=$1))", [f.subject]);
          await db.query('delete from public.atividades where sujeito_id=$1', [f.subject]);
          await db.query('delete from public.ideias_privadas where owner_id=$1', [f.id]);
          await db.query('delete from public.capacidades where sujeito_id=$1', [f.subject]);
          await db.query('delete from public.vinculos_publicadores where sujeito_id=$1', [f.subject]);
          await db.query('delete from public.pessoas_fisicas where sujeito_id=$1', [f.subject]);
          await db.query('delete from public.sujeitos_publicadores where id=$1', [f.subject]);
          await db.query('delete from public.contas_acesso where auth_user_id=$1', [f.id]);
          await db.query('commit');
        } catch (error) { await db.query('rollback'); throw error; }
        expect((await admin.auth.admin.deleteUser(f.id)).error).toBeNull();
        expect((await db.query('select exists(select 1 from auth.users where id=$1) as residual', [f.id])).rows[0].residual).toBe(false);
      }
      observations.push({ checkpoint: 'cleanup', fixtures: fixtures.length });
    } finally {
      await db.end();
      await testInfo.attach('observacoes-sanitizadas', { body: JSON.stringify({ observations, network, pageErrors, consoleDiagnostics }, null, 2), contentType: 'application/json' });
    }
  }
});

// One selected physical scenario, using the existing UI/API contracts. Discovery
// never opens Docker, a browser or a database. No paid/simulated inference here.
test('MZ-PROD-01: memória revisada → atividade e resultado privados → nova sessão A/B, desktop/mobile', async ({ browser }, testInfo) => {
  test.setTimeout(360_000);
  const observations = [];
  const contexts = new Set();
  const fixtureIds = [];
  let db;
  let phase = 'runtime-ownership';
  let state = 'BLOCKED';
  try {
    const { assertMegazordReady } = await import('../../scripts/e2e-server.mjs');
    const { status, receipt } = await assertMegazordReady();
    const migrations = readdirSync('supabase/migrations').filter(name => name.endsWith('.sql')).sort().map(name => {
      const path = 'supabase/migrations/' + name;
      return { path, sha256: createHash('sha256').update(readFileSync(path)).digest('hex') };
    });
    expect(migrations).toHaveLength(25);
    expect(receipt.migrations).toEqual(migrations);
    db = new Client({ connectionString: status.DB_URL });
    await db.connect();
    phase = 'empty-database-and-migrations';
    expect((await db.query('select count(*)::int as n from auth.users')).rows[0].n).toBe(0);
    const ledger = await db.query('select version from supabase_migrations.schema_migrations order by version');
    expect(ledger.rows.map(row => row.version)).toEqual(migrations.map(item => item.path.split('/').at(-1).split('_')[0]));
    observations.push({ checkpoint: phase, status: 'PASS', migrations: migrations.length });
    const admin = createClient(status.API_URL, status.SECRET_KEY, { auth: { persistSession: false, autoRefreshToken: false } });
    phase = 'configured-private-storage';
    const bucket = await admin.storage.getBucket('digitap-portfolio-media');
    if (bucket.error || bucket.data?.public !== false) throw new Error('MZ_PRIVATE_STORAGE_NOT_PROVEN');
    observations.push({ checkpoint: phase, status: 'PASS', public: false, uploads: 0 });
    const privateSession = async label => {
      const email = 'mz-prod-01-' + randomUUID() + '@example.invalid';
      const password = randomUUID() + 'aA1!';
      const created = await admin.auth.admin.createUser({ email, password, email_confirm: true });
      if (created.error || !created.data.user?.id) throw new Error('MZ_SYNTHETIC_AUTH_CREATE_FAILED');
      const actor = { id: created.data.user.id, email, password, subject: null };
      fixtureIds.push(actor.id);
      const profile = await admin.rpc('criar_pf_com_sujeito', { p_auth_user_id: actor.id, p_nome_publico: 'MZ-PROD-01 sintética ' + label });
      if (profile.error || typeof profile.data !== 'string') throw new Error('MZ_SYNTHETIC_PROFILE_CREATE_FAILED');
      actor.subject = profile.data;
      return actor;
    };
    const signIn = async (page, actor) => {
      await page.goto(origin + '/login');
      await page.getByLabel('E-mail', { exact: true }).fill(actor.email);
      await page.getByLabel('Senha', { exact: true }).fill(actor.password);
      await page.getByRole('button', { name: 'Entrar', exact: true }).click();
      await expect(page).toHaveURL(origin + '/');
    };
    const newContext = async (viewport, external) => {
      const context = await browser.newContext({ baseURL: origin, ...viewport });
      contexts.add(context);
      await context.route('**/*', route => {
        if (new URL(route.request().url()).origin === origin) return route.continue();
        external.push('blocked-external-request');
        return route.abort();
      });
      return context;
    };
    state = 'FAIL';
    for (const [screenName, viewport] of [['desktop', { viewport: { width: 1440, height: 1000 } }], ['mobile', devices['iPhone 13']]]) {
      const external = [];
      const pageErrors = [];
      phase = screenName + ':real-auth-A-B';
      const own = await privateSession(screenName + ' A');
      const other = await privateSession(screenName + ' B');
      expect(own.id).not.toBe(other.id);
      expect(own.subject).not.toBe(other.subject);
      let contextA = await newContext(viewport, external);
      let page = await contextA.newPage();
      page.on('pageerror', () => pageErrors.push('pageerror'));
      const contextB = await newContext(viewport, external);
      const pageB = await contextB.newPage();
      await signIn(page, own);
      await signIn(pageB, other);
      observations.push({ checkpoint: phase, status: 'PASS' });

      phase = screenName + ':authorized-memory-human-review';
      const suffix = randomUUID();
      const memoryTitle = 'Conhecimento sintético ' + suffix;
      const excerpt = 'A oficina anterior recomenda conferir os materiais antes do próximo encontro.';
      const memoryResponse = await page.request.post(origin + '/api/memorias', { headers: { origin }, data: {
        subjectId: own.subject, expectedVersion: 0, requestId: randomUUID(), content: {
          title: memoryTitle, text: excerpt, kind: 'conhecimento', qualification: 'Relato sintético para homologação',
          start: null, end: null, precision: 'Data do registro',
          sources: [{ title: 'Fonte sintética local', author: 'Conta sintética A', nature: 'Autorrelato sintético', date: null, url: null, license: null, pages: null }],
          limits: 'Não representa pessoa, encontro ou resultado real.', public: false, projectIds: [],
        },
      } });
      expect(memoryResponse.status()).toBe(200);
      const memory = (await memoryResponse.json()).record;
      expect(memory.public).toBe(false);
      expect(memory.version).toBe(1);
      const ideaTitle = 'Escolha humana ' + suffix;
      await page.goto(origin + '/meu-espaco/ideia');
      await page.getByLabel('Título do rascunho', { exact: true }).fill(ideaTitle);
      const proposal = page.getByLabel('Sua proposta', { exact: true });
      await proposal.fill('Preparar uma oficina privada a partir de conhecimento próprio.');
      await page.getByRole('button', { name: 'Consultar memórias documentais', exact: true }).click();
      await page.getByLabel('Presença das memórias', { exact: true }).selectOption(own.subject);
      await page.getByRole('button', { name: 'Ler ' + memoryTitle, exact: true }).click();
      await expect(page.getByRole('region', { name: 'Memória documental recuperada' })).toContainText(excerpt);
      await page.getByLabel('Trecho pertinente à necessidade', { exact: true }).fill(excerpt);
      await page.getByRole('button', { name: 'Acrescentar trecho e fontes à proposta', exact: true }).click();
      expect(await proposal.inputValue()).toContain(excerpt);
      const saveIdea = page.waitForResponse(r => r.url() === origin + '/api/ideias' && r.request().method() === 'POST');
      await page.getByRole('button', { name: 'Salvar rascunho', exact: true }).click();
      const createdIdeaResponse = await saveIdea;
      expect(createdIdeaResponse.status()).toBe(200);
      const ideaId = (await createdIdeaResponse.json()).ideia.id;
      await expect(page.getByRole('status').filter({ hasText: 'Rascunho privado salvo' })).toBeVisible();
      const reviewed = (await proposal.inputValue()) + '\nEscolha humana revisada: realizar uma oficina gratuita e conferir os materiais.';
      await proposal.fill(reviewed);
      await page.getByRole('button', { name: 'Salvar alterações', exact: true }).click();
      await expect(page.getByRole('status').filter({ hasText: 'Rascunho privado salvo' })).toBeVisible();
      await page.getByRole('button', { name: 'Consultar decisões', exact: true }).click();
      const decisionEditor = page.getByRole('region', { name: 'Decisões da ideia' });
      await decisionEditor.getByLabel('Chave da decisão').fill('formato');
      await decisionEditor.getByLabel('Estado da decisão').selectOption('DEFINIDO');
      await decisionEditor.getByLabel('Descrição da decisão').fill('Oficina gratuita, decisão humana explícita.');
      await decisionEditor.getByRole('button', { name: 'Confirmar decisão', exact: true }).click();
      await expect(decisionEditor.getByRole('status')).toContainText('Decisão privada confirmada.');
      observations.push({ checkpoint: phase, status: 'PASS', memoryVersion: 1, intelligence: 'manual-human-review', inference: 'NOT_RUN' });

      phase = screenName + ':private-activity-plan-result';
      const activityTitle = 'Realização privada ' + suffix;
      await page.getByRole('link', { name: 'Usar esta ideia para criar uma atividade', exact: true }).click();
      await page.getByLabel('Título', { exact: true }).fill(activityTitle);
      await page.getByLabel('Descrição', { exact: true }).fill('Atividade sintética privada criada por escolha humana; sem encontro real.');
      await page.getByLabel('A atividade está acontecendo agora', { exact: true }).check();
      await page.getByLabel('Orientação de acesso', { exact: true }).fill('Sem participação real; somente homologação sintética.');
      const conversion = page.waitForResponse(r => r.url() === origin + '/api/ideias/' + ideaId + '/atividade' && r.request().method() === 'POST');
      await page.getByRole('button', { name: 'Criar rascunho privado a partir desta ideia', exact: true }).click();
      const converted = await conversion;
      expect(converted.status()).toBe(200);
      const activityId = (await converted.json()).atividade.id;
      const replay = await page.request.post(origin + '/api/ideias/' + ideaId + '/atividade', { headers: { origin }, data: converted.request().postDataJSON() });
      expect(replay.status()).toBe(200);
      expect((await replay.json()).atividade).toMatchObject({ id: activityId, repetida: true });
      await expect(page).toHaveURL(origin + '/dashboard/pessoa-fisica');
      await page.getByRole('link', { name: 'Acompanhar a atividade mais recentemente criada', exact: true }).click();
      await expect(page).toHaveURL(origin + '/dashboard/atividade/' + activityId + '#acompanhamento');
      await expect(page.getByRole('region', { name: 'Ideia na origem da atividade' })).toContainText(excerpt);
      await expect(page.getByRole('region', { name: 'Decisões na origem da atividade' })).toContainText('Oficina gratuita, decisão humana explícita.');
      const plan = page.getByRole('region', { name: 'Planejamento privado de recursos e custos previstos' });
      await plan.getByLabel('Descrição do recurso', { exact: true }).fill('Materiais sintéticos próprios');
      await plan.getByLabel('Valor previsto (R$)', { exact: true }).fill('12,50');
      await plan.getByRole('button', { name: 'Salvar planejamento', exact: true }).click();
      await expect(plan.getByRole('status')).toContainText('Planejamento privado salvo.');
      const resultText = 'Resultado sintético privado registrado pela pessoa A, sem comprovar realização real.';
      const recordForm = page.getByRole('form', { name: 'Registro de realização', exact: true });
      const localDay = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
      await recordForm.getByLabel('Data efetiva', { exact: true }).fill(localDay);
      await recordForm.getByLabel('Descrição factual', { exact: true }).fill(resultText);
      await recordForm.getByLabel('Origem da informação', { exact: true }).fill('Declaração sintética da pessoa A.');
      const savedRecord = page.waitForResponse(r => r.url() === origin + '/api/atividades/' + activityId + '/registro' && r.request().method() === 'POST');
      await recordForm.getByRole('button', { name: 'Salvar declaração privada', exact: true }).click();
      const resultResponse = await savedRecord;
      expect(resultResponse.status()).toBe(200);
      const resultId = (await resultResponse.json()).registro.id;
      await expect(page.getByRole('region', { name: 'Registro privado', exact: true })).toContainText(resultText);
      observations.push({ checkpoint: phase, status: 'PASS' });

      phase = screenName + ':logout-new-session-recovery';
      expect((await page.request.post(origin + '/api/auth/sair', { headers: { origin }, data: {} })).status()).toBe(200);
      expect((await page.request.get(origin + '/api/ideias?id=' + ideaId, { maxRedirects: 0 })).status()).toBe(401);
      await contextA.close(); contexts.delete(contextA);
      contextA = await newContext(viewport, external);
      page = await contextA.newPage();
      page.on('pageerror', () => pageErrors.push('pageerror'));
      await signIn(page, own);
      await page.goto(origin + '/dashboard/pessoa-fisica');
      await expect(page.getByText('Declaração privada registrada', { exact: true })).toBeVisible();
      await page.getByRole('link', { name: 'Acompanhar a atividade mais recentemente criada', exact: true }).click();
      await expect(page).toHaveURL(origin + '/dashboard/atividade/' + activityId + '#acompanhamento');
      await expect(page.getByRole('region', { name: 'Ideia na origem da atividade' })).toContainText(reviewed);
      await expect(page.getByRole('region', { name: 'Decisões na origem da atividade' })).toContainText('Oficina gratuita, decisão humana explícita.');
      await expect(page.getByLabel('Descrição do recurso', { exact: true })).toHaveValue('Materiais sintéticos próprios');
      await expect(page.getByLabel('Valor previsto (R$)', { exact: true })).toHaveValue('12,50');
      await expect(page.getByRole('region', { name: 'Registro privado', exact: true })).toContainText(resultText);
      const recoveredRecord = await page.request.get(origin + '/api/atividades/' + activityId + '/registro');
      expect(recoveredRecord.status()).toBe(200);
      expect((await recoveredRecord.json()).registro).toMatchObject({ id: resultId, descricao_factual: resultText, estado_editorial: 'rascunho' });
      const recoveredMemory = await page.request.get(origin + '/api/memorias?historico=1&id=' + memory.id);
      expect(recoveredMemory.status()).toBe(200);
      expect((await recoveredMemory.json()).records[0]).toMatchObject({ id: memory.id, version: 1, text: excerpt, public: false });
      const persisted = await db.query('select estado_editorial,versao_publicada from public.atividades where id=$1 and sujeito_id=$2', [activityId, own.subject]);
      expect(persisted.rows).toEqual([{ estado_editorial: 'rascunho', versao_publicada: null }]);
      expect((await page.request.get(origin + '/api/public/atividades/' + activityId + '/registro')).status()).toBe(404);
      observations.push({ checkpoint: phase, status: 'PASS', sameActivity: true, sameResult: true, persistedOriginPlanResult: true });

      phase = screenName + ':account-B-denied';
      const privateEndpoints = ['/api/memorias?historico=1&id=' + memory.id, '/api/ideias?id=' + ideaId, '/api/ideias?decisions=1&id=' + ideaId,
        '/api/atividades/' + activityId, '/api/atividades/' + activityId + '/planejamento', '/api/atividades/' + activityId + '/registro'];
      for (const endpoint of privateEndpoints) {
        const denied = await pageB.request.get(origin + endpoint, { maxRedirects: 0 });
        expect(denied.status()).toBe(404);
        const body = await denied.text();
        expect(body).not.toContain(excerpt);expect(body).not.toContain(resultText);expect(body).not.toContain(reviewed);
      }
      const deniedWrite = await pageB.request.post(origin + '/api/atividades/' + activityId + '/registro', { headers: { origin }, data: {
        pedido_id: randomUUID(), versao_esperada: 1, data_realizacao: localDay, descricao_factual: 'Tentativa sintética de B que deve ser negada.', origem_informacao: 'Conta sintética B.',
      } });
      expect(deniedWrite.status()).toBe(404);
      await pageB.goto(origin + '/dashboard/pessoa-fisica');
      await expect(pageB.getByText(activityTitle, { exact: true })).toHaveCount(0);
      await pageB.goto(origin + '/dashboard/atividade/' + activityId + '#acompanhamento');
      for (const privateText of [activityTitle, excerpt, resultText]) await expect(pageB.getByText(privateText, { exact: false })).toHaveCount(0);
      observations.push({ checkpoint: phase, status: 'PASS', deniedReads: privateEndpoints.length, deniedWrite: true, uiDenied: true });

      phase = screenName + ':desktop-mobile-navigation';
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
      const sections = page.getByRole('navigation', { name: 'Seções do acompanhamento' });
      for (const href of await sections.getByRole('link').evaluateAll(links => links.map(link => link.getAttribute('href')))) {
        expect(href).toMatch(/^#/);await expect(page.locator(href)).toHaveCount(1);
      }
      await sections.getByRole('link', { name: 'Realização', exact: true }).focus();
      await page.keyboard.press('Enter');
      await expect(page).toHaveURL(origin + '/dashboard/atividade/' + activityId + '#realizacao-atividade');
      await expect(page.getByRole('region', { name: 'Registro privado', exact: true })).toBeVisible();
      await testInfo.attach('mz-prod-01-' + screenName, { body: await page.screenshot({ fullPage: true }), contentType: 'image/png' });
      observations.push({ checkpoint: phase, status: 'PASS', horizontalOverflow: false, keyboardActivation: true, viewport: screenName });

      phase = screenName + ':idea-erasure-with-activity-preserved';
      const removed = await page.request.post(origin + '/api/ideias', { headers: { origin }, data: { action: 'delete', id: ideaId, confirmDelete: true } });
      expect(removed.status()).toBe(200);
      await page.reload();
      await expect(page.getByRole('region', { name: 'Ideia na origem da atividade' })).toHaveCount(0);
      await expect(page.getByRole('region', { name: 'Decisões na origem da atividade' })).toHaveCount(0);
      await expect(page.getByRole('region', { name: 'Registro privado', exact: true })).toContainText(resultText);
      await expect(page.getByLabel('Descrição do recurso', { exact: true })).toHaveValue('Materiais sintéticos próprios');
      const erased = await db.query("select justificativa_restrita::jsonb ? 'origin_snapshot' as has_snapshot from public.eventos_editoriais where objeto_tipo='atividade' and objeto_id=$1 and acao='atividade_criada_de_ideia'", [activityId]);
      expect(erased.rows).toEqual([{ has_snapshot: false }]);
      expect((await page.request.get(origin + '/api/ideias?id=' + ideaId)).status()).toBe(404);
      expect((await page.request.get(origin + '/api/memorias?historico=1&id=' + memory.id)).status()).toBe(200);
      expect(external).toEqual([]);expect(pageErrors).toEqual([]);
      observations.push({ checkpoint: phase, status: 'PASS', originErased: true, activityPlanResultRetained: true, automaticPublication: false });
      await contextA.close(); contexts.delete(contextA);
      await contextB.close(); contexts.delete(contextB);
    }
    state = 'PASS';
  } catch {
    observations.push({ checkpoint: phase, status: state === 'BLOCKED' ? 'BLOCKED' : 'FAIL', category: 'assertion-or-runtime' });
    if (state === 'FAIL' && observations.length > 1) state = 'PARTIAL';
    throw new Error('MZ-PROD-01 interrompido na etapa ' + phase + '; consulte o recibo sanitizado.');
  } finally {
    for (const context of contexts) await context.close().catch(() => {});
    await db?.end().catch(() => {});
    await testInfo.attach('mz-prod-01-observacoes-sanitizadas', { body: JSON.stringify({ state, phase, observations, syntheticUsersCreated: fixtureIds.length,
      cleanup: 'NOT_RUN: fixtures e recursos próprios preservados para inspeção; nenhuma limpeza automática.', intelligence: 'recuperação documental e revisão humana manual', simulatedInference: 'NOT_RUN', realInference: 'NOT_RUN', humanUtility: 'NOT_RUN' }, null, 2), contentType: 'application/json' });
  }
});
