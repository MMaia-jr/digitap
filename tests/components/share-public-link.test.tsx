// @vitest-environment jsdom
import {afterEach,expect,it,vi} from 'vitest';
import {cleanup,fireEvent,render,screen,waitFor} from '@testing-library/react';
import {SharePublicLink} from '../../src/components/SharePublicLink';
afterEach(()=>{cleanup();vi.restoreAllMocks();window.history.replaceState({},'','/');});
it('uses native sharing with the current direct content URL',async()=>{
 window.history.pushState({},'','/atividade/abc123?status=salvo#conteudo');
 const share=vi.fn().mockResolvedValue(undefined);Object.defineProperty(navigator,'share',{configurable:true,value:share});
 render(<SharePublicLink title="Atividade fictícia" description="Conheça esta atividade."/>);
 fireEvent.click(screen.getByRole('button',{name:'Compartilhar'}));
 await waitFor(()=>expect(share).toHaveBeenCalledWith({title:'Atividade fictícia',text:'Conheça esta atividade.',url:'http://localhost:3000/atividade/abc123'}));
});
it('copies a public link when native sharing is not available',async()=>{
 Object.defineProperty(navigator,'share',{configurable:true,value:undefined});const writeText=vi.fn().mockResolvedValue(undefined);Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText}});
 render(<SharePublicLink title="Portfólio fictício" description="Conheça este portfólio."/>);
 fireEvent.click(screen.getByRole('button',{name:'Compartilhar'}));
 await waitFor(()=>expect(writeText).toHaveBeenCalledWith(window.location.href));
 expect((await screen.findByRole('status')).textContent).toContain('Link copiado');
});
it('shows a selectable URL when clipboard access is unavailable',async()=>{
 Object.defineProperty(navigator,'share',{configurable:true,value:undefined});Object.defineProperty(navigator,'clipboard',{configurable:true,value:undefined});
 render(<SharePublicLink title="Portfólio fictício" description="Conheça este portfólio."/>);
 fireEvent.click(screen.getByRole('button',{name:'Compartilhar'}));
 expect((await screen.findByRole('textbox',{name:'Endereço público'}) as HTMLInputElement).value).toBe(window.location.href);
});
