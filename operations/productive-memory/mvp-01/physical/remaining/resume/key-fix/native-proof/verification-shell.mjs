// Same native proof, with bounded per-condition diagnostics. No key bytes are emitted.
export const consumerFailureCodes=Object.freeze(['MVP01_CONSUMER_UID','MVP01_CONSUMER_GID','MVP01_POSTMASTER_NAME','MVP01_POSTMASTER_NAME_READ','MVP01_POSTMASTER_EXE_READ','MVP01_POSTMASTER_EXE','MVP01_POSTMASTER_EXE_HASH_READ','MVP01_POSTMASTER_EXE_HASH','MVP01_POSTMASTER_UID','MVP01_POSTMASTER_GID','MVP01_KEY_TYPE','MVP01_KEY_OWNER','MVP01_KEY_MODE','MVP01_KEY_IDENTITY','MVP01_KEY_SIZE','MVP01_KEY_READABILITY','MVP01_KEY_READ','MVP01_KEY_HASH','MVP01_PROOF_TYPE','MVP01_PROOF_OWNER','MVP01_PROOF_MODE','MVP01_PROOF_READ','MVP01_PROOF_HASH','MVP01_OBSERVATION_FORMAT']);
export function validateRegularizationProof(p,expected){
 if(!p||p.sha256!==expected||!/^\d+:\d+:100:101:64:1$/.test(p.before??'')||p.before!==p.after||p.modeBefore!=='640'||p.modeAfter!=='600'||p.uid!==100||p.gid!==101)throw Error('MVP01_REGULARIZATION_PROOF');
 return{before:p.before,after:p.after,sha256:expected,modeBefore:'640',modeAfter:'600',uid:100,gid:101};
}
export function parseConsumerObservations(text){const out={};for(const line of text.split('\n')){const m=line.match(/^MVP01_OBS (exec_uid|exec_gid|pid1_uid|pid1_gid|pid1_name_matches|pid1_name_class|pid1_executable_matches|pid1_executable_hash_matches|key_identity) ([0-9]+(?::[0-9]+){0,5})$/);if(m)out[m[1]]=m[2];}return out;}
export function existingKeyVerificationShell(keySha,proofSha,keyIdentity){
 if(!/^[a-f0-9]{64}$/.test(keySha??'')||!/^[a-f0-9]{64}$/.test(proofSha??''))throw Error('EXPECTED_NATIVE_FINGERPRINTS_REQUIRED');
 if(!/^\d+:\d+:100:101:64:1$/.test(keyIdentity??''))throw Error('EXPECTED_NATIVE_IDENTITY_REQUIRED');
 return String.raw`set -eu
fail(){ printf '%s\n' "$1" >&2; exit 1; }
observe(){ case "$2" in ''|*[!0-9:]*) fail MVP01_OBSERVATION_FORMAT;; esac; printf 'MVP01_OBS %s %s\n' "$1" "$2"; }
u=$(id -u 2>/dev/null) || fail MVP01_CONSUMER_UID; observe exec_uid "$u"; [ "$u" = 100 ] || fail MVP01_CONSUMER_UID
g=$(id -g 2>/dev/null) || fail MVP01_CONSUMER_GID; observe exec_gid "$g"; [ "$g" = 101 ] || fail MVP01_CONSUMER_GID
comm=$(cat /proc/1/comm 2>/dev/null) || fail MVP01_POSTMASTER_NAME_READ
# The pinned Nix package execs .postgres-wrapped. comm is diagnostic, never an authority grant.
case "$comm" in postgres) observe pid1_name_matches 1; observe pid1_name_class 1;; .postgres-wrapp) observe pid1_name_matches 0; observe pid1_name_class 2;; *) observe pid1_name_matches 0; observe pid1_name_class 0;; esac
u=$(awk '/^Uid:/{printf "%s:%s:%s:%s",$2,$3,$4,$5}' /proc/1/status 2>/dev/null) || fail MVP01_POSTMASTER_UID; observe pid1_uid "$u"; [ "$u" = 100:100:100:100 ] || fail MVP01_POSTMASTER_UID
g=$(awk '/^Gid:/{printf "%s:%s:%s:%s",$2,$3,$4,$5}' /proc/1/status 2>/dev/null) || fail MVP01_POSTMASTER_GID; observe pid1_gid "$g"; [ "$g" = 101:101:101:101 ] || fail MVP01_POSTMASTER_GID
exe=$(readlink /proc/1/exe 2>/dev/null) || fail MVP01_POSTMASTER_EXE_READ
if [ "$exe" = /nix/store/fwykqa48axyn9frdzwpz0rjyqbx5s861-postgresql-and-plugins-17.11/bin/.postgres-wrapped ]; then observe pid1_executable_matches 1; else observe pid1_executable_matches 0; fail MVP01_POSTMASTER_EXE; fi
exe_hash=$(sha256sum /proc/1/exe 2>/dev/null) || fail MVP01_POSTMASTER_EXE_HASH_READ
exe_hash=@{exe_hash%% *}
if [ "$exe_hash" = 344c4f5ad678c0dcefc48590c9bd532fb45b3472d40cae9e6b19e5d98dcd9ddf ]; then observe pid1_executable_hash_matches 1; else observe pid1_executable_hash_matches 0; fail MVP01_POSTMASTER_EXE_HASH; fi
KEY=/etc/postgresql-custom/pgsodium_root.key
PROOF=/tmp/digitap-mvp01-key-mode-proof.json
[ -f "$KEY" ] && [ ! -L "$KEY" ] || fail MVP01_KEY_TYPE
[ "$(stat -c %u "$KEY" 2>/dev/null)" = 100 ] && [ "$(stat -c %g "$KEY" 2>/dev/null)" = 101 ] || fail MVP01_KEY_OWNER
[ "$(stat -c %a "$KEY" 2>/dev/null)" = 600 ] || fail MVP01_KEY_MODE
[ "$(stat -c %s "$KEY" 2>/dev/null)" = 64 ] && [ "$(stat -c %h "$KEY" 2>/dev/null)" = 1 ] || fail MVP01_KEY_SIZE
identity=$(stat -c '%d:%i:%u:%g:%s:%h' "$KEY" 2>/dev/null) || fail MVP01_KEY_IDENTITY
observe key_identity "$identity"
[ "$identity" = '@KEY_IDENTITY@' ] || fail MVP01_KEY_IDENTITY
[ -r "$KEY" ] || fail MVP01_KEY_READABILITY
key_hash=$(sha256sum "$KEY" 2>/dev/null) || fail MVP01_KEY_READ
key_hash=@{key_hash%% *}
[ "$key_hash" = '@KEY_SHA@' ] || fail MVP01_KEY_HASH
[ -f "$PROOF" ] && [ ! -L "$PROOF" ] || fail MVP01_PROOF_TYPE
[ "$(stat -c %u "$PROOF" 2>/dev/null)" = 100 ] && [ "$(stat -c %g "$PROOF" 2>/dev/null)" = 101 ] || fail MVP01_PROOF_OWNER
[ "$(stat -c %a "$PROOF" 2>/dev/null)" = 600 ] || fail MVP01_PROOF_MODE
proof_hash=$(sha256sum "$PROOF" 2>/dev/null) || fail MVP01_PROOF_READ
proof_hash=@{proof_hash%% *}
[ "$proof_hash" = '@PROOF_SHA@' ] || fail MVP01_PROOF_HASH
printf '%s\n' "$key_hash"
cat "$PROOF"
`.replaceAll('@{','${').replace('@KEY_SHA@',keySha).replace('@PROOF_SHA@',proofSha).replace('@KEY_IDENTITY@',keyIdentity);
}
