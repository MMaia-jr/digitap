// Qualification helper for a reserved node-postgres client. No logging or HTTP surface.
import { checkServerIdentity } from 'node:tls';

const canonicalBetaHost = 'beta-homolog.digitap.com.br';

export function qualificationIngress(request, env) {
  const {protocol, host} = new URL(request.url);
  if (protocol !== 'https:' || !env.VERCEL_URL) return null;
  if (env.DIGITAP_BETA_PERIMETER !== 'closed') {
    return host === env.VERCEL_URL ? 'generated' : null;
  }
  const forwarded = request.headers.get('x-forwarded-host');
  if (env.APP_ORIGIN !== 'https://' + canonicalBetaHost || host !== canonicalBetaHost ||
      request.headers.get('host') !== canonicalBetaHost ||
      (forwarded !== null && forwarded !== canonicalBetaHost)) return null;
  return 'closed';
}

const trustedPeer = (hostname, certificate) =>
  Object.keys(certificate).length > 0 && checkServerIdentity(hostname, certificate) === undefined;

export async function observeDetailConnection({
  client, expected, branch, readMarker, detail, verifyPeer = trustedPeer,
}) {
  const refuse = () => { throw new Error('Beta SQL/TLS qualification refused'); };
  if (branch !== 'detail' || !expected.hostname || !expected.routingUser ||
      !expected.database || !expected.sessionRole || !expected.currentRole || !expected.marker) refuse();
  const socket = client.connection?.stream;
  const assertConnection = () => {
    if (!socket || client.connection.stream !== socket || socket.destroyed ||
        socket.encrypted !== true || socket.authorized !== true ||
        client.connectionParameters.host !== expected.hostname ||
        client.connectionParameters.user !== expected.routingUser ||
        !verifyPeer(expected.hostname, socket.getPeerCertificate?.() ?? {})) refuse();
  };
  assertConnection();
  const { rows } = await client.query(`select current_database() as db, session_user as session_role,
    current_user as current_role, current_setting('transaction_read_only') as read_only`);
  const row = rows[0];
  if (rows.length !== 1 || row.db !== expected.database || row.session_role !== expected.sessionRole ||
      row.current_role !== expected.currentRole || row.read_only !== 'on' ||
      await readMarker(client) !== expected.marker) refuse();
  assertConnection();
  const result = await detail(client);
  assertConnection();
  return { result, accepted: true };
}

export async function qualifyDetailTransaction({client, ...options}) {
  const socket = client.connection?.stream;
  const assertSocket = () => {
    if (!socket || client.connection.stream !== socket || socket.destroyed ||
        socket.encrypted !== true || socket.authorized !== true) {
      throw new Error('Beta SQL/TLS qualification refused');
    }
  };
  const bound = {
    get connection() { return client.connection; },
    get connectionParameters() { return client.connectionParameters; },
    async query(...args) {
      assertSocket();
      const result = await client.query(...args);
      assertSocket();
      return result;
    },
  };
  if ((await bound.query('BEGIN READ ONLY'))?.command !== 'BEGIN') {
    throw new Error('Beta SQL/TLS qualification refused');
  }
  await bound.query("SET LOCAL statement_timeout = '5s'");
  const observation = await observeDetailConnection({...options, client:bound});
  if ((await bound.query('COMMIT'))?.command !== 'COMMIT') {
    throw new Error('Beta SQL/TLS qualification refused');
  }
  return observation;
}

export function detailWitness(expectedId) {
  let count = 0;
  return {
    observe(parameters, rawRows) {
      count += 1;
      if (count !== 1 || parameters.length !== 1 || parameters[0] !== expectedId || rawRows !== 0) {
        throw new Error('Beta raw detail result refused');
      }
    },
    require() {
      if (count !== 1) throw new Error('Beta raw detail witness missing or ambiguous');
    },
  };
}

export function acceptDetailResponse(status, headers, challenge, event) {
  return status === 404 && !!challenge && event?.challenge === challenge && !!event.receipt &&
    event.rawRows === 0 && event.command === 'COMMIT' &&
    headers.get('x-digitap-qualification-receipt') === challenge + '.' + event.receipt;
}
