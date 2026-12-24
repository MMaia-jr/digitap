// @vitest-environment jsdom
import { expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { ActivityIdeaOrigin } from '../../src/components/ActivityIdeaOrigin';
it('apresenta texto privado como citação e avisa que o link recupera a versão atual',()=>{
 const text='<script>não executar</script> Fonte privada declarada.';
 const {container}=render(<ActivityIdeaOrigin origin={{ideaId:'50000000-0000-4000-8000-000000000001',version:3,title:'Origem escolhida',text}}/>);
 expect(container.querySelector('blockquote')?.textContent).toBe(text);
 expect(container.querySelector('script')).toBeNull();
 expect(screen.getByRole('link',{name:'Consultar ideia de origem'}).getAttribute('href')).toBe('/meu-espaco/ideia?ideia=50000000-0000-4000-8000-000000000001&versao=3');
 expect(container.textContent).toMatch(/versão atual/i);
 expect(container.textContent).toMatch(/privad/i);
});
