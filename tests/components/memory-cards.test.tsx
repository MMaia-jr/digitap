// @vitest-environment jsdom
import {expect,it,vi} from 'vitest';
import {render,screen} from '@testing-library/react';
import {MemoryCards} from '../../src/components/MemoryCards';
vi.mock('server-only',()=>({}));
it('experiência histórica mantém precisão, curadoria e autoria original da fonte',()=>{
 render(<MemoryCards entries={[{id:'r',version:2,subjectId:'p',publisherName:'Curador sintético',title:'Participação na experiência',text:'Uma memória situada, não uma certificação.',kind:'experiencia',qualification:'Autorrelato',start:'2013',end:'2015',precision:'anos aproximados',sources:[{title:'Obra pública de referência',author:'Autora da obra',nature:'artigo',date:'2021',url:'https://www.w3.org/TR/prov-overview/',license:null,pages:'446–451'}],limits:'Cargo não confirmado.',public:true,createdAt:'2026-11-27T12:00:00Z',projectIds:['ctx'],projects:[{id:'ctx',title:'Outra trajetória'}]}]}/>);
 expect(screen.getByText(/2013.*2015.*anos aproximados/)).toBeTruthy();
 expect(screen.getByText(/Curadoria.*Curador sintético/)).toBeTruthy();
 expect(screen.getByText(/Autora da obra/)).toBeTruthy();
 expect(screen.getByRole('link',{name:'Ler memória e fontes'}).getAttribute('href')).toBe('/memoria/r');
 expect(screen.getByRole('link',{name:'Outra trajetória'}).getAttribute('href')).toBe('/iniciativa/ctx');
 expect(screen.getByText(/Cargo não confirmado/)).toBeTruthy();
});
