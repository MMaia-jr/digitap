// @vitest-environment jsdom
import {cleanup,fireEvent,render,screen,waitFor} from '@testing-library/react';
import {afterEach,expect,it,vi} from 'vitest';
import {ProjectDiscussionComposer} from '../../src/components/ProjectDiscussionComposer';
vi.mock('next/navigation',()=>({useRouter:()=>({refresh:vi.fn()})}));
const project='10000000-0000-4000-8000-000000000001';
const props={projectId:project,canWrite:true,activities:[],viewerScope:'account-a:presence-a'};
const entryId='10000000-0000-4000-8000-000000000007';
const recoveryButton='Verificar se já foi gravado';
afterEach(()=>{cleanup();sessionStorage.clear();vi.unstubAllGlobals();vi.restoreAllMocks();});
it('mantém a atividade escolhida no link do recibo após envio e recarga',async()=>{
 const activity='10000000-0000-4000-8000-000000000008';
 const request=vi.fn().mockResolvedValueOnce(Response.json({entry:{id:entryId},message:'Registro salvo.'}));
 vi.stubGlobal('fetch',request);
 const linked={...props,groupId:'10000000-0000-4000-8000-000000000009',activities:[{id:activity,title:'Atividade real'}]};
 const first=render(<ProjectDiscussionComposer {...linked}/>);
 fireEvent.change(screen.getByLabelText('Vincular atividade deste projeto'),{target:{value:activity}});
 fireEvent.click(screen.getByRole('button',{name:'Escrever uma decisão'}));
 fireEvent.change(screen.getByLabelText('Decisão e próximo passo'),{target:{value:'Decisão do titular'}});
 fireEvent.click(screen.getByRole('button',{name:'Registrar decisão'}));
 await screen.findByText('Registro salvo.');
 expect(JSON.parse(request.mock.calls[0][1].body)).toMatchObject({kind:'decisao',activityId:activity});
 expect(screen.getByRole('link',{name:'Abrir o registro confirmado'}).getAttribute('href')).toContain('atividade='+activity);
 first.unmount();
 render(<ProjectDiscussionComposer {...linked}/>);
 expect(screen.getByRole('link',{name:'Abrir o registro confirmado'}).getAttribute('href')).toContain('atividade='+activity);
 expect(request).toHaveBeenCalledTimes(1);
});
it('recupera após resposta perdida e recarga sem persistir texto ou emitir outro POST',async()=>{
 const request=vi.fn().mockRejectedValueOnce(new Error('Resposta perdida'));
 vi.stubGlobal('fetch',request);
 const initial=render(<ProjectDiscussionComposer {...props}/>);
 fireEvent.change(screen.getByLabelText('Comentário'),{target:{value:'Texto privado da fixture'}});
 fireEvent.click(screen.getByRole('button',{name:'Enviar mensagem'}));
 await waitFor(()=>expect(request).toHaveBeenCalledTimes(1));
 const operation=JSON.parse(request.mock.calls[0][1].body).operationId;
 expect(Object.values(sessionStorage)).toContain(JSON.stringify({id:operation}));
 expect(JSON.stringify(sessionStorage)).not.toContain('Texto privado');
 initial.unmount();
 const other=render(<ProjectDiscussionComposer {...props} viewerScope="account-b:presence-b"/>);
 expect(screen.queryByRole('button',{name:recoveryButton})).toBeNull();
 other.unmount();
 request.mockResolvedValueOnce(Response.json({recovered:true,id:entryId}));
 render(<ProjectDiscussionComposer {...props}/>);
 expect(await screen.findByText(/O envio anterior pode já ter sido gravado/)).toBeTruthy();
 expect(screen.getByText(/Verificar não envia de novo/)).toBeTruthy();
 expect(screen.getByText(/enquanto esta mesma aba estiver aberta/)).toBeTruthy();
 fireEvent.click(await screen.findByRole('button',{name:recoveryButton}));
 await screen.findByText('Registro recuperado.');
 expect(request.mock.calls[1]).toEqual([expect.stringContaining('pedido_id='+operation),expect.objectContaining({method:'GET',cache:'no-store'})]);
 expect(Object.values(sessionStorage)).toEqual([JSON.stringify({id:entryId})]);
 expect(screen.getByRole('link',{name:'Abrir o registro confirmado'}).getAttribute('href')).toContain('registro='+entryId);
 request.mockResolvedValueOnce(Response.json({entry:{id:entryId},message:'Registro salvo.'}));
 fireEvent.change(screen.getByLabelText('Comentário'),{target:{value:'Nova intenção'}});
 fireEvent.click(screen.getByRole('button',{name:'Enviar mensagem'}));
 await screen.findByText('Registro salvo.');
 expect(JSON.parse(request.mock.calls[2][1].body).operationId).not.toBe(operation);
});

it('mantém um recibo navegável após recarga sem guardar o texto ou enviar de novo',async()=>{
 const request=vi.fn().mockResolvedValueOnce(Response.json({entry:{id:entryId},message:'Registro salvo.'}));
 vi.stubGlobal('fetch',request);
 const initial=render(<ProjectDiscussionComposer {...props}/>);
 fireEvent.change(screen.getByLabelText('Comentário'),{target:{value:'Texto somente no histórico'}});
 fireEvent.click(screen.getByRole('button',{name:'Enviar mensagem'}));
 await screen.findByText('Registro salvo.');
 initial.unmount();
 const other=render(<ProjectDiscussionComposer {...props} viewerScope="account-b:presence-b"/>);
 expect(screen.queryByRole('link',{name:'Abrir o registro confirmado'})).toBeNull();
 other.unmount();
 render(<ProjectDiscussionComposer {...props}/>);
 expect(screen.getByRole('link',{name:'Abrir o registro confirmado'}).getAttribute('href')).toContain('registro='+entryId);
 expect(JSON.stringify(sessionStorage)).not.toContain('Texto somente no histórico');
 expect(request).toHaveBeenCalledTimes(1);
});

it('orienta corrigir uma mensagem recusada e permite uma nova tentativa',async()=>{
 const request=vi.fn().mockResolvedValueOnce(Response.json({message:'Revise o texto.'},{status:422}))
  .mockResolvedValueOnce(Response.json({entry:{id:entryId},message:'Registro salvo.'}));
 vi.stubGlobal('fetch',request);
 render(<ProjectDiscussionComposer {...props}/>);
 fireEvent.change(screen.getByLabelText('Comentário'),{target:{value:'Primeira versão'}});
 fireEvent.click(screen.getByRole('button',{name:'Enviar mensagem'}));
 await screen.findByText('Revise o texto.');
 expect(screen.queryByRole('button',{name:recoveryButton})).toBeNull();
 fireEvent.change(screen.getByLabelText('Comentário'),{target:{value:'Texto corrigido'}});
 fireEvent.click(screen.getByRole('button',{name:'Enviar mensagem'}));
 await screen.findByText('Registro salvo.');
 expect(JSON.parse(request.mock.calls[0][1].body).operationId).not.toBe(JSON.parse(request.mock.calls[1][1].body).operationId);
});

it('não apresenta o recibo anterior como confirmação do envio atual incerto',async()=>{
 const request=vi.fn()
  .mockResolvedValueOnce(Response.json({entry:{id:entryId},message:'Registro salvo.'}))
  .mockRejectedValueOnce(new Error('Resposta perdida'));
 vi.stubGlobal('fetch',request);
 render(<ProjectDiscussionComposer {...props}/>);
 fireEvent.change(screen.getByLabelText('Comentário'),{target:{value:'Mensagem confirmada'}});
 fireEvent.click(screen.getByRole('button',{name:'Enviar mensagem'}));
 await screen.findByRole('link',{name:'Abrir o registro confirmado'});
 fireEvent.change(screen.getByLabelText('Comentário'),{target:{value:'Mensagem sem resposta'}});
 fireEvent.click(screen.getByRole('button',{name:'Enviar mensagem'}));
 await screen.findByText(/Não foi possível confirmar/);
 expect(screen.queryByRole('link',{name:'Abrir o registro confirmado'})).toBeNull();
 expect(screen.getByRole('button',{name:recoveryButton})).toBeTruthy();
});

it('preserva a solicitação às IAs ao recuperar um envio incerto sem guardar a mensagem',async()=>{
 const send=vi.fn().mockRejectedValueOnce(Error('Resposta perdida'))
  .mockResolvedValueOnce(Response.json({entry:{id:entryId},message:'Solicitação registrada para Codex e Muse.'}));
 vi.stubGlobal('fetch',send);
 const initial=render(<ProjectDiscussionComposer {...props} canRequestAgents/>);
 fireEvent.click(screen.getByRole('checkbox',{name:/Pedir uma contribuição/}));
 fireEvent.change(screen.getByLabelText('Comentário'),{target:{value:'Uma solicitação cooperativa'}});
 fireEvent.click(screen.getByRole('button',{name:'Enviar mensagem'}));
 await screen.findByText(/Não foi possível confirmar/);
 const first=JSON.parse(send.mock.calls[0][1].body);
 expect(first.requestAgents).toBe(true);
 expect(JSON.stringify(sessionStorage)).not.toContain('Uma solicitação cooperativa');
 initial.unmount();
 render(<ProjectDiscussionComposer {...props} canRequestAgents/>);
 expect(screen.getByRole<HTMLInputElement>('checkbox',{name:/Pedir uma contribuição/}).checked).toBe(true);
 fireEvent.change(screen.getByLabelText('Comentário'),{target:{value:first.text}});
 fireEvent.click(screen.getByRole('button',{name:'Repetir o mesmo envio'}));
 await screen.findByText('Solicitação registrada para Codex e Muse.');
 expect(JSON.parse(send.mock.calls[1][1].body)).toEqual(first);
});

it('mantém o vínculo da atividade numa solicitação cooperativa repetida',async()=>{
 const activity='10000000-0000-4000-8000-000000000008';
 const send=vi.fn().mockRejectedValueOnce(Error('Resposta perdida'))
  .mockResolvedValueOnce(Response.json({entry:{id:entryId},message:'Registro salvo.'}));
 vi.stubGlobal('fetch',send);
 const linked={...props,activities:[{id:activity,title:'Atividade de desenvolvimento'}],
  initialActivityId:activity,canRequestAgents:true};
 const initial=render(<ProjectDiscussionComposer {...linked}/>);
 fireEvent.click(screen.getByRole('checkbox',{name:/Pedir uma contribuição/}));
 fireEvent.change(screen.getByLabelText('Comentário'),{target:{value:'Solicitação vinculada'}});
 fireEvent.click(screen.getByRole('button',{name:'Enviar mensagem'}));
 await screen.findByText(/Não foi possível confirmar/);
 const first=JSON.parse(send.mock.calls[0][1].body);
 expect(first.activityId).toBe(activity);
 expect(first.requestAgents).toBe(true);
 initial.unmount();
 render(<ProjectDiscussionComposer {...linked}/>);
 fireEvent.change(screen.getByLabelText('Comentário'),{target:{value:first.text}});
 fireEvent.click(screen.getByRole('button',{name:'Repetir o mesmo envio'}));
 await screen.findByText('Registro salvo.');
 expect(JSON.parse(send.mock.calls[1][1].body)).toEqual(first);
});
