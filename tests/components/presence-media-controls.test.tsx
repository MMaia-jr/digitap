// @vitest-environment jsdom
import {cleanup,fireEvent,render,screen} from '@testing-library/react';
import {afterEach,expect,it,vi} from 'vitest';
import {PortfolioMediaEditor} from '../../src/components/PortfolioMediaEditor';
vi.mock('next/navigation',()=>({useRouter:()=>({refresh:vi.fn()})}));
const subjectId='20000000-0000-4000-8000-000000000001';
afterEach(cleanup);
for(const [subjectType,label] of [['pessoa_fisica','foto de perfil'],['organizacao','logotipo'],['coletivo_informal','imagem de identidade']] as const){
 it('oferece edição contextual de '+label,()=>{
  render(<PortfolioMediaEditor subjectId={subjectId} subjectType={subjectType} items={[]} section="retrato"/>);
  expect(screen.getByText('Adicionar '+label)).toBeTruthy();
  expect(screen.queryByRole('combobox')).toBeNull();
  expect(screen.getByLabelText(/Arquivo de até/).getAttribute('accept')).toBe('image/jpeg,image/png,image/webp');
 });
}
it('mantém substituição explícita sem remover silenciosamente a imagem anterior',()=>{
 render(<PortfolioMediaEditor subjectId={subjectId} items={[{id:subjectId,tipo:'retrato',descricao:'Retrato autorizado',pronta:true,publica:true}]} section="retrato"/>);
 fireEvent.click(screen.getByText('Alterar foto de perfil'));
 expect(screen.getByText(/Remova a imagem atual antes de enviar/)).toBeTruthy();
 expect(screen.queryByLabelText(/Arquivo de até/)).toBeNull();
 fireEvent.click(screen.getByRole('button',{name:'Remover'}));
 expect(screen.getByRole('button',{name:'Confirmar remoção'})).toBeTruthy();
});
it('oferece vídeo contextual com transcrição e sem seletor de outro tipo',()=>{
 render(<PortfolioMediaEditor subjectId={subjectId} items={[]} section="video"/>);
 expect(screen.getByText('Adicionar vídeo ao portfólio')).toBeTruthy();
 expect(screen.getByLabelText(/Arquivo de até/).getAttribute('accept')).toBe('video/mp4');
 expect(screen.getByLabelText(/transcrição da fala/)).toBeTruthy();
});
it('não mistura ações de outra área do portfólio',()=>{
 render(<PortfolioMediaEditor subjectId={subjectId} items={[{id:subjectId,tipo:'capa',descricao:'Capa privada',pronta:true,publica:false}]} section="galeria"/>);
 expect(screen.getByText('Adicionar imagens à galeria')).toBeTruthy();
 expect(screen.queryByText('Capa privada')).toBeNull();
});

it('mantém a identidade organizacional no editor completo existente',()=>{
 render(<PortfolioMediaEditor subjectId={subjectId} subjectType="organizacao" items={[]}/>);
 expect(screen.getByRole('option',{name:'Logotipo'}).getAttribute('value')).toBe('retrato');
});
