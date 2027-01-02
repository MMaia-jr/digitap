begin;
create function digitap_beta.logo_daily_operation(expected uuid, source uuid, action text,
  attempt uuid, base text, produced text, image_hash text, git_object bytea default null, build_proof jsonb default null)
returns jsonb language plpgsql security definer set search_path=pg_catalog as $$
declare s record; g record; answer record; new_id uuid; receipt_text text; persisted_proof jsonb;
begin
  select * into s from digitap_beta.daily_scope();
  if not found or s.id<>expected or s.agent<>'declarado' or s.purpose<>'responder'
     or s.expires_at<=clock_timestamp() then return null; end if;
  if action='pngList' then
    return (select jsonb_build_object('tasks',coalesce(jsonb_agg(jsonb_build_object(
      'id',r.source_id,'baseCommit',r.base_commit,'sha256',a.sha256,'expiresAt',least(r.expires_at,s.expires_at))
      order by r.approved_at,r.source_id),'[]'::jsonb))
      from digitap_beta.ale_local_response r join digitap_beta.logo_request_attachment a
        on a.source_id=r.source_id and a.activity_id=r.activity_id and a.owner_id=r.owner_id
      where r.mandate_id=s.id and r.activity_id=s.activity_id and r.group_id=s.group_id
        and r.executor='png' and r.attempt_id is null and r.revoked_at is null
        and least(r.expires_at,s.expires_at)>clock_timestamp()+interval '150 seconds');
  end if;
  if action not in ('pngReserve','pngFetch','pngFinish','pngRecover')
     or source is null or attempt is null or base is null or image_hash is null then return null; end if;
  perform pg_advisory_xact_lock(hashtextextended('coop-daily-result:'||expected||':'||source,0));
  select r.id,r.attempt_id,r.expires_at,r.base_commit,a.sha256
    into g from digitap_beta.ale_local_response r join digitap_beta.logo_request_attachment a
      on a.source_id=r.source_id and a.activity_id=r.activity_id and a.owner_id=r.owner_id
      and a.base_commit=r.base_commit and a.sha256=r.source_sha
    where r.mandate_id=expected and r.source_id=source and r.activity_id=s.activity_id
      and r.group_id=s.group_id and r.executor='png' and r.revoked_at is null
      and least(r.expires_at,s.expires_at)>clock_timestamp()
      and r.base_commit=base and a.sha256=image_hash for update of r;
  if not found then return null; end if;
  if action='pngReserve' then
    if g.attempt_id is not null or least(g.expires_at,s.expires_at)<=clock_timestamp()+interval '150 seconds'
      then return null; end if;
    update digitap_beta.ale_local_response set attempt_id=attempt,reserved_at=clock_timestamp() where id=g.id;
    return jsonb_build_object('status','RESERVED','attempt',attempt,'source',source);
  end if;
  if g.attempt_id is distinct from attempt then return null; end if;
  select c.id,c.evidencia_commit into answer from public.comentarios_grupo_privado c
    where c.atividade_id=s.activity_id and c.grupo_id=s.group_id
      and c.mandato_codex_id=expected and c.coop_source_id=source;
  if found then
    if action='pngRecover' or (action='pngFinish' and answer.evidencia_commit=produced) then
      select build_evidence into persisted_proof from digitap_beta.logo_request_attachment where source_id=source;
      return jsonb_build_object('status','CONFIRMADA','entryId',answer.id,'commit',answer.evidencia_commit,
        'baseCommit',base,'buildEvidence',persisted_proof);
    end if;
    return null;
  end if;
  if action='pngRecover' then return jsonb_build_object('status','AUSENTE','source',source,'attempt',attempt,
    'baseCommit',base,'sha256',image_hash,'expiresAt',least(g.expires_at,s.expires_at)); end if;
  if action='pngFetch' then
    return (select jsonb_build_object('status','CURRENT','source',source,'attempt',attempt,
      'baseCommit',base,'sha256',sha256,'requesterId',owner_id,'png',encode(png,'base64'))
      from digitap_beta.logo_request_attachment where source_id=source);
  end if;
  if produced is null or produced !~ '^[0-9a-f]{40}$' or produced=base then return null; end if;
  if git_object is not null then
    update digitap_beta.logo_request_attachment set commit_object=git_object,build_evidence=build_proof
      where source_id=source and commit_object is null;
    if not found then return null; end if;
  end if;
  update digitap_beta.ale_local_response set result_commit=produced
    where id=g.id and attempt_id=attempt and result_commit is null;
  if not found then raise exception 'PNG_RECEIPT_RESERVATION_CONFLICT' using errcode='23514'; end if;
  receipt_text := 'Proposta de logo PNG. Build informado pelo executor: PASS. Base '||base||
    '. Commit produzido '||produced||'. SHA-256 da imagem '||image_hash||'.';
  insert into public.comentarios_grupo_privado
    (grupo_id,mandato_codex_id,autor_nome,pedido_id,tipo,texto,evidencia_commit,atividade_id,coop_source_id)
    values(s.group_id,expected,s.agent,source,'comentario',receipt_text,produced,s.activity_id,source)
    returning id into new_id;
  return jsonb_build_object('status','CONFIRMADA','entryId',new_id,'commit',produced,'baseCommit',base,'buildEvidence',build_proof);
end;
$$;
revoke all on function digitap_beta.logo_daily_operation(uuid,uuid,text,uuid,text,text,text,bytea,jsonb) from public,anon,authenticated,service_role;
grant execute on function digitap_beta.logo_daily_operation(uuid,uuid,text,uuid,text,text,text,bytea,jsonb) to digitap_beta_coop;
commit;
