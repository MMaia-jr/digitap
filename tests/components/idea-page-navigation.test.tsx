// @vitest-environment jsdom
import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
const mocks=vi.hoisted(()=>({list:vi.fn(),read:vi.fn()}));
vi.mock('next/link',()=>({default:({href,children,...props}:{href:string;children:unknown})=><a href={href} {...props}>{children as never}</a>}));
vi.mock('next/navigation',()=>({redirect:vi.fn()}));
vi.mock('../../src/components/Viewer.server',()=>({getViewer:async()=>({kind:'ready',dashboard:'/dashboard/pessoa-fisica'})}));
vi.mock('../../src/lib/supabase/server',()=>({userClient:async()=>({auth:{getUser:async()=>({data:{user:{id:'33333333-3333-4333-8333-333333333333',email_confirmed_at:'confirmed'}},error:null})}})}));
vi.mock('../../src/lib/ideas/service.server',()=>({createIdeasService:()=>({list:mocks.list}),ideaView:(idea:unknown)=>idea}));
vi.mock('../../src/lib/proposals/beta-access.server',()=>({canUseBetaInterpretation:()=>false}));
vi.mock('../../src/lib/discussions/service.server',()=>({discussionEnabled:()=>true,createProjectDiscussion:()=>({read:mocks.read}),projectDiscussion:{read:mocks.read}}));
import IdeaPage from '../../src/app/meu-espaco/ideia/page';
const empty={estado:'revisao_humana_pendente',verificacao:'nao_verificada',dados:{sujeitos:[],projetos:[],atividades:[],capacidades:[],relacoes:[],fontes:[],informacoes_nao_verificadas:[]}};
const source={id:'11111111-1111-4111-8111-111111111111',title:'Origem sintética',original_text:'Declaração anterior, sem decisão nova.',revised_text:null,original_interpretation:empty,revised_interpretation:empty,version:2,created_at:'2026-11-20T12:00:00Z',updated_at:'2026-11-21T12:00:00Z'};
const reflection={...source,id:'22222222-2222-4222-8222-222222222222',title:'Outra reflexão sintética',original_text:'Quero compreender uma necessidade diferente.',version:1};
afterEach(()=>{cleanup();vi.clearAllMocks();});
it('navegar pelo link de origem troca de fato o registro editado, sem precisar recarregar',async()=>{
  mocks.list.mockResolvedValue([source,reflection]);
  const first=await IdeaPage({searchParams:Promise.resolve({ideia:reflection.id,versao:'1'})});
  const {rerender}=render(first);
  expect((screen.getByLabelText('Título do rascunho') as HTMLInputElement).value).toBe(reflection.title);
  const next=await IdeaPage({searchParams:Promise.resolve({ideia:source.id,versao:'2'})});
  rerender(next);
  expect((screen.getByLabelText('Título do rascunho') as HTMLInputElement).value).toBe(source.title);
  expect((screen.getByLabelText('Sua proposta') as HTMLTextAreaElement).value).toBe(source.original_text);
  expect(screen.getByRole('heading',{name:'Retomar: '+source.title})).toBeTruthy();
});

it('revalida a audiência e autoria da mensagem para iniciar a proposta privada, sem copiar seu texto',async()=>{
  const grupo='44444444-4444-4444-8444-444444444444';
  const searchParams=Promise.resolve({projeto:source.id,grupo,mensagem:reflection.id});
  const entry={id:reflection.id,minha_autoria:true,texto:'Conteúdo que fica na conversa'};
  mocks.list.mockResolvedValue([]);
  mocks.read.mockResolvedValue({canWrite:true,entries:[entry]});
  const {rerender}=render(await IdeaPage({searchParams}));
  expect(mocks.read).toHaveBeenCalledWith(source.id,undefined,reflection.id);
  const href='/dashboard/projetos/'+source.id+'/conversa?grupo='+grupo+'&registro='+reflection.id+'#registro-'+reflection.id;
  expect(screen.getByRole('link',{name:'Voltar à mensagem de origem'}).getAttribute('href')).toBe(href);
  expect((screen.getByLabelText('Sua proposta') as HTMLTextAreaElement).value).toBe('Mensagem de origem: '+href+'\n\n');
  mocks.read.mockResolvedValue({canWrite:true,entries:[{...entry,minha_autoria:false}]});
  rerender(await IdeaPage({searchParams}));
  expect(screen.queryByRole('link',{name:'Voltar à mensagem de origem'})).toBeNull();
  expect((screen.getByLabelText('Sua proposta') as HTMLTextAreaElement).value).toBe('');
});
