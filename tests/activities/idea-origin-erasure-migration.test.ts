import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
const migration=new URL('../../supabase/migrations/20261202233000_idea_origin_erasure.sql',import.meta.url);
it('purge fica na fronteira DELETE persistida com definer restrito e sem permissões novas',()=>{
 const sql=readFileSync(migration,'utf8');
 expect(sql).toMatch(/security definer/i);
 expect(sql).toMatch(/set search_path = pg_catalog/i);
 expect(sql).toMatch(/after delete on public\.ideias_privadas/i);
 expect(sql).toMatch(/for each row execute function public\.erase_idea_origin_snapshot\(\)/i);
 expect(sql).toMatch(/revoke all on function public\.erase_idea_origin_snapshot\(\) from public, anon, authenticated/i);
 expect(sql).not.toMatch(/grant |disable trigger|disable row level|insert into|delete from/i);
});
it('limita ator, tipo, ideia normalizada e campo removido; legado JSON inválido não aborta',()=>{
 const sql=readFileSync(migration,'utf8');
 expect(sql).toMatch(/c\.auth_user_id = old\.owner_id/i);
 expect(sql).toMatch(/e\.executada_por_conta_id = c\.id/i);
 expect(sql).toMatch(/e\.objeto_tipo = 'atividade'/i);
 expect(sql).toMatch(/e\.acao = 'atividade_criada_de_ideia'/i);
 expect(sql).toMatch(/metadata->>'tipo'[^;]*'conversao-ideia\.v1'/i);
 expect(sql).toMatch(/lower\(metadata->>'idea_id'\) = old\.id::text/i);
 expect(sql).toMatch(/exception when data_exception then\s+continue/i);
 expect(sql).toMatch(/jsonb_typeof\(metadata\) = 'object'/i);
 expect(sql).toMatch(/set justificativa_restrita = \(metadata - 'origin_snapshot'\)::text/i);
 expect(sql).toMatch(/where id = event\.id/i);
 expect(sql).toMatch(/for update of e/i);
});
