// Reuses the native CDP mechanism proved by territory-ascii QA; never launches a browser.
export function nativeBrowserTest(base,endpoint,{required=false}={}){
 if(required&&!endpoint)throw Error('NATIVE_BROWSER_REQUIRED');
 if(endpoint&&endpoint!=='http://127.0.0.1:9331')throw Error('UNAUTHORIZED_BROWSER_ENDPOINT');
 return endpoint?base.extend({browser:async({playwright},provideBrowser)=>{
  const browser=await playwright.chromium.connectOverCDP(endpoint,{noDefaults:true});
  try{await provideBrowser(browser);}finally{await browser.close();}
 }}):base;
}
