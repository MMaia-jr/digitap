'use strict';
function browserLaunchOptions(parentEnv,privateDirectory){
 if(typeof privateDirectory!=='string'||!privateDirectory)throw new Error('PRIVATE_DIRECTORY_REQUIRED');
 return {headless:true,chromiumSandbox:true,env:{PATH:parentEnv.PATH||'/usr/bin:/bin',HOME:privateDirectory,TMPDIR:privateDirectory,LANG:'pt_BR.UTF-8'},...(parentEnv.BROWSER_PATH?{executablePath:parentEnv.BROWSER_PATH}:{})};
}
module.exports={browserLaunchOptions};
