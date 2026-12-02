import {readFileSync} from 'node:fs';
import {expect,it} from 'vitest';
import {parseMemory} from '../../src/lib/memory/domain';
it('contrato do pacote curado em fixture sintética mantém limites bibliográficos e não contém sessões privadas',()=>{
 const p=JSON.parse(readFileSync(new URL('../fixtures/memory-curation.synthetic.json',import.meta.url),'utf8'));
 expect(p.kind).toBe('synthetic-public-curation-fixture');
 expect(p.entries).toHaveLength(31);expect(p.projects).toHaveLength(3);expect(new Set(p.entries.map((e:{key:string})=>e.key)).size).toBe(31);
 for(const e of p.entries)expect(parseMemory(e.content).public).toBe(true);
 const serialized=JSON.stringify(p);expect(serialized).not.toMatch(/chatgpt\.com|chat\.openai\.com|@|token=|password=|\/Users\//i);
 expect(p.entries.some((e:{key:string})=>e.key==='EV-MAE-MAB')).toBe(false);
 expect(p.entries.find((e:{key:string})=>e.key==='K-XII').content.sources[0]).toMatchObject({author:'Bruna Alves Prado Martins',pages:'446–451'});
 expect(p.capabilities).toHaveLength(2);expect(p.needs).toHaveLength(3);
});
