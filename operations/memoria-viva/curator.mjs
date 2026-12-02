import {isDemonstrationSubject} from '../../src/lib/territory/demonstration.ts';
/** The native account's email alone does not establish the identity of its selected presence. */
export function requireRealCurator(subjectId){
 if(typeof subjectId!=='string'||! /^[a-f0-9-]{36}$/.test(subjectId))throw Error('Presença inválida.');
 if(isDemonstrationSubject(subjectId))throw Error('Uma persona demonstrativa nunca pode ser reutilizada como identidade real.');
 return subjectId;
}
