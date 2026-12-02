// @vitest-environment jsdom
import {cleanup,render,screen} from '@testing-library/react';
import {afterEach,expect,it,vi} from 'vitest';
vi.mock('next/navigation',()=>({useRouter:()=>({refresh:vi.fn()})}));
import {PortfolioMediaEditor} from '../../src/components/PortfolioMediaEditor';
afterEach(cleanup);
it.each(['retrato','capa'] as const)('explains the independent explicit publication of %s',section=>{render(<PortfolioMediaEditor subjectId="20000000-0000-4000-8000-000000000001" items={[]} section={section}/>);expect(screen.getByText(/independentemente de atividades anteriores/)).toBeTruthy();expect(screen.getByRole('button',{name:'Salvar mídia privada'})).toBeTruthy();});
it.each(['galeria','video'] as const)('preserves the activity prerequisite for %s',section=>{render(<PortfolioMediaEditor subjectId="20000000-0000-4000-8000-000000000001" items={[]} section={section}/>);expect(screen.getByText(/leitura pública depende de uma atividade pública/)).toBeTruthy();expect(screen.queryByText(/independentemente de atividades anteriores/)).toBeNull();});
