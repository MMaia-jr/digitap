import { execFileSync, spawn } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, lstatSync } from 'node:fs';
import {createHash} from 'node:crypto';
import path from 'node:path';
import pg from 'pg';
import {inspect,boundary,probes,volumeSafety,migrationDrift,convergencePreparationGate,loadConvergenceRuntime,loadMvpRuntime} from '../operations/productive-memory/local-unblock/network-binding/check.mjs';

const root = process.cwd();
const mode = process.argv[2] ?? 'check';
const evidenceDir = process.env.A_PRACA_EVIDENCE_DIR ?? 'operations/evidence/beta-demo-20261116';

function stop(message) {
  console.error(`BETA BLOQUEADO: ${message}`);
  process.exitCode = 1;
}

function nodeSupported(version) {
  const [, major, minor, patch] = version.match(/^v?(\d+)\.(\d+)\.(\d+)/) ?? [];
  if (!major) return false;
  const value = [Number(major), Number(minor), Number(patch)];
  const atLeast = (minimum) => value[0] > minimum[0]
    || (value[0] === minimum[0] && (value[1] > minimum[1]
      || (value[1] === minimum[1] && value[2] >= minimum[2])));
  return (value[0] === 22 && atLeast([22, 22, 2]))
    || (value[0] === 24 && atLeast([24, 15, 0]))
    || value[0] >= 26;
}

async function preflight() {
  if (mode !== 'check' && mode !== 'demo') return stop('use `check` ou `demo`.');
  if (!existsSync(path.join(root, 'supabase/config.toml')) || !existsSync(path.join(root, 'package-lock.json'))) {
    return stop('execute na raiz do checkout DigItap.');
  }
  if (!nodeSupported(process.version)) return stop(`Node ${process.version} não atende ao engines do package.json.`);
  if (!existsSync(path.join(root, 'node_modules/.bin/next')) || !existsSync(path.join(root, 'node_modules/.bin/supabase'))) {
    return stop('dependências locais ausentes; este procedimento não instala pacotes.');
  }
  if (!/^operations\/evidence\/[a-zA-Z0-9-]+$/.test(evidenceDir)) return stop('diretório de evidências inválido.');

  let local;
  try {
    local = JSON.parse(execFileSync('./node_modules/.bin/supabase', ['status', '--workdir', root, '--output', 'json'], {
      encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], env: { ...process.env, SUPABASE_TELEMETRY_DISABLED: '1' },
    }));
  } catch {
    return stop('não foi possível consultar a stack Supabase local; nenhum serviço foi iniciado.');
  }

  let api, database;
  try { api = new URL(local.API_URL); database = new URL(local.DB_URL); }
  catch { return stop('configuração local ausente ou inválida.'); }
  if (api.origin !== 'http://127.0.0.1:57651' || database.hostname !== '127.0.0.1' || database.port !== '57652') {
    return stop('destinos Supabase não correspondem ao loopback local autorizado.');
  }
  if (!local.SECRET_KEY?.startsWith('sb_secret_') || !local.PUBLISHABLE_KEY?.startsWith('sb_publishable_')) {
    return stop('chaves locais ausentes ou em formato inesperado.');
  }

  try {
    const observed=inspect();
    if(!boundary(observed).pass) return stop('fronteira de rede ou serviços locais não comprovados.');
    if(!volumeSafety(observed.databaseConsumers).pass) return stop('uso concorrente ou não observado do volume PostgreSQL.');
    if(!(await probes()).pass) return stop('conectividade local/negativa não comprovada.');
  } catch { return stop('verificação de rede/volume indisponível; nenhum serviço foi iniciado.'); }

  const client = new pg.Client({ connectionString: local.DB_URL, connectionTimeoutMillis: 2000 });
  try {
    await client.connect();
    const applied = new Set((await client.query('select version::text from supabase_migrations.schema_migrations')).rows.map(row => row.version));
    const migrationFiles = readdirSync(path.join(root, 'supabase/migrations')).filter(name => name.endsWith('.sql'));
    const drift = migrationDrift([...applied],migrationFiles);
    const pending = migrationFiles.filter(name => drift.pending.includes(name.split('_',1)[0]));
    if(drift.unknown.length||drift.duplicate.length) return stop('ledger/checkout contém versões ausentes ou duplicadas; não alterar o ledger para contornar.');
    const syntheticUsers = Number((await client.query('select count(*)::int as count from auth.users where email like $1', ['%@example.invalid'])).rows[0].count);
    if (pending.length) {
      console.error(`Migrações locais pendentes (não aplicadas): ${pending.join(', ')}`);
      return stop('histórico local diverge dos arquivos; revisar antes da demonstração.');
    }
    if (syntheticUsers) return stop(`${syntheticUsers} contas sintéticas @example.invalid residuais; investigar e limpar somente com escopo autorizado.`);
    console.log(`Preflight PASS — Node ${process.version}; API/Auth ${api.hostname}:${api.port}; PostgreSQL ${database.hostname}:${database.port}; ${migrationFiles.length} migrations reconhecidas e sem pendências; 0 contas Auth @example.invalid.`);
  } catch {
    return stop('PostgreSQL local indisponível ou consulta de preflight falhou; detalhes privados omitidos.');
  } finally {
    await client.end().catch(() => {});
  }

  if (mode === 'check') return;

  const preload = path.join(root, 'tests/e2e/helpers/gateway-preload.mjs');
  const inheritedOptions = process.env.NODE_OPTIONS?.trim();
  const env = {
    ...process.env,
    A_PRACA_ALLOW_FIXTURE_CLEANUP: '1',
    A_PRACA_EVIDENCE_DIR: evidenceDir,
    DIGITAP_E1_GATEWAY_MOCK: '1',
    AI_GATEWAY_API_KEY: 'e1-synthetic-only',
    NODE_OPTIONS: [inheritedOptions, `--import=${preload}`].filter(Boolean).join(' '),
    NEXT_TELEMETRY_DISABLED: '1',
  };
  console.log('Iniciando demonstração em loopback. A interpretação de propostas usa mock sintético fail-closed; o Gateway real não será chamado. Ctrl-C encerra somente o Next iniciado pelo supervisor.');
  const child = spawn(process.execPath, ['scripts/e2e-server.mjs'], { cwd: root, env, stdio: 'inherit' });
  process.once('SIGINT', () => child.kill('SIGINT'));
  process.once('SIGTERM', () => child.kill('SIGTERM'));
  child.once('error', () => stop('não foi possível iniciar o supervisor local.'));
  child.once('exit', (code, signal) => {
    process.exitCode = code ?? (signal ? 1 : 0);
  });
}

if(['--mvp-check','--mvp-demo','mvp-check','mvp-demo'].includes(mode)){
 try{
  await loadMvpRuntime();
  console.log('MVP native runtime identity and schema verified.');
  if(mode.endsWith('demo')){
   const env={...Object.fromEntries(['HOME','PATH','TMPDIR'].filter(k=>process.env[k]).map(k=>[k,process.env[k]])),NODE_ENV:'development',A_PRACA_EVIDENCE_DIR:'operations/evidence/mvp-01-homolog-20261210'};
   const child=spawn(process.execPath,['scripts/e2e-server.mjs','--mvp-demo'],{cwd:root,env,stdio:'inherit'});
   process.once('SIGINT',()=>child.kill('SIGINT'));process.once('SIGTERM',()=>child.kill('SIGTERM'));
   child.once('error',()=>stop('supervisor MVP indisponível.'));child.once('exit',code=>{process.exitCode=code??1;});
  }
 }catch(error){stop(error?.message==='PHYSICAL_RESOURCE_MANIFEST_REQUIRED'?'PHYSICAL_RESOURCE_MANIFEST_REQUIRED':'MVP_RUNTIME_UNAVAILABLE; nada iniciado.');}
}else if(['convergence-check','convergence-demo'].includes(mode)){
 try{
  await loadConvergenceRuntime();
  console.log('Convergence runtime identity and native schema verified.');
  if(mode==='convergence-demo'){
   const env={...Object.fromEntries(['HOME','PATH','TMPDIR'].filter(k=>process.env[k]).map(k=>[k,process.env[k]])),NODE_ENV:'development',A_PRACA_EVIDENCE_DIR:'operations/evidence/convergencia-01-20261210'};
   const child=spawn(process.execPath,['scripts/e2e-server.mjs'],{cwd:root,env,stdio:'inherit'});
   process.once('SIGINT',()=>child.kill('SIGINT'));process.once('SIGTERM',()=>child.kill('SIGTERM'));
   child.once('exit',code=>{process.exitCode=code??1;});
  }
 }catch{stop('PHYSICAL_RESOURCE_MANIFEST_REQUIRED ou runtime/schema não comprovado; nada iniciado.');}
}else if(mode==='convergence-prepare'){
 // This branch never calls Supabase status, Docker, PostgreSQL or Next.
 try{
  const file=path.join(root,'operations/productive-memory/convergencia-01/profile-proposal.json');
  if(!lstatSync(file).isFile()||lstatSync(file).isSymbolicLink())throw Error('invalid profile');
  const raw=readFileSync(file),profile=JSON.parse(raw.toString('utf8'));
  const gate=convergencePreparationGate(profile,root);
  if(!gate.pass)throw Error('invalid profile');
  console.log(JSON.stringify({state:profile.state,runtimeAllowed:gate.runtimeAllowed,
   profileSha256:createHash('sha256').update(raw).digest('hex'),
   blockers:['PHYSICAL_RESOURCE_MANIFEST_REQUIRED'],
   limits:'Proposed namespace only. Images, ports, resources, schema, recovery and credentials not admitted.'}));
 }catch{stop('perfil de preparação ausente ou inválido; nenhum efeito executado.');}
}else await preflight();
