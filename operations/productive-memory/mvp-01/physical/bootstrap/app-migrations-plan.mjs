import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {namespace} from './create-args-mvp.mjs';
export const inventorySha256='fc260ad0272fa332e912412d11254a3474654c8c4eb965074fd7c95d7fb90427';
export const bundleSha256='20ac11549ac5b294766e754dac4ea73709a4bed858f3e73fbd4e96883cbfe79b';
const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
export function applicationMigrationCommand(ownerUid){
 if(!Number.isInteger(ownerUid)||ownerUid<0)throw Error('MVP01_MIGRATION_OWNER');
 const bytes=readFileSync(new URL('./app-migrations-inventory.json',import.meta.url));
 if(sha(bytes)!==inventorySha256)throw Error('MVP01_MIGRATION_INVENTORY_CHANGED');
 const inventory=JSON.parse(bytes),bundle=readFileSync(new URL('./app-migrations.sql',import.meta.url));
 if(inventory.count!==26||inventory.migrations.length!==26||sha(bundle)!==bundleSha256||inventory.bundle.sha256!==bundleSha256)throw Error('MVP01_MIGRATION_BUNDLE_CHANGED');
 for(const item of inventory.migrations)if(!/^supabase\/migrations\/\d{14}_[A-Za-z0-9_]+\.sql$/.test(item.path)||sha(readFileSync(new URL('../../../../../'+item.path,import.meta.url)))!==item.sha256)throw Error('MVP01_MIGRATION_SOURCE_CHANGED');
 const sql=bundle.toString('utf8'),delimiter='MVP01_FROZEN_APPLICATION_SQL';if(sql.includes(delimiter))throw Error('MVP01_SQL_DELIMITER');
 return {state:'PREPARED_REQUIRES_NEW_NAMESPACE_NATIVE_BOOTSTRAP_AND_AUTH_STORAGE_GATES',argv:['exec','--user',String(ownerUid),'-i',namespace+'-db','sh','-s'],stdin:`set -eu
case "$-" in *x*) exit 91;; esac
export PGPASSWORD="$POSTGRES_PASSWORD"
exec psql -X --no-psqlrc --no-password -h 127.0.0.1 -p 5432 -U postgres -d postgres -v ON_ERROR_STOP=1 <<'${delimiter}'
${sql}
${delimiter}
`,expectedExit:0,timeoutMs:120000,migrations:26,bundleSha256,inventorySha256};
}
