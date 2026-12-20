import {bootG3} from './boot.mjs';

const handle=await bootG3((name:string)=>Deno.env.get(name),()=>import('./runtime.mjs'),
  (diagnostic:object)=>{
    const message=JSON.stringify(diagnostic);
    if('receipt' in diagnostic)console.info(message);
    else console.error(message);
  });
Deno.serve(handle);
