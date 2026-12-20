const response=(status,stage)=>()=>new Response(null,{status,headers:{
 'Cache-Control':'no-store','X-Digitap-G3-Stage':stage,
}});

const bootChecks=new Map([
 ['G3_PROJECT',['beta-identity','project']],
 ['G3_WINDOW',['configuration','window']],
 ['G3_WORK_WINDOW',['configuration','clients']],
 ['G3_WORK_BINDING',['configuration','client-binding']],
 ['G3_PUBLISHABLE_KEY',['configuration','publishable-key']],
 ['G3_GENERATED_LINK',['configuration','generated-link']],
 ['G3_HOLDER_EMAIL',['configuration','holder-email']],
 ['G3_OIDC_KEY',['cryptography','signing-key']],
 ['G3_DATABASE',['sql','configuration']],
]);

/** @param {(name: string) => string|undefined} env */
export async function bootG3(env, load, report){
 const rejected=(category,check)=>{
  report({stage:'boot-rejected',category,check});
  return response(503,'boot-rejected');
 };
 try{
  if(env('G3_ENABLED')!=='true')return response(404,'closed');
 }catch{return rejected('configuration','environment');}
 let runtime;
 try{runtime=await load();}catch{return rejected('deno-dependencies','module-load');}
 try{return runtime.createRuntime(env,report);}
 catch(error){
  const [category,check]=bootChecks.get(error?.message)??['runtime','initialization'];
  return rejected(category,check);
 }
}
