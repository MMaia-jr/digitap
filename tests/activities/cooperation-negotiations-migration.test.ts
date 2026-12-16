import {readFileSync} from 'node:fs';
import {expect, it} from 'vitest';
const path = new URL('../../supabase/migrations/20261206120000_cooperation_negotiations.sql', import.meta.url);
it('migração preserva eventos, localizadores e FKs históricos e adiciona identidade canônica independente', () => {
 const sql = readFileSync(path, 'utf8');
 expect(sql).toContain('create table public.cooperation_negotiations');
 expect(sql).toContain('id uuid primary key default gen_random_uuid()');
 expect(sql).toContain('unique(negotiation_id,negotiation_sequence)');
 expect(sql).toContain('unique(negotiation_id,request_id)');
 expect(sql).toContain('negotiation_id,version,subject_id');
 expect(sql).not.toMatch(/delete from|truncate|drop table|drop column|set sequence\s*=/i);
 expect(sql).not.toMatch(/drop constraint (capacidades_origem_evento|interesses_origem_evento|cooperation_legacy_reference|cooperation_events_pkey)/i);
 expect(sql).toContain('negotiation_sequence=e.sequence');
 expect(sql).toContain('cooperation_event_locator_seq');
});
it('histórico ambíguo bloqueia backfill; identidades e eventos ficam imutáveis e não públicos', () => {
 const sql = readFileSync(path, 'utf8');
 expect(sql).toContain('COOP_NEGOTIATION_AMBIGUOUS_HISTORY');
 expect(sql.indexOf('COOP_NEGOTIATION_AMBIGUOUS_HISTORY')).toBeLessThan(sql.indexOf('update public.cooperation_events'));
 expect(sql).toContain('before update or delete');
 expect(sql).toContain('enable row level security');
 expect(sql).toContain('revoke all on public.cooperation_negotiations');
 expect(sql).toContain('NEW.negotiation_id');
 expect(sql).toContain('NEW.activity_id is distinct from');
});
it('role declarada pode obter locks sem receber alteração livre da negociação', () => {
 const sql = readFileSync(path, 'utf8');
 expect(sql).toContain('grant update(id) on public.cooperation_negotiations to service_role');
 expect(sql).not.toMatch(/grant\s+update\s+on\s+public\.cooperation_negotiations/i);
 expect(sql).toContain('before update or delete on public.cooperation_negotiations');
 expect(sql).toContain("raise exception 'COOP_NEGOTIATION_IMMUTABLE'");
});
