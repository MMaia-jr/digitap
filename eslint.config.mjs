import {defineConfig,globalIgnores} from 'eslint/config';
import nextVitals from 'eslint-config-next/core-web-vitals';
import nextTs from 'eslint-config-next/typescript';
// Preserve the suspended, deliberately falsified prototype byte-for-byte. Its
// historical test artifact is outside the production/permanent GREEN lint gate.
export default defineConfig([...nextVitals,...nextTs,{
 // These frozen preflight artifacts execute as CommonJS, including serialized
 // node -e children. Keep their approved bytes/hashes and all other lint rules.
 files:[
  'operations/eng-02-2/seccomp-baseline/runtime-01/payload.cjs',
  'operations/eng-02-2/seccomp-baseline/runtime-01/payload.test.cjs',
  'operations/eng-02-2/seccomp-baseline/runtime-02/payload.cjs',
 ],
 rules:{'@typescript-eslint/no-require-imports':'off'},
},globalIgnores(['.next/**','.next-mvp01/**','.npm-cache/**','.playwright-browsers/**','.playwright-results/**','node_modules/**','next-env.d.ts','operations/garagem30-g5-dispatch/prototype/prototype.test.ts'])]);
