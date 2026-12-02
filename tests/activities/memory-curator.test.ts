import {expect,it} from 'vitest';
import {requireRealCurator} from '../../operations/memoria-viva/curator.mjs';
it('impede reutilizar Lia demonstrativa para publicar uma trajetória real',()=>{
 expect(()=>requireRealCurator('d0200000-0000-4000-8000-000000000001')).toThrow('demonstrativa');
 expect(()=>requireRealCurator('10000000-0000-4000-8000-000000000001')).not.toThrow();
});
