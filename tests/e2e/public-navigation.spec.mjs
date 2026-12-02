import {test,expect} from '@playwright/test';

test('cadastro → Encontros informa a navegação enquanto aguarda o conteúdo público',async({page})=>{
 await page.goto('/cadastro');
 await expect(page.getByRole('heading',{name:/Acesso controlado|Crie seu acesso/})).toBeVisible();
 // Modela uma resposta lenta: a navegação precisa produzir consequência visível antes dos dados.
 await page.route('**/encontros*',async route=>{
  await new Promise(resolve=>setTimeout(resolve,3000));
  await route.continue();
 });
 await page.getByRole('navigation',{name:'Navegação principal'}).getByRole('link',{name:'Encontros',exact:true}).click();
 await expect(page.getByRole('status').filter({hasText:'Carregando conteúdo'})).toBeVisible({timeout:1500});
 await expect(page.getByRole('heading',{name:'Descobrir compatibilidades'})).toBeVisible();
 expect(new URL(page.url()).pathname).toBe('/encontros');
});

test('Explorar permanece acessível no cabeçalho mobile antes de entrar',async({page})=>{
 await page.setViewportSize({width:390,height:844});
 await page.goto('/cadastro');
 await expect(page.getByRole('navigation',{name:'Navegação principal'}).getByRole('link',{name:'Explorar',exact:true})).toBeVisible({timeout:1500});
});

test('Ver atividades publicadas alcança a seção mesmo depois do carregamento',async({page})=>{
 await page.goto('/cadastro');
 await page.getByRole('link',{name:'Ver atividades publicadas',exact:true}).click();
 await expect(page).toHaveURL(/\/#atividades-publicas$/);
 const heading=page.locator('#atividades-publicas');
 await expect(heading).toHaveText('Encontre seu próximo encontro.');
 await expect(heading).toBeInViewport({ratio:1,timeout:1500});
 await expect.poll(()=>heading.evaluate(element=>element.getBoundingClientRect().top),{timeout:1500}).toBeLessThan(250);
});

test('âncora pública mobile mantém o título abaixo do cabeçalho',async({page})=>{
 await page.setViewportSize({width:390,height:844});
 await page.goto('/cadastro');
 await page.getByRole('link',{name:'Ver atividades publicadas',exact:true}).click();
 await expect(page.locator('#atividades-publicas')).toHaveText('Encontre seu próximo encontro.');
 await expect.poll(async()=>{
  const target=await page.locator('#atividades-publicas').boundingBox();
  const header=await page.locator('.app-header').boundingBox();
  return target&&header?target.y-(header.y+header.height):-1;
 },{timeout:2000}).toBeGreaterThanOrEqual(0);
});

test('atalho da própria homepage mobile mantém a seção descoberta visível',async({page})=>{
 await page.setViewportSize({width:390,height:844});
 await page.goto('/');
 await page.addStyleTag({content:'html{scroll-behavior:auto!important}'});
 await page.locator('a.hero-publish[href="#atividades-publicas"]').click();
 await expect(page.locator('#atividades-publicas')).toBeInViewport({ratio:1});
 await expect.poll(async()=>{
  const target=await page.locator('#atividades-publicas').boundingBox();
  const header=await page.locator('.app-header').boundingBox();
  return target&&header?target.y-(header.y+header.height):-1;
 },{timeout:2000}).toBeGreaterThanOrEqual(0);
});
