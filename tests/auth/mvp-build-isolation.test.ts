import {afterEach,describe,expect,it,vi} from 'vitest';
import {readFileSync} from 'node:fs';

afterEach(()=>{vi.unstubAllEnvs();vi.resetModules();});
describe('MVP build directory isolation',()=>{
 it('bounds the native frontend heap without inheriting arbitrary preload options',()=>{
  const branch=readFileSync('scripts/e2e-server.mjs','utf8').split('}else if(mvp){')[1]?.split('}else if(convergence){')[0];
  expect(branch).toContain("NODE_OPTIONS:'--max-old-space-size=2048'");
  expect(branch).not.toContain('process.env.NODE_OPTIONS');
 });
 it('uses a separate build directory only for the disposable MVP profile',async()=>{
  vi.stubEnv('DIGITAP_MVP01','1');
  const {default:config}=await import('../../next.config');
  expect(config.distDir).toBe('.next-mvp01');
 });
 it.each(['','0','true'])('preserves the normal build directory for %s',async(value)=>{
  vi.stubEnv('DIGITAP_MVP01',value);
  const {default:config}=await import('../../next.config');
  expect(config.distDir??'.next').toBe('.next');
 });
});
