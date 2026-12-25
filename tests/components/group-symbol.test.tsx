import {renderToStaticMarkup} from 'react-dom/server';
import {expect,it} from 'vitest';
import {GroupSymbol} from '../../src/components/GroupSymbol';

const groups=['21577986-c2aa-4506-8b71-5ab3e2bcd25a','45455738-683e-42b8-a89f-5b2c30640b06'];

it('distingue os dois grupos da Beta por forma e conserva a figura ao reordenar ou ocultar grupos',()=>{
 const figures=groups.map(groupId=>renderToStaticMarkup(<GroupSymbol groupId={groupId}/>));
 expect(figures[0]).not.toEqual(figures[1]);
 expect([...groups].reverse().map(groupId=>renderToStaticMarkup(<GroupSymbol groupId={groupId}/>))).toEqual([...figures].reverse());
 expect(renderToStaticMarkup(<GroupSymbol groupId={groups[1]}/>)).toBe(figures[1]);
 expect(figures.every(markup=>markup.includes('aria-hidden="true"'))).toBe(true);
});
