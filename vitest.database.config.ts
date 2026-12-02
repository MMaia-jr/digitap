import { defineConfig } from 'vitest/config';
// The excluded file preserves the old HTTP/strong-revocation experiment unchanged.
// Its current replacement is the explicit scratch gate test:interpretation:db.
// Never part of default unit/component run. Requires an isolated real stack.
export default defineConfig({test:{include:['tests/security/database.test.ts','tests/integration/**/*.test.ts'],fileParallelism:false,exclude:['tests/integration/e4-subject-revocation.database.test.ts']}});
