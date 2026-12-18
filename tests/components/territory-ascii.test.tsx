// @vitest-environment jsdom
import {afterEach,expect,it,vi} from 'vitest';
import {cleanup,fireEvent,render,screen,within} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {TerritoryAscii} from '../../src/components/TerritoryAscii';
import scene from '../../src/lib/territory/ascii-public-scene.json';
afterEach(()=>{cleanup();vi.restoreAllMocks();vi.unstubAllGlobals();});
it('renderiza os caracteres reais da paisagem, com cores e regiões preservadas',()=>{
 const {container}=render(<TerritoryAscii/>);
 const art=container.querySelector('[data-territory-art]')!;
 expect(art.textContent).toBe(scene.lines.join('\n'));
 expect(createHash('sha256').update(art.textContent!).digest('hex')).toBe(scene.provenance.landscapeTextSha256);
 expect(scene.width).toBe(192);expect(scene.height).toBe(82);
 expect(scene.lines.every(row=>row.length===192)).toBe(true);
 expect(scene.colors).toHaveLength(192*82);expect(scene.regionCells).toHaveLength(192*82);
 expect(createHash('sha256').update(JSON.stringify(scene.colors)).digest('hex')).toBe('d79786416ec892856fd89c08888c9019e24193e9a640b3726333ab3ebcbff035');
 expect(createHash('sha256').update(JSON.stringify(scene.regionCells)).digest('hex')).toBe('4d3ffd6c77c605a9f9b15697b164f6d66d215941c9a79d3e801c77cfb844cfaf');
 for(const id of ['cristo','ponte','igreja','praca','rio'])expect(art.querySelector(`[data-region="${id}"]`)).not.toBeNull();
 expect(container.querySelector('iframe,img,canvas')).toBeNull();
 expect(art.getAttribute('aria-hidden')).toBe('true');
});
it('conserva a revisão original e uma seleção pública sem cenário sintético nem memórias',()=>{
 expect(scene.provenance.commit).toBe('65bb44327aafb79052bbb4f15f7255b1bd13918e');
 expect(scene.provenance.sourceSha256).toBe('72c15dfdd692e66bbc4394feb75878e1e2f91f421add62e0033fcdc52a77fed0');
 expect(scene.records.map(r=>r.id)).toEqual(['cristo','ponte','igreja','praca','rio']);
 expect(scene.sources.some(s=>s.id==='Q01')).toBe(false);
 for(const record of scene.records)for(const id of record.source_ids)expect(scene.sources.some(s=>s.id===id)).toBe(true);
 expect(JSON.stringify(scene)).not.toMatch(/fixture|auth_user_id|subjectId|access_token|private_key|101\.041/);
 render(<TerritoryAscii/>);
 expect(screen.getByText(/Não representa usuários, oportunidades ou memórias recuperadas/)).toBeTruthy();
 expect(screen.getByRole('link',{name:/Revisão original/}).getAttribute('href')).toContain(scene.provenance.commit);
});
it('seleção e fontes funcionam por teclado sem chamadas de rede ou gravação',async()=>{
 const fetch=vi.fn(()=>{throw Error('NETWORK_FORBIDDEN');});vi.stubGlobal('fetch',fetch);
 const write=vi.spyOn(Storage.prototype,'setItem');
 render(<TerritoryAscii/>);const user=userEvent.setup();
 const bridge=screen.getByRole('button',{name:'Ponte'});bridge.focus();await user.keyboard('{Enter}');
 expect(bridge.getAttribute('aria-pressed')).toBe('true');
 const panel=screen.getByRole('region',{name:'Contexto do marco selecionado'});
 expect(within(panel).getByText(/descritivo de setor do Censo 2022/)).toBeTruthy();
 expect(within(panel).getByRole('link',{name:/IBGE Censo 2022/}).getAttribute('href')).toMatch(/^https:\/\/geoftp\.ibge\.gov\.br\//);
 const square=screen.getByRole('button',{name:'Praça'});fireEvent.click(square);
 expect(within(panel).getByText('Visão artística')).toBeTruthy();
 expect(bridge.getAttribute('aria-pressed')).toBe('false');
 expect(fetch).not.toHaveBeenCalled();expect(write).not.toHaveBeenCalled();
});
it('oferece alternativa textual, ampliação reversível e limites da fotografia',()=>{
 const {container}=render(<TerritoryAscii/>);
 expect(screen.getByText(/Morro do Castelo, ponte, igreja, praça e Rio Muriaé/)).toBeTruthy();
 const zoom=screen.getByRole('button',{name:'Ampliar paisagem'});fireEvent.click(zoom);
 expect(zoom.getAttribute('aria-pressed')).toBe('true');
 expect(container.querySelector('[data-ascii-viewport]')?.getAttribute('data-expanded')).toBe('true');
 fireEvent.click(zoom);expect(zoom.getAttribute('aria-pressed')).toBe('false');
 expect(screen.getByText(/autorização declarada pelo fundador/)).toBeTruthy();
 expect(screen.getByText(/não é um mapa georreferenciado/)).toBeTruthy();
 expect(screen.getAllByRole('button')).toHaveLength(6);
});
it('mantém estilos isolados, adaptação móvel e preferência de movimento reduzido',()=>{
 const css=readFileSync('src/components/TerritoryAscii.module.css','utf8');
 expect(css).toContain('prefers-reduced-motion: reduce');
 expect(css).toContain('focus-visible');expect(css).toContain('container-type: inline-size');
 expect(css).toContain('overflow-x: auto');expect(css).toContain('@media');
 expect(css).not.toMatch(/@import|url\(|(?:^|\})\s*(?:body|html|:root)\b/);
});
it('não depende da peça visual para preservar os links e serviços do percurso principal',()=>{
 const page=readFileSync('src/app/page.tsx','utf8');
 expect(page).toContain('<TerritoryAscii variant="hero"/>');
 expect(page).toContain('<PortfolioFeature');expect(page).toContain('<MemoryEditorial');
 const source=readFileSync('src/components/TerritoryAscii.tsx','utf8');
 expect(source).not.toMatch(/\bfetch\s*\(|localStorage|sessionStorage|dangerouslySetInnerHTML|\.server|supabase/);
});

it('variante hero mantém a arte exata e revela contexto após escolha humana',()=>{
 const {container}=render(<TerritoryAscii variant="hero"/>);
 expect(container.querySelector('[data-territory-art]')?.textContent).toBe(scene.lines.join('\n'));
 const details=container.querySelector('[data-territory-context]') as HTMLDetailsElement;
 expect(details).not.toBeNull();expect(details.open).toBe(false);
 fireEvent.click(screen.getByRole('button',{name:'Ponte'}));expect(details.open).toBe(true);
 expect(screen.getByRole('region',{name:'Contexto do marco selecionado'}).textContent).toContain('Censo 2022');
 fireEvent.click(screen.getByRole('button',{name:'Praça'}));
 expect(screen.getByRole('region',{name:'Contexto do marco selecionado'}).textContent).toContain('Visão artística');
 expect(screen.getByRole('link',{name:/Revisão original/}).getAttribute('href')).toContain(scene.provenance.commit);
});
