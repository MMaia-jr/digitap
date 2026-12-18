import{test}from'node:test';import assert from'node:assert/strict';import{spawnSync}from'node:child_process';import{existingKeyVerificationShell}from'./verification-shell.mjs';
function generated(){return existingKeyVerificationShell('a'.repeat(64),'b'.repeat(64),'1:2:100:101:64:1');}
test('verification shell accepts the legitimate UID/GID and process name',()=>{const command=generated().split('\n').slice(0,6).join('\n');const shim='id(){ if [ "$1" = -u ]; then printf 100; else printf 101; fi; }; cat(){ printf postgres; };\n';const r=spawnSync('/bin/sh',['-c',shim+command],{encoding:'utf8'});assert.equal(r.status,0);});
test('verification shell rejects another UID rather than weakening identity validation',()=>{const command=generated().split('\n').slice(0,6).join('\n');const shim='id(){ if [ "$1" = -u ]; then printf 999; else printf 101; fi; }; cat(){ printf postgres; };\n';const r=spawnSync('/bin/sh',['-c',shim+command],{encoding:'utf8'});assert.notEqual(r.status,0);});

// Process identity regression uses shell shims only: no Docker, proc reads, key access or service.
const pinnedElf='/nix/store/fwykqa48axyn9frdzwpz0rjyqbx5s861-postgresql-and-plugins-17.11/bin/.postgres-wrapped';
const pinnedHash='344c4f5ad678c0dcefc48590c9bd532fb45b3472d40cae9e6b19e5d98dcd9ddf';
function processProof({comm='.postgres-wrapp',commReadable=true,exe=pinnedElf,exeReadable=true,hash=pinnedHash,uid='100:100:100:100',gid='101:101:101:101'}={}){
 const command=generated().split('\nKEY=')[0];
 const shim=`id(){ if [ "$1" = -u ]; then printf 100; else printf 101; fi; };
cat(){ ${commReadable?'printf %s '+JSON.stringify(comm):'return 1'}; };
awk(){ case "$1" in *Uid*) printf %s '${uid}';; *) printf %s '${gid}';; esac; };
readlink(){ ${exeReadable?'printf %s '+JSON.stringify(exe):'return 1'}; };
sha256sum(){ printf '%s  process\n' '${hash}'; };
`;
 return spawnSync('/bin/sh',['-c',shim+command],{encoding:'utf8'});
}
test('wrapped PostgreSQL with pinned real ELF and exact UID/GID passes process proof',()=>{const r=processProof();assert.equal(r.status,0,r.stderr);assert.ok(r.stdout.includes('pid1_executable_hash_matches 1'));});
test('comm read failure is distinct from a name mismatch',()=>{const r=processProof({commReadable:false});assert.notEqual(r.status,0);assert.equal(r.stderr.trim(),'MVP01_POSTMASTER_NAME_READ');});
test('plausible postgres name never admits a different executable',()=>{const r=processProof({comm:'postgres',exe:'/tmp/impostor'});assert.notEqual(r.status,0);assert.equal(r.stderr.trim(),'MVP01_POSTMASTER_EXE');});
test('unreadable executable fails closed with its own diagnostic',()=>{const r=processProof({comm:'postgres',exeReadable:false});assert.notEqual(r.status,0);assert.equal(r.stderr.trim(),'MVP01_POSTMASTER_EXE_READ');});
test('correct path with altered executable bytes is rejected',()=>{const r=processProof({comm:'postgres',hash:'0'.repeat(64)});assert.notEqual(r.status,0);assert.equal(r.stderr.trim(),'MVP01_POSTMASTER_EXE_HASH');});
test('wrong effective postmaster UID or GID remains rejected',()=>{
 for(const [change,code] of [[{uid:'0:0:0:0'},'MVP01_POSTMASTER_UID'],[{gid:'0:0:0:0'},'MVP01_POSTMASTER_GID']]){const r=processProof({comm:'postgres',...change});assert.notEqual(r.status,0);assert.equal(r.stderr.trim(),code);}
});
