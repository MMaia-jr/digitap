// @vitest-environment jsdom
import {afterEach,expect,it} from 'vitest';
import {cleanup,render,screen} from '@testing-library/react';
import {PresenceIdentity} from '../../src/components/PresenceIdentity';
import {ActivityCard} from '../../src/components/ActivityCard';
import type {PublicActivity} from '../../src/lib/activities/publication';
afterEach(cleanup);
const subjectId='20000000-0000-4000-8000-000000000001';
const portrait={id:'21000000-0000-4000-8000-000000000001',tipo:'retrato' as const,descricao:'Retrato fictício',publica:true,pronta:true};
it('renders only an eligible portrait through the authorized byte endpoint',()=>{render(<PresenceIdentity subjectId={subjectId} name="Presença fictícia" portrait={portrait}/>);expect(screen.getByRole('img').getAttribute('src')).toBe(`/api/perfil/${subjectId}/midias/${portrait.id}`);});
it.each([undefined,{...portrait,publica:false},{...portrait,pronta:false},{...portrait,tipo:'galeria' as const}])('uses a consistent fallback without private or gallery bytes',item=>{render(<PresenceIdentity subjectId={subjectId} name="Presença fictícia" portrait={item}/>);expect(screen.queryByRole('img')).toBeNull();expect(screen.getByText('P')).toBeTruthy();});
it('keeps publisher portrait separate from the activity cover',()=>{const activity={tipo:'atividade-publica.v2',id:'activity',sujeito:{id:subjectId,tipo:'pessoa_fisica',nome_publico:'Pessoa fictícia'},titulo:'Atividade fictícia',descricao:'Exercício',estado_programacao:'programada',inicio_previsto:'2030-01-01T12:00:00Z'} as PublicActivity;render(<ActivityCard activity={activity} portrait={portrait}/>);expect(screen.getByRole('img').closest('a')?.getAttribute('href')).toBe('/perfil/'+subjectId);expect(document.querySelector('.activity-card-cover img')).toBeNull();});
