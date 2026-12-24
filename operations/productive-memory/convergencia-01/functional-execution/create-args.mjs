import {createHash} from 'node:crypto';
import {observeProtectedBootstrap} from '../../mvp-01/physical/bootstrap/native-observer.mjs';
import {createMvpArgs,namespace as mvpNamespace} from '../../mvp-01/physical/bootstrap/create-args-mvp.mjs';
export const nativeBootstrapIdentity=Object.freeze({
 image:'sha256:7bd84e6a1d5322c7b864b9751873a0ac50f48df3f20a776e88114eadb2948fc0',
 sourceSha256:'eb6a57848a73dfbc3b8e40edbadcc7a933f1099ac62cef8c138a18115655b745'
});
// Preparation only: never executes a command or admits a runtime mount.
export function protectNativeBootstrap(source,image){
 if(image!==nativeBootstrapIdentity.image||typeof source!=='string'||createHash('sha256').update(source).digest('hex')!==nativeBootstrapIdentity.sourceSha256)throw Error('NATIVE_BOOTSTRAP_SOURCE_MISMATCH');
 const passwordLine="\tpsql -v ON_ERROR_STOP=1 --no-password --no-psqlrc -U postgres -c \"ALTER USER supabase_admin WITH PASSWORD '$PGPASSWORD'\"";
 if(source.split(passwordLine).length!==3)throw Error('NATIVE_BOOTSTRAP_BRANCH_MISMATCH');
 const protectedCall=String.raw`	digitap_private_psql -v ON_ERROR_STOP=1 --no-password --no-psqlrc -U postgres <<'DIGITAP_PRIVATE_PASSWORD'
\getenv digitap_bootstrap_password PGPASSWORD
ALTER USER supabase_admin WITH PASSWORD :'digitap_bootstrap_password';
\unset digitap_bootstrap_password
DIGITAP_PRIVATE_PASSWORD`.replace('\\t','\t');
 let out=source.replaceAll(passwordLine,protectedCall);
 const leading='\tpsql -v ON_ERROR_STOP=1 --no-password --no-psqlrc -U supabase_admin <<EOSQL';
 if(out.split(leading).length!==3)throw Error('NATIVE_BOOTSTRAP_ROLE_BRANCH_MISMATCH');
 out=out.replaceAll(leading,leading.replace('psql','digitap_private_psql'));
 const postinit='\tpsql -v ON_ERROR_STOP=1 --no-password --no-psqlrc -U supabase_admin -f "$postinit"';
 if(out.split(postinit).length!==2)throw Error('NATIVE_BOOTSTRAP_POSTINIT_MISMATCH');
 out=out.replace(postinit,postinit.replace('psql','digitap_private_psql'));
 const helper=String.raw`
# Fail before expanding credentials if tracing was requested by the caller.
case "$-" in *x*) printf '%s\n' 'DIGITAP_BOOTSTRAP_TRACE_DENIED' >&2; exit 1;; esac
# Only credential-bearing psql sessions get these options. Other migration
# clients inherit the original audit policy; no persistent logging changes.
digitap_private_psql() {
 if PGOPTIONS='-c log_statement=none -c log_duration=off -c log_min_duration_statement=-1 -c log_min_duration_sample=-1 -c log_min_error_statement=panic -c log_parameter_max_length=0 -c log_parameter_max_length_on_error=0 -c pgaudit.log=none' psql "$@" >/dev/null 2>&1; then
  return 0
 else
  printf '%s\n' 'DIGITAP_BOOTSTRAP_PASSWORD_FAILED' >&2
  return 1
 fi
}
`;
 out=out.replace('set -eu\n','set -eu\n'+helper);
 return out;
}

const project='digitap-convergencia01-20261210';
export function createArgs(role,s,p){
 if(p.project===mvpNamespace)return createMvpArgs(role,s,p);
 if(p.project!==project||s.container_name!==project+'-'+role)throw Error('VIVA01_CREATE_SCOPE');
 const out=['container','create','--pull=never','--name',s.container_name,'--hostname',s.hostname,'--network',project+'-network','--restart','no','--security-opt','no-new-privileges:true','--pids-limit',String(s.pids_limit),'--memory',s.mem_limit,'--cpus',String(s.cpus)];
 for(const [key,value] of Object.entries(s.labels))out.push('--label',key+'='+value);
 for(const alias of s.networks.local.aliases)out.push('--network-alias',alias);
 for(const m of s.volumes??[])out.push('--mount',`type=volume,source=${project}-${m.source},target=${m.target}`);
 for(const b of s.ports??[])out.push('--publish',`${b.host_ip}:${b.published}:${b.target}/tcp`);
 if(s.user)out.push('--user',s.user);
 if(s.healthcheck){out.push('--health-cmd',s.healthcheck.test.slice(1).join(' '),'--health-interval',s.healthcheck.interval,'--health-timeout',s.healthcheck.timeout,'--health-retries',String(s.healthcheck.retries));}
 out.push('--env-file',p.root+'inputs/'+role+'.env');
 if(s.entrypoint)out.push('--entrypoint',s.entrypoint[0]);
 out.push(s.image,...s.entrypoint?.slice(1)??[],...s.command??[]);return out;
}

export {nativeSecrecyReceiptGate} from '../../mvp-01/physical/bootstrap/admission-gate.mjs';

export function protectObservedNativeBootstrap(source,image){
 return observeProtectedBootstrap(protectNativeBootstrap(source,image));
}
