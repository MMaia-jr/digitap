// @vitest-environment jsdom
import {afterEach,expect,it} from 'vitest';
import {cleanup,render,screen} from '@testing-library/react';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import sharp from 'sharp';
import postcss from 'postcss';
import {DigItapLogo} from '../../src/components/DigItapLogo';
afterEach(cleanup);
it('usa a variante horizontal aprovada como imagem local, com assinatura acessível',()=>{
 const {container}=render(<DigItapLogo/>);
 const logo=screen.getByRole('img',{name:'DigItap — do território para o mundo'});
 expect(logo.getAttribute('src')).toBe('/branding/digitap-horizontal-approved.png');
 expect(logo.getAttribute('width')).toBe('481');expect(logo.getAttribute('height')).toBe('184');
 expect(container.querySelector('svg')).toBeNull();
 expect(container.textContent).not.toContain('Tecnologia que cria raízes');
});
it('preserva cada pixel RGB do recorte autorizado, sem redesenho, escala ou remoção de fundo',async()=>{
 const {data,info}=await sharp('public/branding/digitap-horizontal-approved.png').removeAlpha().raw().toBuffer({resolveWithObject:true});
 expect([info.width,info.height,info.channels]).toEqual([481,184,3]);
 expect(createHash('sha256').update(data).digest('hex')).toBe('0eed7e3172e2007613b09337c7869e117c07932929371f3431d5f8258569eb27');
});
it('mantém a paisagem real e a visão A; a home não repete uma segunda logo monumental',()=>{
 const baseline=JSON.parse(readFileSync('tests/fixtures/branding-preservation.json','utf8'));
 for(const file of Object.keys(baseline.approvedBrand)){
  const revised=['src/components/TerritoryAscii.tsx','src/components/TerritoryAscii.module.css'].includes(file);
  const preserved=revised?'tests/fixtures/branding-preimages/'+file.split('/').at(-1)+(file.endsWith('.tsx')?'.txt':''):file;
  expect(createHash('sha256').update(readFileSync(preserved)).digest('hex')).toBe(baseline.approvedBrand[file]);
 }
 const home=readFileSync('src/app/page.tsx','utf8');
 expect(home).not.toContain('<DigItapLogo');expect(home).toContain('Do território para o mundo');
 expect(home).toContain('<TerritoryAscii variant="hero"/>');
});
it('a assinatura pequena mantém contraste sobre o papel branco na impressão',()=>{
 const css=postcss.parse(readFileSync('src/components/HomeMultimedia.module.css','utf8'));
 const theme=postcss.parse(readFileSync('src/app/product-system.css','utf8'));
 const printTokens=new Map<string,string>();
 theme.walkAtRules('media',a=>{if(a.params==='print')a.walkDecls(d=>{if(d.prop.startsWith('--'))printTokens.set(d.prop,d.value);});});
 let color='';css.walkRules(r=>{if(r.selector==='.signature')r.walkDecls('color',d=>{color=d.value;});});
 if(color.startsWith('var('))color=printTokens.get(color.slice(4,-1))!;
 const rgb=[0,2,4].map(i=>parseInt(color.slice(1+i,3+i),16)/255).map(n=>n<=.04045?n/12.92:((n+.055)/1.055)**2.4);
 const luminance=rgb[0]*.2126+rgb[1]*.7152+rgb[2]*.0722;
 expect(1.05/(luminance+.05)).toBeGreaterThanOrEqual(4.5);
});
