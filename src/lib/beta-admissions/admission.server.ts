import 'server-only';
import { withTransaction, type Sql } from '../database.server';
import { BetaAdmissionError, betaUuid } from './issue';

export function dynamicBetaAdmissions() {
  return process.env.DIGITAP_BETA_PERIMETER === 'closed' &&
    process.env.DIGITAP_BETA_ADMISSIONS === 'database';
}

export function betaInvitationDeliveryEnabled() {
  return dynamicBetaAdmissions() && process.env.DIGITAP_BETA_ADMISSIONS_SEND === 'enabled';
}

export function isBetaOwner(actorId: string) {
  return dynamicBetaAdmissions() && betaUuid.test(actorId) && actorId === process.env.DIGITAP_BETA_OWNER_ID;
}

export function betaOwner() {
  const owner = process.env.DIGITAP_BETA_OWNER_ID ?? '';
  if (!dynamicBetaAdmissions() || !betaUuid.test(owner)) {
    throw new BetaAdmissionError(503, 'A administração da Beta está indisponível.');
  }
  return owner;
}

export async function requireBetaParticipant(sql: Sql, actorId: string) {
  if (!dynamicBetaAdmissions()) return;
  if (actorId === betaOwner()) return;
  if (!betaUuid.test(actorId)) throw new BetaAdmissionError(403, 'Acesso indisponível para esta conta.');
  const row = await sql.query(
    "select id from digitap_beta.admissions where auth_user_id=$1 and status='active' for share",
    [actorId],
  );
  if (row.rows.length !== 1) throw new BetaAdmissionError(403, 'Acesso indisponível para esta conta.');
}

export async function dynamicBetaParticipant(actorId: string): Promise<boolean> {
  try {
    await withTransaction(sql => requireBetaParticipant(sql, actorId));
    return true;
  } catch (error) {
    if (error instanceof BetaAdmissionError && error.status === 403) return false;
    throw error;
  }
}

export async function betaInvitationCurrent(actorId: string, generation: unknown) {
  if (!dynamicBetaAdmissions() || actorId === betaOwner()) return true;
  if (typeof generation !== 'string' || !betaUuid.test(generation)) return false;
  return withTransaction(async sql => {
    const result = await sql.query(
      "select id from digitap_beta.admissions where auth_user_id=$1 and id=$2 and status in ('sending','provider_accepted','uncertain') for share",
      [actorId, generation],
    );
    return result.rows.length === 1;
  });
}

export async function recordAcceptedBetaInvite(actorId: string, generation: unknown) {
  if (!dynamicBetaAdmissions() || actorId === betaOwner()) return;
  if (typeof generation !== 'string' || !betaUuid.test(generation)) {
    throw new BetaAdmissionError(403,'Este convite da Beta não está vigente.');
  }
  await withTransaction(async sql => {
    const result=await sql.query(
      "update digitap_beta.admissions set credential_confirmed_at=clock_timestamp(),updated_at=clock_timestamp() where auth_user_id=$1 and id=$2 and status in ('sending','provider_accepted','uncertain') and credential_confirmed_at is null returning id",
      [actorId,generation],
    );
    if(result.rows.length!==1)throw new BetaAdmissionError(403,'Este convite da Beta não está vigente.');
    await sql.query("insert into digitap_beta.admission_events(admission_id,actor_id,status) values($1,$2,'invite_accepted')",[generation,actorId]);
  });
}

export async function betaRecoveryAllowed(address:string) {
  if (!dynamicBetaAdmissions()) return true;
  const owner=betaOwner();
  return withTransaction(async sql=>{
    const ownerAccount=await sql.query('select id from auth.users where lower(email)=$1 and id=$2 limit 1',[address,owner]);
    if(ownerAccount.rows.length===1)return true;
    const admissionTable=await sql.query<{available:boolean}>("select to_regclass('digitap_beta.admissions') is not null as available");
    if(!admissionTable.rows[0]?.available)return false;
    const participant=await sql.query("select id from digitap_beta.admissions where email=$1 and status='active' limit 1",[address]);
    return participant.rows.length===1;
  });
}

export async function admitBetaSignIn(actorId: string, generation: unknown) {
  if (!dynamicBetaAdmissions() || actorId === betaOwner()) return;
  if (typeof generation !== 'string' || !betaUuid.test(generation)) {
    throw new BetaAdmissionError(403, 'Acesso indisponível para esta conta.');
  }
  await withTransaction(async sql => {
    const result = await sql.query<{status: string; accepted:boolean}>(
      "select status,credential_confirmed_at is not null as accepted from digitap_beta.admissions where auth_user_id=$1 and id=$2 for update",
      [actorId, generation],
    );
    const status = result.rows[0]?.status;
    if (status === 'active') return;
    if (!result.rows[0]?.accepted || (status !== 'sending' && status !== 'provider_accepted' && status !== 'uncertain')) {
      throw new BetaAdmissionError(403, 'Acesso indisponível para esta conta.');
    }
    await sql.query("update digitap_beta.admissions set status='active',updated_at=clock_timestamp() where id=$1", [generation]);
    await sql.query("insert into digitap_beta.admission_events(admission_id,actor_id,status) values($1,$2,'active')", [generation,actorId]);
  });
}

export async function requireBetaOwner(sql: Sql, actorId: string) {
  if (actorId !== betaOwner()) throw new BetaAdmissionError(403, 'Acesso indisponível para esta conta.');
  const account = await sql.query(
    "select id from public.contas_acesso where auth_user_id=$1 and papel in ('publicador','editor') and situacao='ativa' and organizacao_id is null for share",
    [actorId],
  );
  if (account.rows.length !== 1) throw new BetaAdmissionError(403, 'Acesso indisponível para esta conta.');
}
