import {defineConfig,globalIgnores} from 'eslint/config';
import nextVitals from 'eslint-config-next/core-web-vitals';
import nextTs from 'eslint-config-next/typescript';
// Preserve the suspended, deliberately falsified prototype byte-for-byte. Its
// historical test artifact is outside the production/permanent GREEN lint gate.
export default defineConfig([...nextVitals,...nextTs,globalIgnores(['.next/**','.npm-cache/**','.playwright-browsers/**','.playwright-results/**','node_modules/**','next-env.d.ts','operations/garagem30-g5-dispatch/prototype/prototype.test.ts'])]);
