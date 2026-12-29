// @vitest-environment jsdom
import {afterEach,expect,it} from 'vitest';
import {cleanup,fireEvent,render,screen} from '@testing-library/react';
import sharp from 'sharp';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {TerritoryAscii} from '../../src/components/TerritoryAscii';
import scene from '../../src/lib/territory/ascii-public-scene.json';
afterEach(cleanup);
it('a home apresenta a paisagem detalhada aprovada, identificada como ilustração e não como dados vivos',()=>{
 render(<TerritoryAscii variant="hero"/>);
 const image=screen.getByRole('img',{name:/Ilustração territorial aprovada/});
 expect(image.getAttribute('src')).toBe('/branding/digitap-approved-territory.png');
 expect(screen.getByText(/Não é cartografia nem visualização de dados em tempo real/)).toBeTruthy();
});
it('conserva a matriz real em exploração explícita, sem reutilizar a composição rejeitada como imagem principal',()=>{
 const {container}=render(<TerritoryAscii variant="hero"/>);
 const matrix=container.querySelector('details[data-original-ascii]') as HTMLDetailsElement;
 expect(matrix).not.toBeNull();expect(matrix.open).toBe(false);
 expect(matrix.querySelector('[data-territory-art]')?.textContent).toBe(scene.lines.join('\n'));
 expect(container.querySelector('[data-approved-territory] [data-territory-art]')).toBeNull();
});
it('amplia a ilustração principal e retorna; os cinco marcos continuam selecionáveis',()=>{
 const {container}=render(<TerritoryAscii variant="hero"/>);
 const zoom=screen.getByRole('button',{name:'Ampliar paisagem'});fireEvent.click(zoom);
 expect(container.querySelector('[data-approved-territory] [data-expanded="true"]')).not.toBeNull();
 expect(screen.getByRole('region',{name:'Paisagem ampliada, com rolagem horizontal'})).toBeTruthy();
 fireEvent.click(zoom);expect(zoom.getAttribute('aria-pressed')).toBe('false');
 for(const name of ['Cristo','Ponte','Igreja','Praça','Rio']){const b=screen.getByRole('button',{name});fireEvent.click(b);expect(b.getAttribute('aria-pressed')).toBe('true');}
});
it('o derivado é um recorte RGB fiel da referência 03, sem gerar outra paisagem ou copiar o mockup inteiro',async()=>{
 const {data,info}=await sharp('public/branding/digitap-approved-territory.png').removeAlpha().raw().toBuffer({resolveWithObject:true});
 expect([info.width,info.height]).toEqual([662,314]);
 expect(createHash('sha256').update(data).digest('hex')).toBe('5dbfb7790fdaac98e4452ab7934e4e0d4ab859cf36dee31c2c8f9f89f360b954');
});
it('começa na paisagem inteira e aprofunda Cristo/Rio sem inventar dados ou perder o retorno ao macro',()=>{
 const {container}=render(<TerritoryAscii variant="hero"/>);
 const surface=container.querySelector('[data-approved-territory]')!;
 expect(surface.getAttribute('data-view')).toBe('macro');
 fireEvent.click(screen.getByRole('button',{name:'Cristo — história e patrimônio'}));
 expect(surface.getAttribute('data-view')).toBe('cristo');
 expect(screen.getByRole('region',{name:'Aprofundamento conceitual'}).textContent).toContain('investimentos públicos');
 expect(screen.getByRole('region',{name:'Aprofundamento conceitual'}).textContent).toContain('ainda não reunidos');
 fireEvent.click(screen.getByRole('button',{name:'Rio Muriaé — águas e ambiente'}));
 expect(surface.getAttribute('data-view')).toBe('rio');
 expect(screen.getByRole('region',{name:'Aprofundamento conceitual'}).textContent).toContain('enchentes');
 expect(screen.getByRole('button',{name:'Rio'})).toBeTruthy();
 fireEvent.click(screen.getByRole('button',{name:'Paisagem inteira'}));
 expect(surface.getAttribute('data-view')).toBe('macro');
 expect(screen.queryByRole('region',{name:'Aprofundamento conceitual'})).toBeNull();
});
it('a composição larga dá ao território a largura da superfície, em vez de confiná-lo à coluna lateral',()=>{
 const css=readFileSync('src/components/HomeMultimedia.module.css','utf8');
 expect(css).toContain('grid-template-areas: "intro intro" "intentions intentions" "territory territory" "guidance guidance"');
});
