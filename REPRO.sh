#!/bin/sh
# Local code checks only. Never installs, initializes services or performs SQL.
set -eu
case "${NODE_ENV:-}" in production) echo 'REPRO_BLOCKED_PARENT_ENVIRONMENT' >&2; exit 2 ;; esac
if [ -n "${VERCEL:-}${VERCEL_ENV:-}${VERCEL_PROJECT_ID:-}" ]; then
  echo 'REPRO_BLOCKED_PARENT_ENVIRONMENT' >&2
  exit 2
fi
script_dir=$(CDPATH='' cd -- "$(dirname -- "$0")" && pwd -P)
node_bin=$(command -v node) || { echo 'REPRO_MISSING_NODE' >&2; exit 2; }
# Clear inherited credentials, model settings and Node preloads before Node starts.
exec /usr/bin/env -i PATH="$PATH" HOME="${HOME:-}" TMPDIR="${TMPDIR:-/tmp}" "$node_bin" - "$script_dir" "$@" <<'NODE'
'use strict';
const fs=require('node:fs'),path=require('node:path'),cp=require('node:child_process'),crypto=require('node:crypto');
const root=process.argv[2],args=process.argv.slice(3);
const die=code=>{console.error(code);process.exit(2);};
try{
 if(args.length>1||args.length===1&&args[0]!=='--check')die('REPRO_USAGE_RUN_FROM_PROJECT_ROOT_WITH_OPTIONAL_CHECK');
 if(fs.realpathSync(process.cwd())!==root)die('REPRO_WRONG_WORKING_DIRECTORY');
 const env={...process.env,NEXT_TELEMETRY_DISABLED:'1',SUPABASE_TELEMETRY_DISABLED:'1',CI:'1'};
 const git=argv=>cp.execFileSync('git',argv,{cwd:root,env,encoding:'utf8',stdio:['ignore','pipe','pipe'],timeout:10000}).trim();
 if(git(['rev-parse','--is-inside-work-tree'])!=='true'||fs.realpathSync(git(['rev-parse','--show-toplevel']))!==root)die('REPRO_NOT_PROJECT_GIT_ROOT');
 const head=git(['rev-parse','HEAD']),branch=git(['symbolic-ref','--quiet','--short','HEAD']);
 if(!/^[a-f0-9]{40}$/.test(head)||!/^[-a-zA-Z0-9_/.]+$/.test(branch))die('REPRO_INVALID_GIT_IDENTITY');
 let gitAuthorConfigured=false;try{gitAuthorConfigured=Boolean(git(['config','--get','user.name'])&&git(['config','--get','user.email']));}catch{/* Authorship is reported, never changed. */}
 const entries=fs.readdirSync(root);
 if(entries.some(n=>/^\.env(?:$|\.)/.test(n)&&n!=='.env.example')||entries.includes('.vercel'))die('REPRO_PRIVATE_CONFIGURATION_PRESENT');
 const [major,minor,patch]=process.versions.node.split('.').map(Number);
 if(!(major===22&&(minor>22||minor===22&&patch>=2)||major===24&&(minor>15||minor===15)||major>=26))die('REPRO_UNSUPPORTED_NODE');
 const pkg=JSON.parse(fs.readFileSync(path.join(root,'package.json'),'utf8'));
 if(pkg.name!=='a-praca-v1-5'||pkg.type!=='module')die('REPRO_WRONG_PROJECT');
 for(const name of ['package-lock.json','vitest.config.ts','tsconfig.json','eslint.config.mjs'])if(!fs.statSync(path.join(root,name)).isFile())die('REPRO_MISSING_PROJECT_FILE');
 for(const name of ['src','tests'])if(!fs.statSync(path.join(root,name)).isDirectory())die('REPRO_MISSING_PROJECT_DIRECTORY');
 const bins={typescript:'bin/tsc',eslint:'bin/eslint.js',vitest:'vitest.mjs',next:'dist/bin/next'},versions={};
 for(const [name,entry]of Object.entries(bins)){
  const folder=path.join(root,'node_modules',name),installed=JSON.parse(fs.readFileSync(path.join(folder,'package.json'),'utf8')),expected=pkg.dependencies?.[name]??pkg.devDependencies?.[name];
  if(!/^\d+\.\d+\.\d+$/.test(expected??'')||installed.version!==expected||!fs.statSync(path.join(folder,entry)).isFile())die('REPRO_DEPENDENCIES_MISSING_OR_DIFFERENT');
  versions[name]=installed.version;
 }
 const dirtyEntries=git(['status','--porcelain=v1','--untracked-files=normal']).split('\n').filter(Boolean).length;
 console.log(JSON.stringify({state:'PASS_PREFLIGHT_ONLY',head,branch,gitAuthorConfigured,dirtyEntries,node:process.versions.node,versions,reproSha256:crypto.createHash('sha256').update(fs.readFileSync(path.join(root,'REPRO.sh'))).digest('hex'),scope:'Local code suite only; no Auth, PostgreSQL, browser, infrastructure or human acceptance.'}));
 if(args[0]==='--check')process.exit(0);
 const phases=[['typescript',['--noEmit','--incremental','false']],['eslint',['.']],['vitest',['run','--config','vitest.config.ts']],['next',['build','--webpack']]];
 for(const [name,argv]of phases){
  console.log('REPRO_PHASE_'+name.toUpperCase());
  const result=cp.spawnSync(process.execPath,[path.join(root,'node_modules',name,bins[name]),...argv],{cwd:root,env,stdio:'inherit'});
  if(result.error||result.status!==0){console.error('REPRO_PHASE_FAILED_'+name.toUpperCase());process.exit(Number.isInteger(result.status)&&result.status>0?result.status:2);}
 }
 console.log('PASS_LOCAL_CODE_CHECKS_ONLY');
}catch{die('REPRO_PREFLIGHT_FAILED_NO_SECRET_DIAGNOSTICS');}
NODE
