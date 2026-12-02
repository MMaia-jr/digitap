import {expect,it} from 'vitest';
import {findCapabilityMatches} from '../../src/lib/capabilities/matching';
it('não sugere pessoa sintética para necessidade real nem o inverso',()=>{
 const c={id:'cap',subjectId:'person',subjectName:'Pessoa',description:'Capacidade declarada',category:'tecnologia' as const,conditions:'',visibility:'publica',status:'ativa',synthetic:true};
 const n={id:'need',projectId:'project',projectTitle:'Acervo real',description:'Necessidade declarada',categories:['tecnologia' as const],conditions:'',visibility:'visivel',status:'aberta',synthetic:false};
 expect(findCapabilityMatches([c],[n])).toEqual([]);
 expect(findCapabilityMatches([{...c,synthetic:false}],[{...n,synthetic:true}])).toEqual([]);
 expect(findCapabilityMatches([c],[{...n,synthetic:true}])).toHaveLength(1);
});
