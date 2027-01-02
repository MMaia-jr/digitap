begin;
create function digitap_beta.logo_daily_inspect(expected uuid, source uuid)
returns jsonb language plpgsql security definer set search_path=pg_catalog as $$
declare s record; reservation record; answer record; binding jsonb;
begin
  select * into s from digitap_beta.daily_scope();
  if not found or s.id is distinct from expected or source is null
     or s.agent<>'declarado' or s.purpose<>'responder'
     or s.expires_at<=clock_timestamp() then return null; end if;

  select r.attempt_id,r.base_commit,r.expires_at,a.sha256,
    a.commit_object is not null as has_commit,a.build_evidence
    into reservation
    from digitap_beta.ale_local_response r
    join digitap_beta.logo_request_attachment a
      on a.source_id=r.source_id and a.activity_id=r.activity_id and a.owner_id=r.owner_id
      and a.base_commit=r.base_commit and a.sha256=r.source_sha
    where r.mandate_id=expected and r.source_id=source and r.activity_id=s.activity_id
      and r.group_id=s.group_id and r.executor='png' and r.revoked_at is null
      and least(r.expires_at,s.expires_at)>clock_timestamp()
    for share of r;
  if not found or least(reservation.expires_at,s.expires_at)<=clock_timestamp() then return null; end if;

  binding := jsonb_build_object('source',source,'baseCommit',reservation.base_commit,'sha256',reservation.sha256);
  if reservation.attempt_id is null then
    return binding || jsonb_build_object('status','UNRESERVED');
  end if;

  select c.id,c.evidencia_commit into answer from public.comentarios_grupo_privado c
    where c.atividade_id=s.activity_id and c.grupo_id=s.group_id
      and c.mandato_codex_id=expected and c.coop_source_id=source;
  if not found or answer.evidencia_commit is null or answer.evidencia_commit !~ '^[0-9a-f]{40}$'
     or answer.evidencia_commit=reservation.base_commit or not reservation.has_commit
     or jsonb_typeof(reservation.build_evidence->'runId') is distinct from 'string'
     or reservation.build_evidence->>'runId' !~ '^[0-9]{1,24}$'
     or jsonb_typeof(reservation.build_evidence->'buildIdSha256') is distinct from 'string'
     or reservation.build_evidence->>'buildIdSha256' !~ '^[a-f0-9]{64}$' then
    return binding || jsonb_build_object('status','TICK_UNCERTAIN','attempt',reservation.attempt_id);
  end if;
  return binding || jsonb_build_object('status','CONFIRMADA','attempt',reservation.attempt_id,
    'entryId',answer.id,'commit',answer.evidencia_commit,'buildEvidence',jsonb_build_object(
      'runId',reservation.build_evidence->>'runId',
      'buildIdSha256',reservation.build_evidence->>'buildIdSha256'));
end;
$$;
revoke all on function digitap_beta.logo_daily_inspect(uuid,uuid) from public,anon,authenticated,service_role;
grant execute on function digitap_beta.logo_daily_inspect(uuid,uuid) to digitap_beta_coop;
commit;
