// @vitest-environment jsdom
import {afterEach, expect, it, vi} from 'vitest';
import {cleanup, render, screen, within} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
vi.mock('server-only',()=>({}));
import {MvpRealizationView} from '../../src/components/MvpRealizationView';
import snapshot from '../../src/lib/mvp-01.snapshot.json';
afterEach(cleanup);
it('permite reconhecer objetivo, decisão do recorte, bloqueio e ação possível sem abrir documentos',()=>{
 render(<MvpRealizationView snapshot={snapshot}/>);
 expect(screen.getByRole('heading',{level:1,name:'Realização do MVP-01'})).toBeTruthy();
 expect(screen.getByText(snapshot.objective.text)).toBeTruthy();
 expect(screen.getByRole('heading',{name:'Decisão humana deste recorte'})).toBeTruthy();
 expect(screen.getByText(snapshot.decision.text)).toBeTruthy();
 expect(screen.getByText(/atualização manual/i)).toBeTruthy();
 expect(screen.getByText(/não confirma a última decisão global/i)).toBeTruthy();
 expect(screen.getByText('DOG-E02 permanece bloqueado')).toBeTruthy();
 expect(screen.getByText('Revisar esta projeção e suas fontes')).toBeTruthy();
 expect(screen.getByText(/autorização humana necessária/i)).toBeTruthy();
 expect(screen.queryByRole('button')).toBeNull();
 expect(document.querySelector('form, iframe, canvas, input')).toBeNull();
});
it('separa seis frentes e seis dimensões; teste aprovado não significa main integrada ou aceite',()=>{
 render(<MvpRealizationView snapshot={snapshot}/>);
 expect(snapshot.fronts).toHaveLength(6);
 for(const front of snapshot.fronts){
  const region=screen.getByRole('region',{name:front.title});
  for(const name of ['Preparação','Execução','Verificação técnica','Integração na main','Aceite humano','Resultado em uso'])expect(within(region).getByText(name,{selector:"dt"})).toBeTruthy();
 }
 const memory=screen.getByRole('region',{name:'Memória e continuidade'});
 expect(memory.textContent).toContain('Draft');
 expect(memory.textContent).toContain('Pendente');
});
it('oculta afirmações sem fonte e não inventa autoria ou data para decisão desconhecida',()=>{
 const changed=structuredClone(snapshot);changed.decision.sources=['ausente'];changed.fronts[0].states[2].sources=[];
 render(<MvpRealizationView snapshot={changed}/>);
 expect(screen.queryByText(changed.decision.text)).toBeNull();
 expect(screen.queryByText(changed.fronts[0].states[2].detail)).toBeNull();
 expect(screen.getAllByText(/não confirmado/i).length).toBeGreaterThan(1);
});
it('não aceita evidência técnica como prova de integração, aceite ou resultado humano',()=>{
 const changed=structuredClone(snapshot);
 for(const dimension of ['main','human','usage']){
  const state=changed.fronts[0].states.find(s=>s.dimension===dimension)!;
  state.status='verificado';state.sources=['branding'];
 }
 render(<MvpRealizationView snapshot={changed}/>);
 expect(within(screen.getByRole('region',{name:changed.fronts[0].title})).getAllByText('Não confirmado')).toHaveLength(3);
});
it('expõe detalhes por controle nativo de teclado e fontes em texto, sem rede ou gravação automática',async()=>{
 const fetchSpy=vi.spyOn(globalThis,'fetch');
 const {container}=render(<MvpRealizationView snapshot={snapshot}/>);
 const user=userEvent.setup();const summary=container.querySelector('summary')!;
 summary.focus();expect(document.activeElement).toBe(summary);
 await user.keyboard('{Enter}'); // DOM focus/semantics only; real keyboard activation requires browser QA.
 await user.click(summary);expect(summary.parentElement?.hasAttribute('open')).toBe(true);
 await user.click(summary);expect(summary.parentElement?.hasAttribute('open')).toBe(false);
 expect(container.querySelectorAll('details').length).toBeGreaterThan(6);
 expect(container.querySelector('a[href="#fontes"]')).toBeTruthy();
 expect(screen.getByText(snapshot.sources[0].sha256)).toBeTruthy();
 expect(fetchSpy).not.toHaveBeenCalled();
 expect(container.querySelector('script,img,video')).toBeNull();
});
