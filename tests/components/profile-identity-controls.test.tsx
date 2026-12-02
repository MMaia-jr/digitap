// @vitest-environment jsdom
import {cleanup,render,screen} from '@testing-library/react';
import {afterEach,beforeEach,expect,it,vi} from 'vitest';
vi.mock('server-only',()=>({}));
const mocks=vi.hoisted(()=>({portfolio:vi.fn(),media:vi.fn(),enabled:vi.fn()}));
vi.mock('../../src/lib/queries/portfolio.server',()=>({publicPortfolio:mocks.portfolio}));
vi.mock('../../src/lib/portfolio-media/service.server',()=>({listMedia:mocks.media,mediaEnabled:mocks.enabled}));
vi.mock('../../src/lib/capabilities/service.server',()=>({e4Service:{publicCapabilities:async()=>[]}}));
vi.mock('../../src/components/SubjectAuthorRecords.server',()=>({SubjectAuthorRecords:()=>null}));
vi.mock('../../src/components/PrintPortfolioButton',()=>({PrintPortfolioButton:()=>null,PortfolioSource:()=>null}));
vi.mock('../../src/components/SharePublicLink',()=>({SharePublicLink:()=>null}));
vi.mock('next/navigation',()=>({useRouter:()=>({refresh:vi.fn()}),notFound:()=>{throw Error('404');}}));
import Profile from '../../src/app/perfil/[id]/page';
const id='20000000-0000-4000-8000-000000000001';
const portrait={id:'21000000-0000-4000-8000-000000000001',tipo:'retrato',descricao:'Imagem privada de teste',publica:false,pronta:true};
function fixture(tipo='pessoa_fisica',canEdit=false){return {subject:{id,tipo,nome_publico:'Presença de teste',bio:null},activities:[],canEdit,evidence:{items:[],participations:null,unavailable:false},projects:[],ungrouped:[],memories:[]};}
const page=()=>Profile({params:Promise.resolve({id}),searchParams:Promise.resolve({})});
beforeEach(()=>{mocks.enabled.mockReturnValue(true);mocks.media.mockResolvedValue([]);});
afterEach(()=>{cleanup();vi.clearAllMocks();});
it('consulta identidade publicada sem exigir atividade anterior, preservando controles apenas do titular',async()=>{
 mocks.portfolio.mockResolvedValue(fixture());mocks.media.mockResolvedValue([{...portrait,publica:true}]);
 render(await page());
 expect(mocks.media).toHaveBeenCalledWith(id,false);
 expect(screen.getByAltText(portrait.descricao)).toBeTruthy();
 expect(screen.queryByText('Adicionar foto de perfil')).toBeNull();
 expect(screen.queryByText(/Você pode preparar suas mídias privadas agora/)).toBeNull();
});
for(const [tipo,label] of [['pessoa_fisica','foto de perfil'],['organizacao','logotipo'],['coletivo_informal','imagem de identidade']]){
 it('titular de '+tipo+' vê controles e prévia privada pela autorização existente',async()=>{
  mocks.portfolio.mockResolvedValue(fixture(tipo,true));mocks.media.mockResolvedValue([portrait]);
  render(await page());
  expect(mocks.media).toHaveBeenCalledWith(id,true);
  expect(screen.getByText(/Você pode preparar suas mídias privadas agora/)).toBeTruthy();
  expect(screen.getByAltText(portrait.descricao)).toBeTruthy();
  expect(screen.getByText('Alterar '+label)).toBeTruthy();
 });
}
it('reserva incompleta não é exibida como retrato, mas continua removível',async()=>{
 mocks.portfolio.mockResolvedValue(fixture('pessoa_fisica',true));mocks.media.mockResolvedValue([{...portrait,pronta:false}]);
 render(await page());
 expect(screen.queryByAltText(portrait.descricao)).toBeNull();
 expect(screen.getByText(/Envio incompleto/)).toBeTruthy();
});
