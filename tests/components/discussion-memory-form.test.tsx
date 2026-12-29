// @vitest-environment jsdom
import {cleanup,fireEvent,render,screen} from '@testing-library/react';
import {afterEach,expect,it,vi} from 'vitest';
import {DiscussionMemoryForm} from '../../src/components/DiscussionMemoryForm';

const projectId='10000000-0000-4000-8000-000000000001';
const entryId='10000000-0000-4000-8000-000000000002';
const subjectId='10000000-0000-4000-8000-000000000003';
const recordId='10000000-0000-4000-8000-000000000004';
const viewerScope='account:presence';
afterEach(()=>{cleanup();vi.unstubAllGlobals();});

it('envia somente a síntese confirmada e abre o registro privado salvo',async()=>{
 const fetchMemory=vi.fn().mockResolvedValue(Response.json({id:recordId,message:'Memória privada salva.'}));
 vi.stubGlobal('fetch',fetchMemory);
 render(<DiscussionMemoryForm {...{projectId,entryId,subjectId,viewerScope}}/>);
 fireEvent.click(screen.getByText('Editar antes de guardar'));
 expect(fetchMemory).not.toHaveBeenCalled();
 fireEvent.change(screen.getByLabelText('Título'),{target:{value:'Decisão'}});
 fireEvent.change(screen.getByLabelText('Síntese'),{target:{value:'Síntese escolhida pelo titular.'}});
 fireEvent.click(screen.getByRole('button',{name:'Salvar memória privada'}));
 const link=await screen.findByRole('link',{name:'Abrir memória'});
 expect(link.getAttribute('href')).toBe(`/meu-espaco/memoria/${subjectId}#memoria-${recordId}`);
 expect(fetchMemory).toHaveBeenCalledTimes(1);
 expect(fetchMemory).toHaveBeenCalledWith(`/api/projetos/${projectId}/conversa/memoria`,expect.objectContaining({method:'POST',headers:{'Content-Type':'application/json','X-DigItap-Discussion-Scope':viewerScope}}));
 expect(JSON.parse(fetchMemory.mock.calls[0][1].body)).toEqual({entryId,title:'Decisão',summary:'Síntese escolhida pelo titular.'});
});

it('guarda em um clique sem reenviar autoria nem texto pelo navegador',async()=>{
 const fetchMemory=vi.fn().mockResolvedValue(Response.json({id:recordId,message:'Memória privada salva.'}));
 vi.stubGlobal('fetch',fetchMemory);
 render(<DiscussionMemoryForm {...{projectId,entryId,subjectId,viewerScope}}/>);
 fireEvent.click(screen.getByRole('button',{name:'Guardar na Memória Viva'}));
 expect((await screen.findByRole('link',{name:'Abrir memória'})).getAttribute('href')).toBe(`/meu-espaco/memoria/${subjectId}#memoria-${recordId}`);
 expect(fetchMemory).toHaveBeenCalledOnce();
 expect(JSON.parse(fetchMemory.mock.calls[0][1].body)).toEqual({entryId});
});
