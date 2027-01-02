/** Institutional Mac only. No task text, model, DB password or command in the dispatch contract. */
import {createHash} from 'node:crypto';
import {spawnSync} from 'node:child_process';
import {lstatSync, readFileSync, realpathSync} from 'node:fs';
import {userInfo} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';

export const backupScope = 'dd01-beta-backup-restore-v12';
const python='/usr/local/bin/python3.14';
export const betaCustody=join(userInfo().homedir,'projects/digitap-local-evidence/mctc-retomada-c2003dce/backup-beta-minimo');
const root=betaCustody;
const dump=join(root,'backup-original-focal-20270102-dd01-v12-dual.py');
const restore=join(root,'restore-original-20270102-dd01-v12-readonly.py');
const plan=fileURLToPath(new URL('./dd01-beta-restore-preflight.sql',import.meta.url));
const reviewed=[
  [dump,'51e5faf9cc0a3a771979893560cdf61a2538d457c914dd0e53623d76b3f646e3'],
  [restore,'ebe3a362788d1f38c3e0aabe51e36737e43acce2b864d1cc82f41b33fe994a82'],
  [join(root,'backup-original-focal-20261230-daily-v11-direct.py'),'223ce4e8856f26837f7c9185fada26b21cb8ca56a6e149937aed16c12468f069'],
  [plan,'08df1d8a295a110b25bd94e65c1aca92af2aea5b277efc5cea15ca92824103c5'],
];
const isolated = {DD01_ISOLATION_ONLY:'1'};
const route = {DD01_ROUTE_ONLY:'1'};

// The existing budget fingerprint also pins the dispatcher, supervisor and the SQL.
export function backupInputs(){
  return [process.execPath,fileURLToPath(new URL('./coop-dd01-supervisor.mjs',import.meta.url)),
    '--beta-v12',fileURLToPath(import.meta.url),
    fileURLToPath(new URL('./coop46-dispatch-beta.mjs',import.meta.url)),
    fileURLToPath(new URL('../connect-01/ale-001/formation-state.mjs',import.meta.url)),
    python,...reviewed.map(([path])=>path)];
}

function checkFiles(){
  const dir=lstatSync(root);
  if(!dir.isDirectory() || dir.uid!==process.getuid() || (dir.mode & 0o777)!==0o700 ||
      realpathSync(root)!==root || !lstatSync(join(root,'custodia-beta.sparsebundle')).isDirectory())
    throw Error('CUSTODY_PATH');
  for(const [file,expected] of reviewed){
    const meta=lstatSync(file);
    if(!meta.isFile() || meta.nlink!==1 || meta.uid!==process.getuid() || meta.size>131072 ||
       (meta.mode & (file===plan?0o022:0o077)) ||
       createHash('sha256').update(readFileSync(file)).digest('hex')!==expected)
      throw Error('BETA_PROFILE_INTEGRITY');
  }
}

// A native operator qualifies the installed profile separately. This client never
// re-launches itself, requests elevation or changes sandbox/network policy.
function run(file,extra,timeout){
  checkFiles();
  const p=spawnSync(python,['-I','-B',file],{encoding:'utf8',cwd:root,timeout,
    maxBuffer:32768,stdio:['ignore','pipe','pipe'],shell:false,
    env:{HOME:userInfo().homedir,PATH:'/usr/bin:/bin:/usr/sbin:/sbin',...extra}});
  // Never forward stderr, raw pg_dump output, subprocess arguments or error objects.
  return p.status===0 && !p.error && !p.signal ? p.stdout : '';
}

// Inspect metadata only. No -w/-g, password material or prompt in diagnostics.
// Read locators from the reviewed private helper, not from a model or a task.
const nativeChecks=String.raw`
import ast,os,pathlib,shutil,subprocess,sys
def require(test,code):
 if not test:
  print(code)
  sys.exit(0)
def metadata(args):
 return subprocess.run(args,timeout=8,stdin=subprocess.DEVNULL,stdout=subprocess.DEVNULL,
                       stderr=subprocess.DEVNULL).returncode==0
def private_item(service,account):
 return metadata(['/usr/bin/security','find-generic-password','-s',service,'-a',account])
disk=subprocess.run(['/usr/bin/fdesetup','status'],capture_output=True,timeout=10)
require(disk.returncode==0 and b'FileVault is On.' in disk.stdout,'HOLD_PRIVATE_DISK')
require(shutil.disk_usage('/private/tmp').free >= 2**30 and shutil.disk_usage('.').free >= 2**30,'HOLD_SPACE')
tree=ast.parse(pathlib.Path(sys.argv[1]).read_text())
items=[call for call in ast.walk(tree) if isinstance(call,ast.Call) and getattr(call.func,'id',None)=='key']
require(len(items)==1 and len(items[0].args)==2,'HOLD_SOURCE_LOCATOR')
require(private_item(*(ast.literal_eval(a) for a in items[0].args)),'HOLD_SOURCE_CUSTODY')
native=next(fn for fn in tree.body if getattr(fn,'name',None)=='volume_key')
fields={node.targets[0].id:ast.literal_eval(node.value).decode() for node in native.body
        if isinstance(node,ast.Assign) and getattr(node.targets[0],'id',None) in ('service','account')}
require(private_item(fields['service'],fields['account']),'HOLD_VOLUME_CUSTODY')
print('CUSTODY_METADATA_VISIBLE')
`;

function custodyPreflight(){
  const r=spawnSync(python,['-I','-B','-c',nativeChecks,dump],{encoding:'utf8',cwd:root,timeout:30000,
    maxBuffer:2048,stdio:['ignore','pipe','pipe'],shell:false,
    env:{HOME:userInfo().homedir,PATH:'/usr/bin:/bin:/usr/sbin:/sbin',LANG:'C'}});
  const status=r.status===0&&!r.error&&!r.signal?r.stdout.trim():'';
  return ['CUSTODY_METADATA_VISIBLE','HOLD_PRIVATE_DISK','HOLD_SPACE','HOLD_SOURCE_LOCATOR',
    'HOLD_SOURCE_CUSTODY','HOLD_VOLUME_CUSTODY'].includes(status)?status:'HOLD_NATIVE_CUSTODY';
}

export function betaRecoveryPreflight(){
  if(process.platform!=='darwin'||process.getuid()===0)return 'HOLD_NATIVE_SESSION';
  try{checkFiles();}catch{return 'HOLD_INTEGRITY';}
  if(process.env.CODEX_SANDBOX_NETWORK_DISABLED==='1')return 'HOLD_SESSION_NETWORK';
  if(process.env.CODEX_SANDBOX || process.env.CODEX_THREAD_ID)return 'HOLD_NATIVE_OPERATOR';
  if(!run(restore,isolated,20000).split('\n').includes('NATIVE_ISOLATION_OK'))
    return 'HOLD_NATIVE_ISOLATION';
  const result=run(dump,route,50000);
  if(!/^DIRECT_TLS_OK [46]$/m.test(result))return 'HOLD_DIRECT_TRANSPORT';
  const custody=custodyPreflight();
  return custody==='CUSTODY_METADATA_VISIBLE'?'PREFLIGHT_READY':custody;
}

export function indexReceipt(output){
  const rows=output.split('\n');
  const match=rows.filter(line=>line.startsWith('DD01_V12_INDEX '));
  const parsed=match.length===1&&/^DD01_V12_INDEX ([a-f0-9]{64}) dump ([a-f0-9]{64}) cutoff_utc (\d{4}-\d\d-\d\d \d\d:\d\d:\d\d(?:\.\d{1,6})?) comments ([0-9]+)$/.exec(match[0]);
  if(!parsed||!/^DIRECT_TLS_OK [46]$/m.test(output)||!rows.includes('custody_detached')||!rows.includes('cli_role_revoked_verified_absent')||
    rows.at(-2)!=='result BACKUP_OK'||Number(parsed[4])<130)throw Error('BACKUP_UNCERTAIN');
  return {index:parsed[1],dump:parsed[2],cutoff:parsed[3],comments:Number(parsed[4])};
}

export function restored(output,receipt){
  const rows=output.trimEnd().split('\n');
  const prefix='RESTORE_OK '+receipt.index+' '+receipt.cutoff+' '+receipt.comments+' comments ';
  return Boolean(rows.length && rows.includes('DD01_OFFLINE_CATALOG_REHEARSAL_OK')) && rows.at(-1).startsWith(prefix) &&
    /^29 ledger [1-9][0-9]* tables [1-9][0-9]* policies; offline cluster stopped; custody detached$/.test(rows.at(-1).slice(prefix.length));
}

export const betaNativePort=Object.freeze({
  preflight:betaRecoveryPreflight,
  capture(){return indexReceipt(run(dump,{},480000));},
  verify(receipt){
    return restored(run(restore,{DD01_INDEX_SHA256:receipt.index,DD01_OFFLINE_SQL:plan},600000),receipt);
  }
});
