-- REVIEW ONLY. Requires the existing DD01 daily schema and runtime role.
-- No deployment, seed, grant to client roles, ingress or mandate modification.
begin;
create table digitap_beta.gpt_daily_connections (
  proof_sha256 text primary key check (proof_sha256 ~ '^[a-f0-9]{64}$'),
  subject uuid not null,
  session_id uuid not null,
  binding_id uuid not null references public.vinculos_clientes_coop(id) on delete restrict,
  mandate_id uuid not null references public.mandatos_codex_grupo(id) on delete restrict,
  request_id uuid not null references digitap_beta.coop_browser_requests(id) on delete restrict,
  pin jsonb not null,
  created_at timestamptz not null default clock_timestamp(),
  revoked_at timestamptz,
  unique(binding_id,mandate_id),
  unique(request_id)
);
alter table digitap_beta.gpt_daily_connections enable row level security;
revoke all on digitap_beta.gpt_daily_connections from public,anon,authenticated,service_role,digitap_beta_coop;

-- Only server-derived connection capability + proof of original daily authority
-- can bind. The token, original cookie and original digest are never persisted
-- in this table or returned. The existing daily scope is locked and rechecked.
-- SET on the function restores the caller's digest GUC on return/exception.
-- Never expose a generic digest-resolving helper to the cooperation role.
create function digitap_beta.gpt_daily_connection(
  p_action text, p_proof text, p_subject uuid, p_session uuid,
  p_origin_digest text, p_pin jsonb
) returns jsonb
language plpgsql volatile security definer
set search_path = pg_catalog
set digitap.coop.digest = ''
as $$
<<bridge>>
declare
  capability_hash text;
  association digitap_beta.gpt_daily_connections%rowtype;
  origin_digest text;
  pin jsonb;
  participant jsonb;
  work jsonb;
begin
  if session_user <> 'digitap_beta_coop' or p_proof is null
    or p_proof !~ '^[a-f0-9]{64}$' or p_subject is null or p_session is null
    or p_action is null or p_action not in ('origin','find','bind','current','list')
  then return null; end if;

  -- Access tokens can outlive logout; verify that the signed session still
  -- exists for this subject. Lock while resolving and listing.
  perform 1 from auth.sessions s
    where s.id=p_session and s.user_id=p_subject
    and (s.not_after is null or s.not_after>clock_timestamp()) for share;
  if not found then return null; end if;

  capability_hash:=encode(sha256(convert_to(p_proof,'UTF8')),'hex');
  if p_action in ('find','current','list') then
    select a.* into association from digitap_beta.gpt_daily_connections a
      where a.proof_sha256=capability_hash and a.subject=p_subject
      and a.session_id=p_session and a.revoked_at is null for share;
    if not found then return null; end if;
    if p_action='find' then return association.pin; end if;
    if p_pin is distinct from association.pin then return null; end if;
    -- This digest stays inside the function and is scoped to the pinned row.
    select r.remembered_digest into origin_digest from digitap_beta.coop_browser_requests r
      where r.id=association.request_id and r.binding_id=association.binding_id
      and r.mandate_id=association.mandate_id;
  else
    origin_digest:=p_origin_digest;
  end if;
  if origin_digest is null or origin_digest !~ '^[a-f0-9]{64}$' then return null; end if;
  perform set_config('digitap.coop.digest',origin_digest,true);

  -- Existing function locks the relationship and daily request/mandate, checks
  -- approval, claimed status, original digest, revocation and absolute expiry.
  select jsonb_build_object(
      'bindingId',r.binding_id,'requestId',r.id,'participantId',r.participant_id,
      'projectId',s.project_id,'groupId',s.group_id,'activityId',s.activity_id,
      'mandateId',s.id,'agent',s.agent,'purpose',s.purpose,
      'expiresAt',to_char(s.expires_at at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.MS"Z"'))
    into strict pin
    from digitap_beta.daily_scope() s
    join digitap_beta.coop_browser_requests r on r.mandate_id=s.id
      and r.group_id=s.group_id and r.activity_id=s.activity_id
    join public.vinculos_clientes_coop v on v.id=r.binding_id and v.agente=s.agent
    where s.agent='GPT' and r.agent='GPT' and r.participant_id is not null
      and r.remembered_digest=origin_digest
      and v.emissor='digitap-owner-attested-relation-v1' and v.revogado_em is null;

  if p_action='origin' then return pin||jsonb_build_object('active',true); end if;
  if p_pin is distinct from pin then return null; end if;
  if p_action='bind' then
    insert into digitap_beta.gpt_daily_connections
      (proof_sha256,subject,session_id,binding_id,mandate_id,request_id,pin)
    values(capability_hash,p_subject,p_session,(pin->>'bindingId')::uuid,
      (pin->>'mandateId')::uuid,(pin->>'requestId')::uuid,pin)
    on conflict do nothing;
    -- Idempotent only for the same identity and exact original authority.
    return (select jsonb_build_object('associated',true)
      from digitap_beta.gpt_daily_connections a where a.proof_sha256=capability_hash
      and a.subject=p_subject and a.session_id=p_session and a.pin=bridge.pin
      and a.revoked_at is null);
  end if;
  if p_action='current' then return pin||jsonb_build_object('active',true); end if;
  if p_action<>'list' or association.pin is distinct from pin then return null; end if;

  -- Existing daily LIST query/policies, with group and activity pinned.
  -- Security-definer context is a new boundary: explicit predicates preserve
  -- the cooperative SELECT restrictions; this requires a real RLS comparison.
  select digitap_beta.daily_participant(null) into participant;
  if participant is null or participant->>'id' is distinct from pin->>'participantId' then return null; end if;
  select coalesce(jsonb_agg(jsonb_build_object('id',c.id,'text',c.texto,
    'createdAt',to_char(c.criado_em at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.MS"Z"'))
    order by c.criado_em,c.id),'[]'::jsonb) into work
    from public.comentarios_grupo_privado c
    where c.grupo_id=(pin->>'groupId')::uuid and c.atividade_id=(pin->>'activityId')::uuid
      and digitap_beta.daily_source_allowed((pin->>'mandateId')::uuid,c.id)
      and digitap_beta.daily_comment_visible(c.id)
      and (pin->>'purpose'<>'cooperar' or
        (c.coop_source_id is null and c.mandato_codex_id is distinct from (pin->>'mandateId')::uuid));
  return (pin - 'requestId' - 'bindingId' - 'participantId')
    ||jsonb_build_object('participant',participant,'tasks',work);
exception when no_data_found or too_many_rows then return null;
end;
$$;
revoke all on function digitap_beta.gpt_daily_connection(text,text,uuid,uuid,text,jsonb)
  from public,anon,authenticated,service_role;
grant execute on function digitap_beta.gpt_daily_connection(text,text,uuid,uuid,text,jsonb) to digitap_beta_coop;
commit;
