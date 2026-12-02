-- Narrow only the backend ACL of the two newly added tables.
-- Explicit reset prevents creator-specific hosted default privileges from surviving.
begin;
revoke all privileges on table public.midias_portfolio, public.registros_autorais from service_role;
grant select, insert, update, delete on table public.midias_portfolio, public.registros_autorais to service_role;
commit;
