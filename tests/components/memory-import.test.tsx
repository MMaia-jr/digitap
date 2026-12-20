// @vitest-environment jsdom
import React from 'react';
import {afterEach,expect,it,vi} from 'vitest';
import {cleanup,fireEvent,render,screen} from '@testing-library/react';
import {MemoryImport} from '../../src/components/MemoryImport';
import example from '../../plugins/digitap-connect/examples/branding-sintetico.json';
// Valid domain fixtures now reach the existing server-conflict checks after local preview.
const subject='22222222-2222-4222-8222-222222222222';
afterEach(()=>{cleanup();vi.unstubAllGlobals();});
it('um lote usa uma autorização para o conjunto, sem preencher campos individuais',async()=>{const receive=vi.fn();const fetch=vi.fn<(input:RequestInfo|URL,init?:RequestInit)=>Promise<Response>>().mockImplementation(async()=>Response.json({message:'Lote privado importado.',results:[{status:'created',record:{id:'record',version:1}}]}));vi.stubGlobal('fetch',fetch);render(<MemoryImport subjectId={subject} onImported={receive}/>);fireEvent.change(screen.getByLabelText('Resposta da sua IA'),{target:{value:JSON.stringify({...example,operationId:'batch'})}});fireEvent.click(screen.getByRole('button',{name:'Importar lote privado'}));await screen.findByText('Lote privado importado.');expect(fetch).toHaveBeenCalledOnce();expect(JSON.parse(String(fetch.mock.calls[0][1]?.body))).toMatchObject({subjectId:subject,operationId:'batch'});expect(receive).toHaveBeenCalledWith([{id:'record',version:1}]);});
it('conflito fica visível e não dispara nova tentativa ou versão automática',async()=>{const receive=vi.fn();const fetch=vi.fn<(input:RequestInfo|URL,init?:RequestInit)=>Promise<Response>>().mockImplementation(async()=>Response.json({message:'Correção humana preservada.'},{status:409}));vi.stubGlobal('fetch',fetch);render(<MemoryImport subjectId={subject} onImported={receive}/>);fireEvent.change(screen.getByLabelText('Resposta da sua IA'),{target:{value:JSON.stringify(example)}});fireEvent.click(screen.getByRole('button',{name:'Importar lote privado'}));await screen.findByText('Correção humana preservada.');expect(fetch).toHaveBeenCalledOnce();expect(receive).not.toHaveBeenCalled();});
