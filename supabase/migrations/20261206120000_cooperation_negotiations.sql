-- Prepared only. Physical migration and concurrency require separate authorization.
begin;
lock table public.cooperation_events in access exclusive mode;
-- Do not guess a partition or repair historical targets/versions automatically.
do $$ begin
 if exists(select 1 from public.cooperation_events group by context_id,provider_id
  having count(distinct (activity_id,need_id,purchase_id,requester_id))<>1) then
  raise exception 'COOP_NEGOTIATION_AMBIGUOUS_HISTORY';
 end if;
end $$;

create table public.cooperation_negotiations (
 id uuid primary key default gen_random_uuid(),
 activity_id uuid references public.atividades(id) on delete restrict,
 need_id uuid references public.necessidades_projeto(id) on delete restrict,
 purchase_id uuid references public.commercial_requests(id) on delete restrict,
 requester_id uuid not null references public.sujeitos_publicadores(id) on delete restrict,
 provider_id uuid not null references public.sujeitos_publicadores(id) on delete restrict,
 interest_id uuid references public.interesses_necessidade(id) on delete restrict,
 legacy boolean not null default false,
 started_by_account_id uuid references public.contas_acesso(id) on delete restrict,
 start_request_id uuid,
 created_at timestamptz not null default clock_timestamp(),
 check(requester_id<>provider_id),
 check((activity_id is not null and need_id is not null and purchase_id is null)
  or (activity_id is null and need_id is null and purchase_id is not null and interest_id is null)),
 check((started_by_account_id is null)=(start_request_id is null)),
 check(legacy or (interest_id is not null and started_by_account_id is not null)),
 unique(started_by_account_id,start_request_id)
);
create unique index cooperation_legacy_activity on public.cooperation_negotiations(activity_id,need_id,provider_id) where legacy and activity_id is not null;
create unique index cooperation_commercial_context on public.cooperation_negotiations(purchase_id,provider_id) where purchase_id is not null;

insert into public.cooperation_negotiations(activity_id,need_id,purchase_id,requester_id,provider_id,legacy)
 select activity_id,need_id,purchase_id,requester_id,provider_id,true from public.cooperation_events
 group by activity_id,need_id,purchase_id,requester_id,provider_id;
alter table public.cooperation_events add column negotiation_id uuid references public.cooperation_negotiations(id) on delete restrict,
 add column negotiation_sequence integer check(negotiation_sequence>0);
update public.cooperation_events e set negotiation_id=n.id,negotiation_sequence=e.sequence
 from public.cooperation_negotiations n
 where e.activity_id is not distinct from n.activity_id and e.need_id is not distinct from n.need_id
 and e.purchase_id is not distinct from n.purchase_id and e.requester_id=n.requester_id and e.provider_id=n.provider_id;
alter table public.cooperation_events alter column negotiation_id set not null, alter column negotiation_sequence set not null;
-- Keep the original event sequence, PK/legacy unique and both memory-origin FKs.
-- Only obsolete request/version uniqueness is replaced by canonical negotiation scope.
alter table public.cooperation_events drop constraint cooperation_events_activity_id_provider_id_request_id_key,
 drop constraint cooperation_context_request,
 add constraint cooperation_negotiation_sequence unique(negotiation_id,negotiation_sequence),
 add constraint cooperation_negotiation_request unique(negotiation_id,request_id);
drop index public.cooperation_one_acceptance;
drop index public.cooperation_one_proposal;
drop index public.cooperation_context_acceptance;
drop index public.cooperation_context_proposal;
create unique index cooperation_negotiation_acceptance on public.cooperation_events(negotiation_id,version,subject_id) where kind='aceite';
create unique index cooperation_negotiation_proposal on public.cooperation_events(negotiation_id,version) where kind='proposta';
create sequence public.cooperation_event_locator_seq as integer minvalue 1 no cycle;
select setval('public.cooperation_event_locator_seq',coalesce((select max(sequence)::bigint from public.cooperation_events),0)+1,false);

create function public.cooperation_negotiation_immutable() returns trigger language plpgsql set search_path=pg_catalog as $$
begin raise exception 'COOP_NEGOTIATION_IMMUTABLE';end $$;
create trigger cooperation_negotiation_immutable before update or delete on public.cooperation_negotiations
 for each row execute function public.cooperation_negotiation_immutable();
create trigger cooperation_event_immutable before update or delete on public.cooperation_events
 for each row execute function public.cooperation_negotiation_immutable();
create function public.cooperation_negotiation_binding() returns trigger language plpgsql set search_path=pg_catalog as $$
declare n public.cooperation_negotiations;
begin
 select * into n from public.cooperation_negotiations where id=NEW.negotiation_id for key share;
 if not found or NEW.activity_id is distinct from n.activity_id or NEW.need_id is distinct from n.need_id
  or NEW.purchase_id is distinct from n.purchase_id or NEW.requester_id<>n.requester_id or NEW.provider_id<>n.provider_id
  or NEW.subject_id not in(n.requester_id,n.provider_id) then raise exception 'COOP_NEGOTIATION_BINDING';end if;
 return NEW;
end $$;
create trigger cooperation_negotiation_binding before insert on public.cooperation_events
 for each row execute function public.cooperation_negotiation_binding();
alter table public.cooperation_negotiations enable row level security;
alter table public.cooperation_negotiations force row level security;
revoke all on public.cooperation_negotiations from public,anon,authenticated,service_role;
grant select,insert on public.cooperation_negotiations to service_role;
-- PostgreSQL row locking requires UPDATE on at least one column. The immutable
-- trigger rejects every actual UPDATE, including id=id; no free mutation grant.
grant update(id) on public.cooperation_negotiations to service_role;
grant usage on sequence public.cooperation_event_locator_seq to service_role;
revoke all on function public.cooperation_negotiation_immutable(),public.cooperation_negotiation_binding() from public,anon,authenticated;
commit;
