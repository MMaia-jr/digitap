import {defineConfig} from 'vitest/config';
// Explicit local scratch gate. No stack/remote connection or auto-migration.
export default defineConfig({test:{include:['tests/integration/interpretation-operation-*.database.test.ts'],fileParallelism:false,testTimeout:15000}});
