import { readFileSync, lstatSync, mkdtempSync, writeFileSync, rmSync, realpathSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { tmpdir } from 'node:os';
import { spawnSync } from 'node:child_process';
import { StateStore, digest } from '../connect-01/ale-001/formation-state.mjs';

function privateGrant(path) {
  const s = lstatSync(path);
  if (!s.isFile() || s.uid !== process.getuid() || s.mode & 0o077 || s.size > 4096)
    throw Error('RECEIPT_GRANT_SCOPE');
  return JSON.parse(readFileSync(path, 'utf8'));
}

export function acceptReceipt(store, grant, comment, now = Date.now()) {
  const start = Date.parse(grant.startsAt), end = Date.parse(grant.expiresAt);
  if (grant.revoked !== false || grant.operation !== 'receipt' || grant.costBRL !== 0 ||
      !Number.isSafeInteger(start) || !Number.isSafeInteger(end) ||
      now < start || now >= end || end - start > 86400000 ||
      !/^[a-z0-9-]{1,48}$/.test(grant.principal) ||
      !/^ssh-ed25519 [A-Za-z0-9+/=]+$/.test(grant.publicKey)) return null;
  const match = /^ALE-RECEIPT-V1 ([a-f0-9-]{36}) ([A-Za-z0-9+/=]{1,4096})$/.exec(comment.body ?? '');
  if (!match || match[1] !== grant.id || Date.parse(comment.created_at) < start) return null;
  const signature = Buffer.from(match[2], 'base64');
  const scratch = mkdtempSync(join(realpathSync(tmpdir()), 'ale-pr-'));
  try {
    const keys = join(scratch, 'keys'), sig = join(scratch, 'signature');
    writeFileSync(keys, grant.principal + ' ' + grant.publicKey + '\n', { mode: 0o600 });
    writeFileSync(sig, signature, { mode: 0o600 });
    const input = 'digitap:MMaia-jr/digitap:50:receipt:' + grant.id + '\n';
    if (spawnSync('/usr/bin/ssh-keygen', ['-Y','verify','-f',keys,'-I',grant.principal,
      '-n','digitap-ale','-s',sig], { input, timeout: 3000 }).status !== 0) return null;
    const unlock = store.lease();
    try {
      const state = store.read();
      if (state.paused || state.prReceipts?.[grant.id]) return null;
      const receipt = { grant: grant.id, principal: grant.principal, comment: comment.id,
        pid: process.pid, at: new Date(now).toISOString(), digest: digest(input), costBRL: 0 };
      store.commit({ ...state, prReceipts: { ...state.prReceipts, [grant.id]: receipt } }, 'ALE_PR_RECEIPT');
      return receipt;
    } finally { unlock(); }
  } finally { rmSync(scratch, { recursive: true, force: true }); }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const grant = privateGrant(process.argv[2]);
  const store = new StateStore(process.argv[3]);
  if (grant.revoked !== false || !(Date.now() < Date.parse(grant.expiresAt)) ||
      store.read().prReceipts?.[grant.id]) process.exit(0);
  const response = spawnSync('/usr/local/bin/gh', ['api',
    'repos/MMaia-jr/digitap/issues/50/comments?since=' + encodeURIComponent(grant.startsAt) + '&per_page=100',
  '--paginate','--slurp'], { encoding: 'utf8', timeout: 20000, maxBuffer: 4 * 1024 * 1024 });
  if (response.status !== 0) process.exit(2);
  for (const comment of JSON.parse(response.stdout).flat()) {
    const receipt = acceptReceipt(store, grant, comment);
    if (receipt) process.stdout.write(JSON.stringify(receipt) + '\n');
  }
}
