// @vitest-environment jsdom
import {renderToStaticMarkup} from 'react-dom/server';
import {expect,it} from 'vitest';
import {TerritorialRelations} from '../../src/components/TerritorialRelations';
import {projectRelations} from '../../src/lib/territory/relations';
import {episodes,territoryId} from '../../src/lib/territory/demo';
import type {PublicActivity} from '../../src/lib/activities/publication';

const fixture=(n:number)=>({
 id:territoryId('40',n),versao:1,titulo:episodes.find(e=>e.number===n)!.title,
 estado_programacao:n===10?'programada':'realizada',
} as PublicActivity);

it('allows a visitor to follow an activity to the next authorised public episode and its actors',()=>{
 const related=projectRelations({activityId:territoryId('40',6)},[fixture(6),fixture(7)],new Map([
  [territoryId('20',8),'Loja'],[territoryId('20',9),'Distribuidora'],
 ]));
 const html=renderToStaticMarkup(<TerritorialRelations items={related} activityId={related[0]?.id}/>);
 expect(html).toContain('Entrega declarada');
 expect(html).toContain('href="/atividade/'+territoryId('40',7)+'#relacoes-territoriais"');
 expect(html).toContain('href="/perfil/'+territoryId('20',8)+'#relacoes-territoriais"');
 expect(html).not.toMatch(/4[.]800|2[.]800|comprovante bancário/);
});

it('keeps future offers distinguishable and omits unpublished targets and ineligible identities',()=>{
 const related=projectRelations({activityId:territoryId('40',10)},[fixture(10)],new Map());
 const html=renderToStaticMarkup(<TerritorialRelations items={related} activityId={related[0]?.id}/>);
 expect(html).toContain('Negociação aberta');
 expect(html).not.toMatch(/12[.]000|href="\/perfil|href="\/atividade/);
 expect(projectRelations({activityId:territoryId('40',13)},[fixture(10)],new Map())).toEqual([]);
 expect(projectRelations({activityId:territoryId('40',10)},[{...fixture(10),versao:2}],new Map())).toEqual([]);
});
