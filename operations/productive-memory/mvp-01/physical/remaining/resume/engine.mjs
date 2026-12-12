// Fixed one-shot MVP sequence. Existing supervisor owns Next; this engine owns only gates/rollback.
export const principalId='390267b47efcda0a6562dfed3dfc736a608655ac705f3ab622643b4ca5b76014';
export const newRoles=Object.freeze(['probe-db','auth','storage','rest','kong']);
const phases=Object.freeze(['admit','nativeUnset','nativeSet','secrecy','nativeSchema','migrate','runtime','application','journey','qa','human']);
export async function execute(io){
 const result={status:'RUNNING',passed:[]};
 try{for(const stage of phases){result.stage=stage;const r=await io[stage]();if(r?.pass!==true)throw Error('GATE_FAILED');result.passed.push(stage);}result.status='TECHNICAL_QA_COMPLETE_HUMAN_ACCEPTANCE_NOT_INFERRED';}
 catch(error){result.failedStage=result.stage;result.status='FAIL';if(typeof error?.resumeCode==='string'&&/^[A-Z0-9_]{1,80}$/.test(error.resumeCode))result.reason=error.resumeCode;}
 finally{try{const r=await io.rollback();result.rollbackPassed=r?.pass===true;if(!result.rollbackPassed)result.status='ROLLBACK_BLOCKED';}catch{result.rollbackPassed=false;result.status='ROLLBACK_BLOCKED';}}
 return result;
}
export function bindNative(recipe,role,id,registeredProbe){
 if(role==='probe-db'&&[principalId,'9b5294a8a7a001c1d69500f09231dac7e718fcb08e55d9ad2fe52453c93c33e7','f73a32c536098df875bdabaf33be2479d7157795b1687621eb73a8e8da98604e'].includes(id))throw Error('NATIVE_ID_BINDING');
 if(role!=='db'&&role!=='probe-db'||role==='db'&&id!==principalId||role==='probe-db'&&(id!==registeredProbe||!/^[a-f0-9]{64}$/.test(id??'')))throw Error('NATIVE_ID_BINDING');
 const argv=[...recipe.argv],name='digitap-mvp01-homolog-20261210-'+role,index=argv.indexOf(name);
 if(index<1||argv.indexOf(name,index+1)!==-1)throw Error('NATIVE_RECIPE_TARGET');argv[index]=id;return{...recipe,argv};
}
