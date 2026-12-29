import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it } from 'vitest';
import { CommunityWorkspace } from '../../src/components/CommunityWorkspace';
import { groupSourceHref } from '../../src/lib/discussions/location';

it('leva direto à conversa privada e reserva a gestão ao titular',()=>{
 const html=renderToStaticMarkup(<CommunityWorkspace entries={[
  {projectId:'projeto-a',projectName:'Digitap',groupId:'grupo-a',groupName:'Desenvolvimento',communityId:'digitap',communityName:'DigItap',canManage:true},
  {projectId:'projeto-b',projectName:'Cooperação',groupId:'grupo-b',groupName:'Coordenação',communityId:'rede',communityName:'Rede',canManage:false},
 ]} discussions/>);
 expect(html).toContain('/dashboard/projetos/projeto-a/conversa?grupo=grupo-a');
 expect(html).toContain('/dashboard/projetos/projeto-b/conversa?grupo=grupo-b');
 expect(html).toContain('/dashboard/projetos/projeto-a/comunidade');
 expect(html).not.toContain('/dashboard/projetos/projeto-b/comunidade');
});

it('recupera referências do Preview na origem da sessão Beta sem alterar fontes externas',()=>{
 const base='https://digitap-beta-fechado-20261116-q15h8rch4-digitap.vercel.app';
 const key='10000000-0000-4000-8000-000000000001';
 const relative='/dashboard/projetos/'+key+'/conversa?grupo='+key+'&registro='+key+'#registro-'+key;
 expect(groupSourceHref(base+relative)).toBe(relative);
 expect(groupSourceHref(base+relative+'&unexpected')).toBe(base+relative+'&unexpected');
 expect(groupSourceHref('https://example.org'+relative)).toBe('https://example.org'+relative);
});

it('aponta um caminho para começar sem comunidade e diferencia projeto sem grupo',()=>{
 expect(renderToStaticMarkup(<CommunityWorkspace entries={[]} discussions/>)).toContain('/dashboard/pessoa-fisica#meus-projetos');
 const html=renderToStaticMarkup(<CommunityWorkspace entries={[
  {projectId:'novo',projectName:'Novo projeto',groupId:null,groupName:null,communityId:null,communityName:null,canManage:true},
 ]} discussions/>);
 expect(html).toContain('Criar grupo privado');
 expect(html).toContain('/dashboard/projetos/novo/comunidade');
 expect(html).not.toContain('/conversa');
});

it('mostra dois grupos da mesma comunidade e oferece criação pelo projeto elegível',()=>{
 const html=renderToStaticMarkup(<CommunityWorkspace entries={[
  {projectId:'projeto-a',projectName:'DigItap',groupId:'grupo-a',groupName:'Desenvolvimento',communityId:'comunidade-a',communityName:'DigItap',canManage:true},
  {projectId:'projeto-b',projectName:'Pesquisa',groupId:'grupo-b',groupName:'Pesquisa',communityId:'comunidade-a',communityName:'DigItap',canManage:true},
  {projectId:'projeto-c',projectName:'Documentação',groupId:null,groupName:null,communityId:null,communityName:null,canManage:true},
 ]} discussions createGroup={async()=>{}}/>);
 expect(html).toContain('<h2 id="community-comunidade-a">DigItap</h2>');
 expect(html).toContain('id="grupo-grupo-a"');
 expect(html).toContain('id="grupo-grupo-b"');
 expect(html).toContain('name="project"');
 expect(html).toContain('<option value="projeto-c">Documentação</option>');
 expect(html).not.toContain('<option value="projeto-a">');
 expect(html).toContain('name="group"');
});

it('mantém comunidades de mesmo nome separadas e esconde a criação do participante',()=>{
 const html=renderToStaticMarkup(<CommunityWorkspace entries={[
  {projectId:'projeto-a',projectName:'DigItap',groupId:'grupo-a',groupName:'Desenvolvimento',communityId:'comunidade-a',communityName:'DigItap',canManage:false},
  {projectId:'projeto-b',projectName:'Pesquisa',groupId:'grupo-b',groupName:'Pesquisa',communityId:'comunidade-b',communityName:'DigItap',canManage:false},
 ]} discussions createGroup={async()=>{}}/>);
 expect(html).toContain('id="community-comunidade-a"');
 expect(html).toContain('id="community-comunidade-b"');
 expect(html).not.toContain('name="project"');
 expect(html).not.toContain('Membros e convites');
});

it('leva à gestão do grupo com um rótulo distinto de convite para entrar na Beta',()=>{
 const html=renderToStaticMarkup(<CommunityWorkspace entries={[
  {projectId:'projeto-a',projectName:'DigItap',groupId:'grupo-a',groupName:'Desenvolvimento',communityId:'comunidade-a',communityName:'DigItap',canManage:true},
 ]} discussions/>);
 expect(html).toContain('/dashboard/projetos/projeto-a/comunidade');
 expect(html).toContain('Gerenciar grupo');
 expect(html).not.toContain('Membros e convites');
});
