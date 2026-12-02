// @vitest-environment jsdom
import {cleanup,fireEvent,render,screen} from '@testing-library/react';
import {afterEach,describe,expect,it,vi} from 'vitest';
import {ExecutionPlanWorkspace} from '../../src/components/ExecutionPlanWorkspace';

afterEach(()=>{cleanup();vi.unstubAllGlobals();});

describe('adaptação humana no TAP08',()=>{
 it('requires an explicit save and restores an editable plan with its source',async()=>{
  const href='/biblioteca-acoes#acao-v1-organizacao-coletiva';
  const draft={title:'Adaptar para a formação',descricao:'Reservar uma rodada. Origem '+href};
  const source={title:'Roteiro de organização coletiva',href};
  const initial={version:3,total_previsto_centavos:0,recursos:[{descricao:'Material já previsto'}]};
  const fetch=vi.fn(async()=>({ok:true,json:async()=>({plano:{...initial,version:4,recursos:[...initial.recursos,{descricao:'Reservar duas rodadas. Origem '+href}]}})}));
  vi.stubGlobal('fetch',fetch);
  const {unmount}=render(<ExecutionPlanWorkspace activityId="atividade" initialPlan={initial} memoryDraft={draft} memorySources={[source]}/>);
  fireEvent.click(screen.getByRole('button',{name:'Levar sugestão ao rascunho'}));
  expect(fetch).not.toHaveBeenCalled();
  fireEvent.change(screen.getByLabelText('Descrição do recurso (linha 2)'),{target:{value:'Reservar duas rodadas. Origem '+href}});
  fireEvent.click(screen.getByRole('button',{name:'Salvar planejamento'}));
  expect(await screen.findByText('Planejamento privado salvo.')).toBeDefined();
  expect(fetch).toHaveBeenCalledWith('/api/atividades/atividade/planejamento',expect.objectContaining({
   method:'PATCH',body:JSON.stringify({versao_esperada:3,recursos:[{descricao:'Material já previsto'},{descricao:'Reservar duas rodadas. Origem '+href}]}),
  }));
  unmount();
  const data=await (await fetch.mock.results[0].value).json();
  render(<ExecutionPlanWorkspace activityId="atividade" initialPlan={data.plano} memorySources={[source]}/>);
  expect(screen.getByRole('link',{name:source.title}).getAttribute('href')).toBe(href);
 });
});
