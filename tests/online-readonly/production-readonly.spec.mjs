import { test as base, devices, expect } from '@playwright/test';

function safePath(raw) {
  try {
    return new URL(raw).pathname
      .replace(/\/perfil\/[^/]+/g, '/perfil/[subject]')
      .replace(/\/atividades?\/[^/]+(?=\/|$)/g, '/atividade/[id]')
      .replace(/\/[0-9a-f]{8}-[0-9a-f-]{27,}/ig, '/[id]');
  } catch {
    return '[path]';
  }
}

const test = base.extend({
  readOnlyMonitor: [async ({ context, page }, use) => {
    const blockedWrites = [];
    const consoleErrors = [];
    const serverErrors = [];

    await context.route('**/*', async (route) => {
      const request = route.request();
      if (request.method() !== 'GET' && request.method() !== 'HEAD') {
        blockedWrites.push(`${request.method()} ${safePath(request.url())}`);
        await route.abort();
        return;
      }
      await route.continue();
    });

    page.on('console', (message) => {
      if (message.type() === 'error') consoleErrors.push('browser console error');
    });
    page.on('pageerror', (error) => {
      consoleErrors.push(`page error: ${error.name || 'Error'}`);
    });
    page.on('response', (response) => {
      const request = response.request();
      if (response.status() >= 500 && ['document', 'fetch', 'xhr'].includes(request.resourceType())) {
        serverErrors.push(`${response.status()} ${safePath(response.url())}`);
      }
    });
    page.on('requestfailed', (request) => {
      const reason = request.failure()?.errorText || 'request failed';
      if (!reason.includes('ERR_ABORTED') && ['document', 'fetch', 'xhr'].includes(request.resourceType())) {
        serverErrors.push(`${reason.split(':')[0]} ${safePath(request.url())}`);
      }
    });

    await use({ blockedWrites, consoleErrors, serverErrors });

    expect(blockedWrites, 'the public-site gate must not issue writes').toEqual([]);
    expect(consoleErrors, 'the visited route must not emit browser errors').toEqual([]);
    expect(serverErrors, 'the visited route must not return server errors').toEqual([]);
  }, { auto: true }],
});

const email = (page) => page.locator('input[type="email"]');
const password = (page) => page.locator('input[type="password"]');

test('visitante: home apresenta proposta e caminhos públicos', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: /Registre o que você sabe fazer\..*Encontre o que precisa\./i })).toBeVisible();
  await expect(page.locator('a[href="/encontros"]').first()).toBeVisible();
  await expect(page.locator('a[href="/cadastro"]').first()).toBeVisible();
  await expect(page.locator('a[href="/login"]').first()).toBeVisible();
});

test('visitante: link Encontros abre a jornada pública', async ({ page }) => {
  await page.goto('/');
  // The public page hydrates before this client-side link is interactive.
  await page.waitForTimeout(3000);
  await page.getByRole('link', { name: 'Encontros', exact: true }).click();
  await expect(page).toHaveURL(/\/encontros$/);
  await expect(page.getByRole('heading', { name: 'Descobrir compatibilidades' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Pedidos de ajuda em atividades' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Compatibilidades encontradas' })).toBeVisible();
});

test('visitante: login mostra formulário sem autenticar', async ({ page }) => {
  await page.goto('/login');
  await expect(page.getByRole('heading', { name: 'Entre na sua conta' })).toBeVisible();
  await expect(email(page)).toHaveCount(1);
  await expect(password(page)).toHaveCount(1);
});

test('visitante: cadastro PF mantém acesso controlado sem formulário aberto', async ({ page }) => {
  await page.goto('/cadastro');
  await expect(page.getByRole('heading', { name: 'Acesso controlado para pessoa física' })).toBeVisible();
  await expect(page.getByText('A criação de contas no beta é controlada.', { exact: false })).toBeVisible();
  await expect(email(page)).toHaveCount(0);
  await expect(password(page)).toHaveCount(0);
  await expect(page.getByRole('link', { name: 'Entrar na minha conta', exact: true })).toHaveAttribute('href', '/login');
  await expect(page.getByRole('link', { name: 'Explorar encontros e oportunidades', exact: true })).toHaveAttribute('href', '/encontros');
});

test('visitante: cadastro organizacional mantém acesso controlado sem formulário aberto', async ({ page }) => {
  await page.goto('/cadastro/organizacao');
  await expect(page.getByRole('heading', { name: 'Acesso controlado para organizações' })).toBeVisible();
  await expect(page.getByText('A criação de contas no beta é controlada.', { exact: false })).toBeVisible();
  await expect(email(page)).toHaveCount(0);
  await expect(password(page)).toHaveCount(0);
  await expect(page.getByRole('link', { name: 'Entrar na minha conta', exact: true })).toHaveAttribute('href', '/login');
  await expect(page.getByRole('link', { name: 'Explorar perfis e atividades', exact: true })).toHaveAttribute('href', '/encontros');
});

test('visitante: recuperação de acesso oferece formulário de e-mail', async ({ page }) => {
  await page.goto('/recuperar-acesso');
  await expect(page.getByRole('heading', { name: 'Recupere seu acesso' })).toBeVisible();
  await expect(email(page)).toHaveCount(1);
  await expect(password(page)).toHaveCount(0);
});

test('visitante anônimo: dashboard PF redireciona para login', async ({ page }) => {
  await page.goto('/dashboard/pessoa-fisica');
  await expect(page).toHaveURL(/\/login(?:\?.*)?$/);
  await expect(page.getByRole('heading', { name: 'Entre na sua conta' })).toBeVisible();
});

test('visitante: atividades públicas mostra listagem ou estado vazio explícito', async ({ page }) => {
  await page.goto('/atividades');
  await expect(page.getByRole('heading', { name: 'Atividades publicadas' })).toBeVisible();
  const detailPaths = await page.locator('main a[href]').evaluateAll((links) => links
    .map((link) => new URL(link.href).pathname)
    .filter((path) => /^\/atividade\/[^/]+\/?$/.test(path)));
  if (detailPaths.length === 0) {
    await expect(page.getByText('Nenhuma atividade publicada disponível.')).toBeVisible();
    test.info().annotations.push({
      type: 'production-data',
      description: 'No public activity is currently available; details cannot be exercised without published data.',
    });
  } else {
    await expect(page.locator(`main a[href="${detailPaths[0]}"]`).first()).toBeVisible();
  }
});

test('visitante: detalhe de atividade pública, quando houver atividade publicada', async ({ page }) => {
  await page.goto('/atividades');
  await expect(page.getByRole('heading', { name: 'Atividades publicadas' })).toBeVisible();
  const detailPaths = await page.locator('main a[href]').evaluateAll((links) => links
    .map((link) => new URL(link.href).pathname)
    .filter((path) => /^\/atividade\/[^/]+\/?$/.test(path)));
  test.skip(detailPaths.length === 0, 'Production has no public activities; a detail page cannot be reached without data.');
  await page.locator(`main a[href="${detailPaths[0]}"]`).first().click();
  await expect(page).toHaveURL(/\/atividade\/[^/]+\/?$/);
  await expect(page.locator('main h1').filter({ hasNotText: 'Carregando conteúdo' }).first()).toBeVisible();
});

test.describe('visitante em viewport móvel', () => {
  const { viewport, deviceScaleFactor, hasTouch, isMobile, userAgent } = devices['iPhone 13'];
  test.use({ viewport, deviceScaleFactor, hasTouch, isMobile, userAgent, serviceWorkers: 'block' });

  test('abre a biblioteca pelo menu e encontra o login quando tenta acessar área privada', async ({ page }) => {
    async function fitsViewport() {
      await expect.poll(() => page.evaluate(() =>
        document.documentElement.scrollWidth - document.documentElement.clientWidth,
      )).toBeLessThanOrEqual(1);
    }

    await page.goto('/');
    const nav = page.getByRole('navigation', { name: 'Navegação principal' });
    await expect(nav).toBeVisible();
    await fitsViewport();
    await nav.getByRole('link', { name: 'Biblioteca de Ações' }).click();
    await expect(page).toHaveURL(/\/biblioteca-acoes$/);
    await expect(page.getByRole('heading', { name: 'Biblioteca de Ações', exact: true })).toBeVisible();
    await fitsViewport();

    await page.goto('/meu-espaco/capacidades');
    await expect(page).toHaveURL(/\/login(?:\?.*)?$/);
    await expect(page.getByRole('heading', { name: 'Entre na sua conta' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Entrar', exact: true })).toBeVisible();
    await fitsViewport();
  });
});

// Checagens de cadastro e login em produção terminam nos formulários públicos.
