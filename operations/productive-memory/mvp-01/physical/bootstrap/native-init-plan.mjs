import {namespace} from './create-args-mvp.mjs';
export const nativeDataDirectory='/var/lib/postgresql/data/r1-native';
// Sets restrictive umask BEFORE PostgreSQL invokes the packaged getkey script.
// Public argv only; native entrypoint retains its privilege drop and init logic.
export const nativeInitEntrypoint=Object.freeze(['sh','-c','umask 077; exec docker-entrypoint.sh "$@"','digitap-mvp01-native-init']);
export const nativeInitCommand=Object.freeze(['postgres','-D','/etc/postgresql','-c','data_directory='+nativeDataDirectory,'-c','listen_addresses=*','-c','cron.launch_active_jobs=off']);
export const requiredNativeEnv=Object.freeze({PGDATA:nativeDataDirectory,POSTGRES_HOST:'/var/run/postgresql',POSTGRES_USER:'supabase_admin',POSTGRES_DB:'postgres'});
export const nativeRootKey=Object.freeze({path:'/etc/postgresql-custom/pgsodium_root.key',mode:'600',owner:'postgres:postgres',generation:'packaged getkey script generates32random bytes encoded64hex only if missing; inherited umask077',preexistingKeyAllowed:false,copyRequired:false});
export function nativeInitMetadataCommand(branch){
 if(!['unset','set'].includes(branch))throw Error('NATIVE_INIT_BRANCH');
 const name=namespace+(branch==='set'?'-probe-db':'-db');
 return {argv:['exec','-i',name,'sh','-s'],stdin:`set -eu
[ "$PGDATA" = /var/lib/postgresql/data/r1-native ]
[ ! -L /etc/postgresql-custom/pgsodium_root.key ]
[ -f /etc/postgresql-custom/pgsodium_root.key ]
[ "$(stat -c %a /etc/postgresql-custom/pgsodium_root.key)" = 600 ]
[ "$(stat -c %u /etc/postgresql-custom/pgsodium_root.key)" = "$(id -u postgres)" ]
[ "$(stat -c %g /etc/postgresql-custom/pgsodium_root.key)" = "$(id -g postgres)" ]
[ "$(wc -c < /etc/postgresql-custom/pgsodium_root.key)" -eq 64 ]
LC_ALL=C grep -Eq '^[0-9a-f]{64}$' /etc/postgresql-custom/pgsodium_root.key
stat -c '%n %u %g %a %s' /etc/postgresql-custom/pgsodium_root.key
printf '%s\\n' MVP01_NATIVE_INIT_METADATA_OK
`,expectedExit:0,timeoutMs:10000};
}
