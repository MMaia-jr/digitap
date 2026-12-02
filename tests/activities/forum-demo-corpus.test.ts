import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {expect,it,vi} from 'vitest';
vi.mock('server-only',()=>({}));
import {parseSnapshot} from '../../src/lib/activities/publication';
import {approvedContentHash} from '../../src/lib/activities/publication.server';
import {parseRecordSnapshot,recordHash} from '../../src/lib/activities/records.server';

const seed=readFileSync(new URL('../../operations/forum-demo/seed.sql',import.meta.url),'utf8');
const manifest=JSON.parse(readFileSync(new URL('../../operations/forum-demo/manifest.json',import.meta.url),'utf8'));
const raw=(type:string)=>[...seed.matchAll(new RegExp("'(\\{\"tipo\":\""+type+"\".*?\\})'",'g'))].map(match=>JSON.parse(match[1].replaceAll("''","'")));
it('cada atividade do cenário mantém formato e hashes canônicos reais de publicação',()=>{
 const snapshots=raw('atividade-publica.v1');
 expect(snapshots).toHaveLength(14);
 for(const source of snapshots){
  const parsed=parseSnapshot(source);
  const hash=createHash('sha256').update(JSON.stringify(parsed)).digest('hex');
  expect(seed).toContain('"snapshot_sha256":"'+hash+'"');
  expect(seed).toContain('"conteudo_sha256":"'+approvedContentHash({...parsed,versao_submetida:parsed.versao})+'"');
  expect(parsed.descricao).toContain('[Demonstração fictícia');
 }
 expect(snapshots.filter(item=>item.id==='f0400000-0000-4000-8000-000000000009')).toHaveLength(1);
});
it('relatos institucionais usam protocolo canônico sem inventar totais de participação',()=>{
 const records=raw('registro-publico.v1');expect(records).toHaveLength(13);
 for(const source of records){
  const parsed=parseRecordSnapshot(source);
  expect(seed).toContain('"snapshot_sha256":"'+recordHash(parsed)+'"');
  expect(parsed.origem_informacao).toContain('[S]');
  expect(parsed.evidencias).toEqual([]);
 }
});
it('manifesto separa papéis sintéticos, fontes e limites financeiros e de governança',()=>{
 expect(manifest.subjects).toHaveLength(9);
 expect(manifest.activities).toHaveLength(14);
 expect(manifest.activities.find((item:{logicalId:string})=>item.logicalId==='forum-demo-S14').state).toBe('programada');
 expect(manifest.collective.status).toBe('pendente');
 expect(manifest.limits.join(' ')).toContain('sem ledger financeiro');
 expect(seed).not.toMatch(/insert into public\.(confirmacoes|apoios|atestacoes_representacao)/);
});
