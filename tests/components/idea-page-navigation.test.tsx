// @vitest-environment jsdom
import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
const mocks=vi.hoisted(()=>({list:vi.fn()}));
vi.mock('next/link',()=>({default:({href,children,...props}:{href:string;children:unknown})=><a href={href} {...props}>{children as never}</a>}));
vi.mock('next/navigation',()=>({redirect:vi.fn()}));
vi.mock('../../src/components/Viewer.server',()=>({getViewer:async()=>({kind:'ready',dashboard:'/dashboard/pessoa-fisica'})}));
vi.mock('../../src/lib/supabase/server',()=>({userClient:async()=>({auth:{getUser:async()=>({data:{user:{id:'33333333-3333-4333-8333-333333333333',email_confirmed_at:'confirmed'}},error:null})}})}));
vi.mock('../../src/lib/ideas/service.server',()=>({createIdeasService:()=>({list:mocks.list}),ideaView:(idea:unknown)=>idea}));
vi.mock('../../src/lib/proposals/beta-access.server',()=>({canUseBetaInterpretation:()=>false}));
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
