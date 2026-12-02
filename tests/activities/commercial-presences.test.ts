import {it,expect,vi} from 'vitest';
vi.mock('server-only',()=>({}));
import {commercialPresence} from '../../src/lib/commerce/presences.server';
it('usa vínculo e escopos de representante, sem alterar titularidade/autoria do sujeito',async()=>{const query=vi.fn().mockResolvedValue({rows:[{id:'org',tipo:'organizacao',conta_id:'representative',papel_vinculo:'representante',escopos:['ler_privado','editar','enviar'],nome_publico:'Empresa'}]});const p=await commercialPresence({query},'auth','10000000-0000-4000-8000-000000000001','send');expect(p?.conta_id).toBe('representative');expect(query.mock.calls[0][0]).toContain("'representante'");expect(query.mock.calls[0][1]).toContain('enviar');});
it('não confunde ler privado com assumir compromisso',async()=>{const query=vi.fn().mockResolvedValue({rows:[]});expect(await commercialPresence({query},'auth','10000000-0000-4000-8000-000000000001','send')).toBeNull();expect(query.mock.calls[0][1]).toContain('enviar');});
