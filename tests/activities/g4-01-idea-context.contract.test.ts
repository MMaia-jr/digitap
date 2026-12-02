import {expect,it,vi} from 'vitest';
vi.mock('server-only',()=>({}));
import {holderContext,projectProposalContext} from '../../src/lib/proposals/context.server';
// Previous route contract is preserved byte-for-byte under operations/.../historical.
// It allowed immediate legacy interpretation, superseded by explicit operation admission.
it('acesso por colaboração não autoriza transmitir conhecimento privado de terceiros',()=>{
 const full={subjectId:'own',capabilities:[{subjectId:'own',description:'OWN',source:'capacidades'},{subjectId:'other',description:'FOREIGN'}],projects:[{access:'owner',ownerSubjectId:'own',title:'Own project'},{access:'colaboracao_ativa',ownerSubjectId:'other',title:'FOREIGN PRIVATE PROJECT'}],needs:[{ownerSubjectId:'own',description:'Own need'},{ownerSubjectId:'other',description:'FOREIGN NEED'}],realizations:[{subjectId:'own',description:'Own realization'},{subjectId:'other',description:'FOREIGN REALIZATION'}],matches:[{reason:'FOREIGN MATCH'}]} as unknown as Parameters<typeof holderContext>[0];
 const own=holderContext(full);expect(own.projects).toHaveLength(1);expect(own.capabilities).toHaveLength(1);expect(own.needs).toHaveLength(1);expect(own.realizations).toHaveLength(1);expect(own.matches).toEqual([]);
 expect(JSON.stringify(projectProposalContext(own))).not.toContain('FOREIGN');expect(full.projects).toHaveLength(2);
});
it('projeção para o modelo não inclui IDs, escopos ou fonte privada de outro titular',()=>{
 const full={subjectId:'own',capabilities:[],projects:[{recordType:'project',projectId:'secret-id',ownerSubjectId:'own',source:'projetos',access:'owner',authorizedScope:'titular_do_projeto',title:'Oficina',description:'Descrição',year:2026}],needs:[],realizations:[],matches:[]} as Parameters<typeof holderContext>[0];
 const projection=projectProposalContext(holderContext(full));expect(projection.projects[0]).toEqual({title:'Oficina',description:'Descrição',year:2026,provenance:{source:'projetos'}});expect(JSON.stringify(projection)).not.toMatch(/secret-id|authorizedScope|ownerSubjectId/);
});
