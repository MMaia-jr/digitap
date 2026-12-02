-- COM-01, private requests under existing subjects. No project/activity is fabricated.
create table public.commercial_requests (
 id uuid primary key default gen_random_uuid(),
 buyer_id uuid not null references public.sujeitos_publicadores(id) on delete restrict,
 account_id uuid not null references public.contas_acesso(id) on delete restrict,
 version integer not null default 1 check(version>0),
 state text not null default 'draft' check(state in ('draft','open','selected','cancelled')),
 selected_provider_id uuid references public.sujeitos_publicadores(id) on delete restrict,
 selected_quote_version integer,
 origin_id uuid references public.commercial_requests(id) on delete restrict,
 created_at timestamptz not null default clock_timestamp(),
 unique(id,buyer_id),
 check ((selected_provider_id is null)=(selected_quote_version is null)),
 check ((state='selected')=(selected_provider_id is not null))
);
create table public.commercial_revisions (
 request_id uuid not null references public.commercial_requests(id) on delete restrict,
 version integer not null check(version>0),
 title text not null check(char_length(title) between 1 and 120),
 delivery_from date not null, delivery_by date not null,
 quality text not null check(char_length(quality) between 1 and 1000),
 baseline_cents bigint check(baseline_cents between 0 and 100000000),
 baseline_source text, baseline_equivalent boolean,
 created_at timestamptz not null default clock_timestamp(),
 primary key(request_id,version),
 check(delivery_from<=delivery_by),
 check((baseline_cents is null and baseline_source is null and baseline_equivalent is null)
  or (baseline_cents is not null and baseline_source is not null and char_length(baseline_source) between 1 and 1000 and baseline_equivalent is not null))
);
alter table public.commercial_requests add constraint commercial_current_revision
 foreign key(id,version) references public.commercial_revisions(request_id,version) deferrable initially deferred;
create table public.commercial_items (
 request_id uuid not null, request_version integer not null,
 position integer not null check(position between 1 and 30),
 description text not null check(char_length(description) between 1 and 120),
 quantity_milli bigint not null check(quantity_milli between 1 and 1000000000),
 unit text not null check(char_length(unit) between 1 and 20),
 primary key(request_id,request_version,position),
 foreign key(request_id,request_version) references public.commercial_revisions(request_id,version) on delete restrict
);
create table public.commercial_access (
 request_id uuid not null references public.commercial_requests(id) on delete restrict,
 provider_id uuid not null references public.sujeitos_publicadores(id) on delete restrict,
 active boolean not null default true,
 changed_at timestamptz not null default clock_timestamp(),
 primary key(request_id,provider_id)
);
create table public.commercial_quotes (
 request_id uuid not null, request_version integer not null,
 provider_id uuid not null references public.sujeitos_publicadores(id) on delete restrict,
 version integer not null check(version>0),
 account_id uuid not null references public.contas_acesso(id) on delete restrict,
 expires date not null, delivery date not null,
 quality text not null check(char_length(quality) between 1 and 1000),
 payment text not null check(char_length(payment) between 1 and 1000),
 freight text not null check(freight in ('included','known','unknown')),
 freight_cents bigint check(freight_cents between 0 and 100000000),
 total_cents bigint not null check(total_cents between 0 and 100000000),
 created_at timestamptz not null default clock_timestamp(),
 primary key(request_id,provider_id,version),
 unique(request_id,provider_id,version,request_version),
 foreign key(request_id,request_version) references public.commercial_revisions(request_id,version) on delete restrict,
 foreign key(request_id,provider_id) references public.commercial_access(request_id,provider_id) on delete restrict,
 check((freight='known' and freight_cents is not null) or (freight<>'known' and freight_cents is null))
);
create table public.commercial_quote_items (
 request_id uuid not null, provider_id uuid not null, quote_version integer not null,
 request_version integer not null, position integer not null,
 quantity_milli bigint not null check(quantity_milli between 1 and 1000000000),
 unit text not null check(char_length(unit) between 1 and 20),
 unit_cents bigint not null check(unit_cents between 0 and 100000000),
 primary key(request_id,provider_id,quote_version,position),
 foreign key(request_id,provider_id,quote_version,request_version)
  references public.commercial_quotes(request_id,provider_id,version,request_version) on delete restrict,
 foreign key(request_id,request_version,position)
  references public.commercial_items(request_id,request_version,position) on delete restrict,
 check(mod(quantity_milli*unit_cents,1000)=0)
);
alter table public.commercial_requests add constraint commercial_selected_quote
 foreign key(id,selected_provider_id,selected_quote_version,version)
 references public.commercial_quotes(request_id,provider_id,version,request_version) on delete restrict;

-- Keep ONE cooperation engine/history. Preserve the legacy referenced key explicitly.
alter table public.capacidades drop constraint capacidades_origem_evento;
alter table public.interesses_necessidade drop constraint interesses_origem_evento;
alter table public.cooperation_events drop constraint cooperation_events_pkey;
alter table public.cooperation_events alter column activity_id drop not null, alter column need_id drop not null;
alter table public.cooperation_events
 add column purchase_id uuid references public.commercial_requests(id) on delete restrict,
 add column context_id uuid generated always as (coalesce(activity_id,purchase_id)) stored,
 add constraint cooperation_context check(
  (activity_id is not null and need_id is not null and purchase_id is null)
  or (activity_id is null and need_id is null and purchase_id is not null)),
 add primary key(context_id,provider_id,sequence),
 add constraint cooperation_legacy_reference unique(activity_id,provider_id,sequence),
 add constraint cooperation_context_request unique(context_id,provider_id,request_id),
 add constraint cooperation_purchase_buyer foreign key(purchase_id,requester_id) references public.commercial_requests(id,buyer_id) on delete restrict,
 add constraint cooperation_purchase_quote foreign key(purchase_id,provider_id,version) references public.commercial_quotes(request_id,provider_id,version) on delete restrict;
create unique index cooperation_context_acceptance on public.cooperation_events(context_id,provider_id,version,subject_id) where kind='aceite';
create unique index cooperation_context_proposal on public.cooperation_events(context_id,provider_id,version) where kind='proposta';
alter table public.capacidades add constraint capacidades_origem_evento
 foreign key(origem_atividade_id,sujeito_id,origem_sequencia)
 references public.cooperation_events(activity_id,provider_id,sequence) on delete restrict;
alter table public.interesses_necessidade add constraint interesses_origem_evento
 foreign key(origem_atividade_id,sujeito_id,origem_sequencia)
 references public.cooperation_events(activity_id,provider_id,sequence) on delete restrict;

-- Private backend only, same boundary as existing cooperation. No public prices or budget.
do $$ declare t text; begin
 foreach t in array array['commercial_requests','commercial_revisions','commercial_items','commercial_access','commercial_quotes','commercial_quote_items'] loop
 execute format('alter table public.%I enable row level security',t);
 execute format('alter table public.%I force row level security',t);
 execute format('revoke all on public.%I from public,anon,authenticated,service_role',t);
 execute format('grant select,insert on public.%I to service_role',t);
 end loop;
end $$;
grant update(version,state,selected_provider_id,selected_quote_version) on public.commercial_requests to service_role;
grant update(active,changed_at) on public.commercial_access to service_role;
