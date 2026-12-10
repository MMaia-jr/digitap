const {test}=require('node:test'),assert=require('node:assert/strict');
const {browserLaunchOptions}=require('../browser-launch.cjs');
test('Chromium exige sandbox e ambiente filho mínimo',()=>{
 const options=browserLaunchOptions({PATH:'/bin',HOME:'/private/home',TOKEN:'private',DATABASE_URL:'private',BROWSER_PATH:'/approved/chromium'},'/private/tmp/pv02-owned');
 assert.equal(options.chromiumSandbox,true);assert.equal(options.headless,true);assert.equal(options.executablePath,'/approved/chromium');
 assert.deepEqual(Object.keys(options.env).sort(),['HOME','LANG','PATH','TMPDIR']);assert.equal(options.env.HOME,'/private/tmp/pv02-owned');assert.equal(options.env.TMPDIR,'/private/tmp/pv02-owned');
 assert.ok(!JSON.stringify(options).includes('private/home'));assert.ok(!Object.hasOwn(options,'args'));assert.ok(!Object.hasOwn(options,'ignoreDefaultArgs'));
});
test('launcher não inventa caminho pessoal de navegador',()=>{assert.ok(!Object.hasOwn(browserLaunchOptions({},'/tmp/owned'),'executablePath'));});
