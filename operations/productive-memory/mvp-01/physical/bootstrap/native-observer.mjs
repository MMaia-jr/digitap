import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
export const collectorPath='/tmp/digitap-mvp01-psql-argv.bin';
export const reviewedObserverShell=String.raw`
DIGITAP_NATIVE_PSQL=$(command -v psql) || exit 125
case "$DIGITAP_NATIVE_PSQL" in /*) ;; *) exit 125;; esac
[ -x "$DIGITAP_NATIVE_PSQL" ] || exit 125
DIGITAP_ARGV_FILE=/tmp/digitap-mvp01-psql-argv.bin
DIGITAP_ARGV_COUNT=0
digitap_argv_begin() {
 DIGITAP_ARGV_PHASE=$1 DIGITAP_ARGV_EXPECTED=$2
 umask 077
 if [ "$1" = bootstrap ]; then
  [ ! -e "$DIGITAP_ARGV_FILE" ] && [ ! -L "$DIGITAP_ARGV_FILE" ] || exit 125
  (set -C; : > "$DIGITAP_ARGV_FILE") || exit 125
 else
  [ -f "$DIGITAP_ARGV_FILE" ] && [ ! -L "$DIGITAP_ARGV_FILE" ] || exit 125
 fi
 [ "$(stat -c %a "$DIGITAP_ARGV_FILE")" = 600 ] || exit 125
 [ "$(stat -c %u "$DIGITAP_ARGV_FILE")" = "$(id -u)" ] || exit 125
 printf '%s\000' MVP01_ARGV_V1 "$1" "$2" "$(id -u)" 600 >> "$DIGITAP_ARGV_FILE" || exit 125
}
psql() {
 DIGITAP_ARGV_COUNT=$((DIGITAP_ARGV_COUNT + 1))
 printf '%s\000' CALL "$(($#+1))" "$DIGITAP_NATIVE_PSQL" "$@" >> "$DIGITAP_ARGV_FILE" || return 125
 if "$DIGITAP_NATIVE_PSQL" "$@"; then digitap_native_status=0; else digitap_native_status=$?; fi
 printf '%s\000' RESULT "$digitap_native_status" >> "$DIGITAP_ARGV_FILE" || return 125
 return "$digitap_native_status"
}
digitap_argv_done() {
 [ "$DIGITAP_ARGV_COUNT" -eq "$DIGITAP_ARGV_EXPECTED" ] || exit 125
 printf '%s\000' DONE "$DIGITAP_ARGV_PHASE" "$DIGITAP_ARGV_COUNT" >> "$DIGITAP_ARGV_FILE" || exit 125
}
`;
export function observeProtectedBootstrap(protectedSource){
 const expected='937d488b7a3c830cca1cf9cbaca6e78be7c3623c0ad5d97e669d822d076e2469';
 if(createHash('sha256').update(protectedSource).digest('hex')!==expected)throw Error('OBSERVED_BOOTSTRAP_SOURCE_MISMATCH');
 const point='if [ -z "${USE_DBMATE:-}" ]; then';
 const begin=String.raw`
digitap_init_count=0; digitap_migration_count=0
for digitap_sql in "$db"/init-scripts/*.sql; do [ -f "$digitap_sql" ] || exit 125; digitap_init_count=$((digitap_init_count+1)); done
for digitap_sql in "$db"/migrations/*.sql; do [ -f "$digitap_sql" ] || exit 125; digitap_migration_count=$((digitap_migration_count+1)); done
[ -f /etc/postgresql.schema.sql ] || exit 125
if [ -z "@{USE_DBMATE:-}" ]; then digitap_expected=$((digitap_init_count+digitap_migration_count+4)); else digitap_expected=4; fi
digitap_argv_begin bootstrap "$digitap_expected"
for digitap_kind in init-scripts migrations; do
 for digitap_sql in "$db"/"$digitap_kind"/*.sql; do
  digitap_hash=$(sha256sum "$digitap_sql") || exit 125
  digitap_hash=@{digitap_hash%% *}
  printf '%s\000' TOPOLOGY "$digitap_kind" "$digitap_sql" "$digitap_hash" >> "$DIGITAP_ARGV_FILE" || exit 125
 done
done
`.replaceAll('@{','${');
 if(protectedSource.split(point).length!==2)throw Error('OBSERVED_BOOTSTRAP_BRANCH_MISMATCH');
 return protectedSource.replace(point,reviewedObserverShell+begin+'\n'+point)+'\ndigitap_argv_done\n';
}
export function parseReviewedArgv(buffer,{phase,expected,markers=[],topology}={}){
 const fail=()=>{throw Error('MVP01_REVIEWED_ARGV_INVALID');};
 if(!Buffer.isBuffer(buffer)||buffer.length===0||buffer.at(-1)!==0||!['bootstrap','probe','readback'].includes(phase)||!Number.isInteger(expected)||expected<1)fail();
 const text=buffer.toString('utf8');for(const m of markers)if(text.includes(m)||text.includes(encodeURIComponent(m))||text.includes(Buffer.from(m).toString('base64')))fail();
 const t=text.split('\0');t.pop();let i=0;const take=()=>{if(i>=t.length)fail();return t[i++];};
 if(take()!=='MVP01_ARGV_V1'||take()!==phase||take()!==String(expected))fail();const uid=take();if(!/^\d+$/.test(uid)||take()!=='600')fail();
 const entries=[];while(t[i]==='TOPOLOGY'){i++;const kind=take(),path=take(),sha256=take();if(!['init-scripts','migrations'].includes(kind)||!path.startsWith('/docker-entrypoint-initdb.d/'+kind+'/')||!path.endsWith('.sql')||!/^[a-f0-9]{64}$/.test(sha256))fail();entries.push({kind,path,sha256});}
 if(phase==='bootstrap'&&(!Array.isArray(topology)||JSON.stringify(entries)!==JSON.stringify(topology)))fail();
 let calls=0;const statuses=[];
 while(t[i]==='CALL'){
  i++;const n=Number(take());if(!Number.isInteger(n)||n<1||n>100)fail();const args=[];for(let k=0;k<n;k++)args.push(take());
  if(args.some(v=>/[\r\n]/.test(v)||/(?:ALTER|CREATE)\s+(?:USER|ROLE).*PASSWORD|^--password(?:=|$)|^-W$|postgres(?:ql)?:\/\//i.test(v))||!/^\/.*\/psql$/.test(args[0])||!args.includes('--no-password'))fail();
  if(take()!=='RESULT')fail();const status=Number(take());if(!Number.isInteger(status)||status<0||status>255||[125,126,127].includes(status))fail();statuses.push(status);calls++;
 }
 if(take()!=='DONE'||take()!==phase||take()!==String(calls)||calls!==expected||i!==t.length)fail();
 const expectedStatuses=phase==='probe'?[0,2,0,3,0,0]:Array(expected).fill(0);
 if(JSON.stringify(statuses)!==JSON.stringify(expectedStatuses))fail();
 return {phase,calls,uid:Number(uid),mode:'600',statuses,topology:entries,coverage:'REVIEWED_NATIVE_CLIENTS'};
}
export function splitReviewedArgv(buffer){
 const magic=Buffer.from('MVP01_ARGV_V1\0'),parts=[];let at=0;
 while(at<buffer.length){if(!buffer.subarray(at,at+magic.length).equals(magic))throw Error('MVP01_ARGV_FRAME');const end=buffer.indexOf(magic,at+magic.length);parts.push(buffer.subarray(at,end<0?buffer.length:end));at=end<0?buffer.length:end;}
 return parts;
}
// Derive receipt fields from copied bytes; still validates all calls/statuses.
export function reviewedArgvManifest(buffer,branch,markers=[]){
 if(!['unset','set'].includes(branch))throw Error('MVP01_ARGV_BRANCH');
 const frames=splitReviewedArgv(buffer);if(frames.length!==3)throw Error('MVP01_ARGV_PHASES');
 const t=frames[0].toString('utf8').split('\0'),topology=[];let i=5;
 while(t[i]==='TOPOLOGY'){topology.push({kind:t[i+1],path:t[i+2],sha256:t[i+3]});i+=4;}
 if(!topology.some(x=>x.kind==='init-scripts')||!topology.some(x=>x.kind==='migrations'))throw Error('MVP01_ARGV_TOPOLOGY');
 const count=branch==='set'?4:topology.length+4;
 const parsed=['bootstrap','probe','readback'].map((phase,index)=>parseReviewedArgv(frames[index],{phase,expected:index===0?count:index===1?6:1,markers,topology:index===0?topology:undefined}));
 if(parsed.some(x=>x.uid!==parsed[0].uid))throw Error('MVP01_ARGV_OWNER');
 return {argvCoverage:'REVIEWED_NATIVE_CLIENTS',collectorOwnerUid:parsed[0].uid,collectorMode:'600',expectedReviewedCalls:count+7,topology};
}
