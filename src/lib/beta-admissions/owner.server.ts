import 'server-only';
import { withTransaction, type Sql } from '../database.server';
import { userClient } from '../supabase/server';
import { adminClient } from '../supabase/admin.server';
import { appOrigin } from '../supabase/config.server';
import { requireBetaOwner } from './admission.server';
import { BetaAdmissionError, betaUuid, issueBetaInvitation, type AdmissionStore, type Invitation } from './issue';

const fields = 'id,email,status,auth_user_id as "userId"';
async function manager() {
  const {data,error} = await (await userClient()).auth.getUser();
  if (error || !data.user?.email_confirmed_at) {
    throw new BetaAdmissionError(403, 'Acesso indisponível para esta conta.');
  }
  return data.user.id;
}
async function lockPilot(sql: Sql) {
  await sql.query("select pg_advisory_xact_lock(hashtextextended('digitap.beta.admissions.v1',0))");
}
async function event(sql: Sql, id: string, actor: string, status: Invitation['status']) {
  await sql.query('insert into digitap_beta.admission_events(admission_id,actor_id,status) values($1,$2,$3)', [id,actor,status]);
}
function invitationStore(actor: string): AdmissionStore {
  return {
    async reserve(id,email) {
      return withTransaction(async sql => {
        await requireBetaOwner(sql,actor);
        await lockPilot(sql);
        const existing = await sql.query<Invitation>('select '+fields+' from digitap_beta.admissions where id=$1 and created_by=$2', [id,actor]);
        if (existing.rows[0]) return {entry:existing.rows[0],created:false};
        const address = await sql.query(
          'select id from digitap_beta.admissions where email=$1 union all select id from auth.users where lower(email)=$1 limit 1',
          [email],
        );
        if (address.rows.length) throw new BetaAdmissionError(409, 'Já existe um registro para esse destinatário.');
        const {rows:[recent]} = await sql.query<{n:number}>("select count(*)::int n from digitap_beta.admission_events where status='reserved' and occurred_at>now()-interval '1 hour'");
        if(recent.n>=2)throw new BetaAdmissionError(409,'O limite de convites por hora foi atingido.');
        const {rows:[count]} = await sql.query<{n:number}>("select count(*)::int n from digitap_beta.admissions where status<>'revoked'");
        // The owner already occupies one of the five seats.
        if (count.n >= 4) throw new BetaAdmissionError(409, 'As cinco vagas da Beta estão ocupadas ou reservadas.');
        const {rows:[entry]} = await sql.query<Invitation>(
          "insert into digitap_beta.admissions(id,email,created_by,status) values($1,$2,$3,'reserved') returning "+fields,
          [id,email,actor],
        );
        await event(sql,id,actor,'reserved');
        return {entry,created:true};
      });
    },
    async current(id) {
      return withTransaction(async sql => {
        await requireBetaOwner(sql,actor);
        const {rows:[entry]} = await sql.query<Invitation>('select '+fields+' from digitap_beta.admissions where id=$1 and created_by=$2', [id,actor]);
        if (!entry) throw new BetaAdmissionError(404, 'Convite indisponível.');
        return entry;
      });
    },
    async dispatch(id,userId,send) {
      return withTransaction(async sql => {
        await requireBetaOwner(sql,actor);
        const {rows} = await sql.query(
          "select id from digitap_beta.admissions where id=$1 and auth_user_id=$2 and created_by=$3 and status='sending' for update",
          [id,userId,actor],
        );
        if (!rows.length) return null;
        // Revocation and the bounded SMTP dispatch share this admission's row lock.
        const status = await send();
        const {rows:[entry]} = await sql.query<Invitation>(
          'update digitap_beta.admissions set status=$1,updated_at=clock_timestamp() where id=$2 returning '+fields,
          [status,id],
        );
        await event(sql,id,actor,status);
        return entry;
      });
    },
    async advance(id,expected,status,userId) {
      return withTransaction(async sql => {
        await requireBetaOwner(sql,actor);
        const {rows:[entry]} = await sql.query<Invitation>(
          'update digitap_beta.admissions set status=$1,auth_user_id=coalesce($2,auth_user_id),updated_at=clock_timestamp() where id=$3 and status=$4 and created_by=$5 returning '+fields,
          [status,userId??null,id,expected,actor],
        );
        if (entry) await event(sql,id,actor,status);
        return entry??null;
      });
    },
  };
}

export async function listBetaInvitations() {
  const actor = await manager();
  return withTransaction(async sql => {
    await requireBetaOwner(sql,actor);
    const {rows} = await sql.query<{
      id:string; email:string; status:Invitation['status']; updated_at:Date; credential_confirmed_at: Date|null;
    }>("select id,email,status,updated_at,credential_confirmed_at from digitap_beta.admissions order by (status='revoked'),created_at desc,id desc limit 50");
    return rows.map(({id,email,status,updated_at,credential_confirmed_at})=>({id,email,status,inviteAccepted:Boolean(credential_confirmed_at),updatedAt:updated_at.toISOString()}));
  });
}

export async function inviteBetaParticipant(id:string,email:string) {
  const actor = await manager();
  const result = await issueBetaInvitation({actor,id,email},invitationStore(actor),{
    async register(address,generation) {
      const {data,error} = await adminClient().auth.admin.createUser({
        email:address,email_confirm:false,app_metadata:{digitap_beta_generation:generation},
      });
      if (error || !data.user || data.user.email?.toLowerCase()!==address ||
          data.user.app_metadata.digitap_beta_generation!==generation || data.user.email_confirmed_at) {
        throw Error('Reserva de identidade não confirmada');
      }
      return {userId:data.user.id};
    },
    async verify(address,expectedUserId,generation) {
      const {data: identity,error: lookupError} = await adminClient().auth.admin.getUserById(expectedUserId);
      if (lookupError || identity.user?.email?.toLowerCase()!==address ||
          identity.user.app_metadata.digitap_beta_generation!==generation || identity.user.email_confirmed_at) {
        throw Error('Identidade indisponível');
      }
    },
    async send(address,expectedUserId) {
      const {data,error} = await adminClient({
        fetch: (input, init) => {
          const timeout = AbortSignal.timeout(2500);
          const requestSignal = init?.signal ?? (input instanceof Request ? input.signal : null);
          return fetch(input,{...init,signal:requestSignal ? AbortSignal.any([requestSignal,timeout]) : timeout});
        },
      }).auth.admin.inviteUserByEmail(address,{redirectTo:appOrigin()+'/auth/confirm'});
      if (error || data.user?.id!==expectedUserId || data.user.email?.toLowerCase()!==address) {
        throw Error('Resultado de envio não confirmado');
      }
      return {userId:data.user.id};
    },
  });
  return {id:result.id,status:result.status};
}

export async function revokeBetaParticipant(id:string) {
  if (!betaUuid.test(id)) throw new BetaAdmissionError(422, 'Convite inválido.');
  const actor = await manager();
  await withTransaction(async sql => {
    await requireBetaOwner(sql,actor);
    await lockPilot(sql);
    const {rows:[entry]} = await sql.query<Invitation>(
      'select '+fields+' from digitap_beta.admissions where id=$1 for update', [id],
    );
    if (!entry) throw new BetaAdmissionError(404, 'Convite indisponível.');
    if (entry.status==='revoked') return;
    if (entry.userId===actor) throw new BetaAdmissionError(403, 'O acesso do gestor não pode ser revogado aqui.');
    await sql.query("update digitap_beta.admissions set status='revoked',updated_at=clock_timestamp() where id=$1",[id]);
    if (entry.userId) {
      await sql.query("update public.contas_acesso set situacao='bloqueada' where auth_user_id=$1 and papel='publicador' and organizacao_id is null",[entry.userId]);
      await sql.query('delete from auth.sessions where user_id=$1',[entry.userId]);
    }
    await event(sql,id,actor,'revoked');
  });
  return {id,status:'revoked'};
}
