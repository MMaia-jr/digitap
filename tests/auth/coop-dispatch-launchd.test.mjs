import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { test } from 'node:test';

test('the existing launchd vigia wakes the Beta dispatcher in a separate process',
  { skip: process.platform !== 'darwin', timeout: 15000 }, async () => {
    const dir = mkdtempSync(join(realpathSync(tmpdir()), 'astra-vigia-beta-'));
    const origin = 'https://beta-homolog.digitap.com.br';
    const ids = Array.from({ length: 5 }, (_, i) => `11111111-1111-4111-8111-11111111111${i}`);
    const [requestId, activityId, projectId, groupId, mandateId] = ids;
    const entryId = '22222222-2222-4222-8222-222222222222';
    const label = 'br.digitap.astra-local-' + process.pid;
    const domain = 'gui/' + process.getuid();
    let bootstrapped = false;
    try {
      writeFileSync(join(dir, 'connect.json'), JSON.stringify({
        scope: 'private-connect-beta', endpoint: origin + '/api/beta/codex', approvedOrigin: origin,
        token: 'a'.repeat(64), commit: 'b'.repeat(40), requestId, activityId, projectId, groupId,
        mandateId, issuer: 'urn:digitap:owner-attested', subject: 'codex-client',
        startsAt: new Date(Date.now() - 1000).toISOString(),
        expiresAt: new Date(Date.now() + 12_000).toISOString(),
        externalInferenceAuthorized: true,
      }), { mode: 0o600 });
      const dispatcher = fileURLToPath(new URL('../../operations/private-community/coop46-dispatch-beta.mjs', import.meta.url));
      const helper = join(dir, 'vigia-fixture.mjs');
      writeFileSync(helper, `
        import { writeFileSync } from 'node:fs';
        import { dispatchBeta } from ${JSON.stringify(pathToFileURL(dispatcher).href)};
        const dir = ${JSON.stringify(dir)};
        const task = {agent:'Codex',mandateId:${JSON.stringify(mandateId)},
          projectId:${JSON.stringify(projectId)},groupId:${JSON.stringify(groupId)},
          activityId:${JSON.stringify(activityId)},request:{id:${JSON.stringify(requestId)},
          version:1,activityId:${JSON.stringify(activityId)},text:'Pendência sintética autorizada.'}};
        const rpc = (id,value) => Response.json({jsonrpc:'2.0',id,result:{content:[{type:'text',text:JSON.stringify(value)}]}});
        globalThis.fetch = async (_url,options) => {
          const body=JSON.parse(options.body);
          return rpc(body.id,body.params.name==='read_team_task'?task:{entryId:${JSON.stringify(entryId)},repeated:false});
        };
        dispatchBeta(dir,{transport:async()=>rpc(1,task),execute:async()=> 'Resultado sintético do vigia.'})
          .then(result=>writeFileSync(dir+'/vigia-result.json',JSON.stringify({result,parent:process.ppid}),{flag:'wx',mode:0o600}))
          .catch(error=>writeFileSync(dir+'/vigia-error.txt',error.message,{flag:'wx',mode:0o600}));
      `, { mode: 0o600 });
      const plist = join(dir, 'vigia.plist');
      writeFileSync(plist, `<?xml version="1.0" encoding="UTF-8"?>
<plist version="1.0"><dict><key>Label</key><string>${label}</string>
<key>ProgramArguments</key><array><string>${process.execPath}</string><string>${helper}</string></array>
<key>StartInterval</key><integer>2</integer><key>RunAtLoad</key><false/>
<key>StandardOutPath</key><string>${dir}/vigia-out.log</string>
<key>StandardErrorPath</key><string>${dir}/vigia-err.log</string></dict></plist>`, { mode: 0o600 });
      execFileSync('/bin/launchctl', ['bootstrap', domain, plist]);
      bootstrapped = true;
      for (let i = 0; i < 60 && !existsSync(join(dir, 'vigia-result.json')) &&
        !existsSync(join(dir, 'vigia-error.txt')); i++) {
        await new Promise(resolve => setTimeout(resolve, 100));
      }
      assert.equal(existsSync(join(dir, 'vigia-error.txt')), false,
        existsSync(join(dir, 'vigia-error.txt')) ? readFileSync(join(dir, 'vigia-error.txt'), 'utf8') : '');
      assert.equal(existsSync(join(dir, 'vigia-result.json')), true);
      const receipt = JSON.parse(readFileSync(join(dir, 'vigia-result.json'), 'utf8'));
      assert.equal(receipt.result.status, 'RESULT_RECORDED');
      assert.equal(receipt.result.contribution, entryId);
      assert.equal(receipt.parent, 1);
    } finally {
      if (bootstrapped) execFileSync('/bin/launchctl', ['bootout', domain + '/' + label]);
      rmSync(dir, { recursive: true, force: true });
    }
  });

test('the existing launchd vigia starts daily discovery and deterministic delivery',
  { skip: process.platform !== 'darwin', timeout: 15000 }, async () => {
    const dir = mkdtempSync(join(realpathSync(tmpdir()), 'astra-vigia-daily-'));
    const [requestId, activityId, projectId, groupId, mandateId] =
      Array.from({ length: 5 }, (_, i) => `11111111-1111-4111-8111-11111111111${i}`);
    const participantId = '33333333-3333-4333-8333-333333333333';
    const entryId = '22222222-2222-4222-8222-222222222222';
    const label = 'br.digitap.astra-daily-local-' + process.pid;
    const domain = 'gui/' + process.getuid();
    let bootstrapped = false;
    try {
      const expiresAt = new Date(Date.now() + 60_000).toISOString();
      writeFileSync(join(dir, 'daily-dispatch.json'), JSON.stringify({
        version: 1, origin: 'https://beta-homolog.digitap.com.br',
        requestId, activityId, projectId, groupId, mandateId, participantId,
        agent: 'Codex', purpose: 'responder', commit: 'b'.repeat(40),
        externalInferenceAuthorized: true, startsAt: new Date(Date.now() - 1000).toISOString(),
        expiresAt,
      }), { mode: 0o600 });
      const dispatcher = fileURLToPath(new URL('../../operations/private-community/coop46-dispatch-beta.mjs', import.meta.url));
      const helper = join(dir, 'vigia-daily-fixture.mjs');
      writeFileSync(helper, `
        import { writeFileSync } from 'node:fs';
        import { dispatchDailyBeta } from ${JSON.stringify(pathToFileURL(dispatcher).href)};
        const dir=${JSON.stringify(dir)},source=${JSON.stringify(requestId)},entryId=${JSON.stringify(entryId)};
        const mandateId=${JSON.stringify(mandateId)},activityId=${JSON.stringify(activityId)};
        const projectId=${JSON.stringify(projectId)},groupId=${JSON.stringify(groupId)};
        const participant={id:${JSON.stringify(participantId)},client:'Codex'};
        const client={
          list:async()=>({agent:'Codex',participant,mandateId,projectId,groupId,activityId,
            purpose:'responder',expiresAt:${JSON.stringify(expiresAt)},
            tasks:[{id:source,createdAt:new Date(0).toISOString()}]}),
          operate:async(action)=>{
            if(action.action==='read')return {agent:'Codex',participant,mandateId,projectId,groupId,
              activityId,request:{id:source,version:1,activityId,text:'Pendência local autorizada.'}};
            if(action.action==='contribute')return {entryId,repeated:false};
            if(action.action==='recover')return {agent:'Codex',mandateId,entries:[{id:entryId,
              source,activityId,mandateId,author:'Codex',participant,
              text:'Resultado local útil.',commit:'b'.repeat(40)}]};
            if(action.action==='confirm')return {status:'CONFIRMADA',entryId};
            throw Error('UNEXPECTED_ACTION');
          },
        };
        dispatchDailyBeta(dir,{client,prepare:async()=>({text:'Resultado local útil.',
          commit:'b'.repeat(40)})})
          .then(result=>writeFileSync(dir+'/vigia-daily-result.json',
            JSON.stringify({result,parent:process.ppid}),{flag:'wx',mode:0o600}))
          .catch(error=>writeFileSync(dir+'/vigia-daily-error.txt',error.message,{flag:'wx',mode:0o600}));
      `, { mode: 0o600 });
      const plist = join(dir, 'vigia-daily.plist');
      writeFileSync(plist, `<?xml version="1.0" encoding="UTF-8"?>
<plist version="1.0"><dict><key>Label</key><string>${label}</string>
<key>ProgramArguments</key><array><string>${process.execPath}</string><string>${helper}</string></array>
<key>StartInterval</key><integer>2</integer><key>RunAtLoad</key><false/>
<key>StandardOutPath</key><string>${dir}/vigia-daily-out.log</string>
<key>StandardErrorPath</key><string>${dir}/vigia-daily-err.log</string></dict></plist>`, { mode: 0o600 });
      execFileSync('/bin/launchctl', ['bootstrap', domain, plist]);
      bootstrapped = true;
      for (let i = 0; i < 80 && !existsSync(join(dir, 'vigia-daily-result.json')) &&
        !existsSync(join(dir, 'vigia-daily-error.txt')); i++) {
        await new Promise(resolve => setTimeout(resolve, 100));
      }
      assert.equal(existsSync(join(dir, 'vigia-daily-error.txt')), false,
        existsSync(join(dir, 'vigia-daily-error.txt')) ? readFileSync(join(dir, 'vigia-daily-error.txt'), 'utf8') : '');
      const receipt = JSON.parse(readFileSync(join(dir, 'vigia-daily-result.json'), 'utf8'));
      assert.equal(receipt.parent, 1);
      assert.equal(receipt.result.status, 'RESULT_RECORDED');
      assert.equal(receipt.result.contribution, entryId);
    } finally {
      if (bootstrapped) execFileSync('/bin/launchctl', ['bootout', domain + '/' + label]);
      rmSync(dir, { recursive: true, force: true });
    }
  });
