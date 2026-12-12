// @vitest-environment jsdom
import {afterEach,expect,it,vi} from 'vitest';
import {cleanup,fireEvent,render,screen,within} from '@testing-library/react';
import {MemoryImport} from '../../src/components/MemoryImport';
import {contributionFixture,roundSubject,questionSource} from '../fixtures/intelligence-round.synthetic';
afterEach(()=>{cleanup();vi.unstubAllGlobals();});
it.each(['chatgpt','codex','kimi'] as const)('prévia identifica %s e fonte/localizador antes da autorização, sem chamada automática',agent=>{
 const transport=vi.fn();vi.stubGlobal('fetch',transport);const fixture=contributionFixture(agent);
 render(<MemoryImport subjectId={roundSubject} onImported={()=>{}}/>);
 fireEvent.change(screen.getByLabelText('Resposta da sua IA'),{target:{value:JSON.stringify(fixture)}});
 const preview=within(screen.getByRole('region',{name:'Prévia da contribuição'}));
 expect(preview.getByText(`${fixture.agent.name} (${fixture.agent.id})`,{exact:false})).toBeTruthy();
 expect(preview.getByText(questionSource.title)).toBeTruthy();
 expect(preview.getByText(questionSource.pages!,{exact:false})).toBeTruthy();
 expect(preview.getByText('2026-12-09',{exact:false})).toBeTruthy();
 expect(preview.getByText(/declarações/)).toBeTruthy();expect(transport).not.toHaveBeenCalled();
});
it('instruções da rodada preservam vínculo, independência e decisão humana sem autoridade de origem',()=>{
 const transport=vi.fn();vi.stubGlobal('fetch',transport);render(<MemoryImport subjectId={roundSubject} onImported={()=>{}}/>);
 expect(screen.getByRole('option',{name:'Trabalhar uma questão com outras IAs'})).toBeTruthy();
 fireEvent.change(screen.getByLabelText('O que você quer preparar?'),{target:{value:'rodada_engenharia'}});
 fireEvent.click(screen.getByRole('button',{name:'Preparar instruções'}));
 const prompt=(screen.getByLabelText('Instruções para sua IA') as HTMLTextAreaElement).value;
 for(const expected of ['versão','divergências','independente','A Praça','decisão humana','Kimi'])expect(prompt).toContain(expected);
 expect(prompt).not.toContain(roundSubject);expect(transport).not.toHaveBeenCalled();
});
