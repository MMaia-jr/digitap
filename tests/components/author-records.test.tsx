// @vitest-environment jsdom
import {cleanup,render,screen,fireEvent,waitFor} from '@testing-library/react';
import {afterEach,expect,it,vi} from 'vitest';
import {AuthorRecords} from '../../src/components/AuthorRecords';
afterEach(()=>{cleanup();vi.unstubAllGlobals();});
const activity='d0400000-0000-4000-8000-000000000009',subject='d0200000-0000-4000-8000-000000000001';
it('cada presença começa privada e salva relato na mesma atividade',async()=>{
 const text='Compartilhei uma prática e quero retomar a conversa sobre transporte.';
 const fetcher=vi.fn().mockResolvedValueOnce({ok:true,json:async()=>({})}).mockResolvedValueOnce({ok:true,json:async()=>({registros:[{id:'r1',sujeito_id:subject,nome_publico:'Pessoa agricultora',texto:text,publica:false,versao:1,pode_editar:true}]})});
 vi.stubGlobal('fetch',fetcher);
 render(<AuthorRecords activityId={activity} initialRecords={[]} presences={[{id:subject,name:'Pessoa agricultora',type:'pessoa_fisica',canPublishAuthorRecord:true}]}/>);
 fireEvent.change(screen.getByLabelText('Presença autora'),{target:{value:subject}});
 fireEvent.change(screen.getByLabelText('Sua experiência e próximos passos'),{target:{value:text}});
 expect((screen.getByLabelText('Publicar este relato nesta atividade') as HTMLInputElement).checked).toBe(false);
 fireEvent.submit(screen.getByRole('form',{name:'Seu relato da atividade'}));
 await waitFor(()=>expect(screen.getByRole('status').textContent).toContain('Somente sua presença'));
 expect(fetcher.mock.calls[0][0]).toBe('/api/atividades/'+activity+'/relatos-autorais');
 expect(JSON.parse(fetcher.mock.calls[0][1].body)).toEqual({sujeito_id:subject,texto:text,publica:false,versao:0});
 expect(screen.getByRole('button',{name:'Editar meu relato'})).toBeTruthy();
});
it('visitante vê perspectivas públicas sem controles de escrita',()=>{
 render(<AuthorRecords activityId={activity} initialRecords={[{id:'r1',atividade_id:activity,sujeito_id:subject,nome_publico:'Pessoa participante',texto:'Aprendi uma prática, mas perdi outro espaço simultâneo.',publica:true,versao:1,atualizado_em:'2026-11-26',pode_editar:false}]} presences={[]}/>);
 expect(screen.getByText(/perdi outro espaço/)).toBeTruthy();
 expect(screen.getByRole('link',{name:'Pessoa participante'}).getAttribute('href')).toBe('/perfil/'+subject);
 expect(screen.queryByRole('form')).toBeNull();
 expect(screen.getByRole('link',{name:'Entrar para registrar minha experiência'}).getAttribute('href')).toBe('/login?atividade='+activity);
 expect(screen.queryByRole('button',{name:'Editar meu relato'})).toBeNull();
});
