// @vitest-environment jsdom
import {cleanup,fireEvent,render,screen,waitFor} from '@testing-library/react';
import {afterEach,expect,it,vi} from 'vitest';
import {PortfolioMediaEditor} from '../../src/components/PortfolioMediaEditor';

const {refresh}=vi.hoisted(()=>({refresh:vi.fn()}));
vi.mock('next/navigation',()=>({useRouter:()=>({refresh})}));
const subjectId='20000000-0000-4000-8000-000000000001';
const item={id:'21000000-0000-4000-8000-000000000001',tipo:'capa' as const,descricao:'Canteiro',pronta:true,publica:false};
afterEach(()=>{cleanup();vi.restoreAllMocks();refresh.mockReset();});
it('exige escolha e confirmação para remover a capa privada',async()=>{
  const request=vi.spyOn(globalThis,'fetch').mockResolvedValue(Response.json({ok:true}));
  render(<PortfolioMediaEditor subjectId={subjectId} items={[item]}/>);
  expect(screen.getByRole('button',{name:'Publicar no portfólio'})).toBeTruthy();
  fireEvent.click(screen.getByRole('button',{name:'Remover'}));
  expect(request).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole('button',{name:'Confirmar remoção'}));
  await waitFor(()=>expect(refresh).toHaveBeenCalled());
  expect(request.mock.calls[0][0]).toBe('/api/perfil/'+subjectId+'/midias');
  const form=request.mock.calls[0][1]?.body as FormData;
  expect(form.get('id')).toBe(item.id);
  expect(form.get('acao')).toBe('remover');
});
it('apresenta a transcrição e as condições do vídeo ao escolher o formato',()=>{
  render(<PortfolioMediaEditor subjectId={subjectId} items={[]}/>);
  fireEvent.change(screen.getByRole('combobox'),{target:{value:'video'}});
  expect(screen.getByLabelText(/transcrição da fala/)).toBeTruthy();
  expect(screen.getByLabelText(/Arquivo de até/).getAttribute('accept')).toBe('video/mp4');
});
