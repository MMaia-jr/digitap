// @vitest-environment jsdom
import {afterEach,expect,it,vi} from 'vitest';
import {cleanup,fireEvent,render,screen} from '@testing-library/react';
vi.mock('../../src/components/NativeTerritoryMap',()=>({NativeTerritoryMap:()=>null}));
import {TerritoryExplorer} from '../../src/components/TerritoryExplorer';
afterEach(()=>{cleanup();localStorage.clear();});
it('exposes four real navigation choices and reading sources',()=>{render(<TerritoryExplorer/>);expect(screen.getByRole('heading',{name:'Um território de possibilidades'})).toBeTruthy();for(const name of ['Marcos','MÃE','A Praça','DigItap'])expect(screen.getByRole('button',{name:new RegExp('^'+name+' ')})).toBeTruthy();expect(screen.getByRole('link',{name:'Ver fonte original'})).toBeTruthy();});
it('switches space and consults the official flood source without claiming alerts',()=>{render(<TerritoryExplorer/>);fireEvent.click(screen.getByRole('button',{name:/^MÃE / }));expect(screen.getByRole('heading',{name:'Memória, água e território'})).toBeTruthy();expect(screen.getByRole('button',{name:/Carta de suscetibilidade/})).toBeTruthy();});
it('persists a reading only after the explicit save action',()=>{render(<TerritoryExplorer/>);expect(localStorage.length).toBe(0);fireEvent.click(screen.getByRole('button',{name:'Guardar leitura'}));expect(localStorage.getItem('digitap.mapa01.readings.v1')).toBeTruthy();});

it('includes the visible collection label in its accessible name',()=>{render(<TerritoryExplorer/>);const b=screen.getByRole('button',{name:/Marcos.*Conhecimento em construção.*7 leituras de referência/});expect(b.getAttribute('aria-label')).toBeNull();});
