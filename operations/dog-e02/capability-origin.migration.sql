-- RASCUNHO PARA AUTORIZAÇÃO. Fora de supabase/migrations para preservar ledger24/24.
-- Não aplicar até os testes/gates isolados serem autorizados e aprovados.
-- OAuth nativo mantém identidade, consentimento, sessões e revogação.
-- Estas colunas são somente origem e associação idempotente de um resultado E4.
begin;
set local lock_timeout='3s';
set local statement_timeout='5s';
alter table public.capacidades
  add column delegated_client_id uuid,
  add column delegated_operation_id text,
  add column delegated_input_sha256 text,
  add column delegated_input jsonb,
  add constraint capacidades_delegated_origin_complete check (
    (delegated_client_id is null and delegated_operation_id is null
      and delegated_input_sha256 is null and delegated_input is null)
    or
    (delegated_client_id is not null and delegated_operation_id is not null
      and delegated_input_sha256 is not null and delegated_input is not null
      and char_length(btrim(delegated_operation_id)) between 1 and 120
      and delegated_input_sha256 ~ '^[a-f0-9]{64}$'
      and jsonb_typeof(delegated_input)='object'
      and octet_length(delegated_input::text)<=32768)
  );
-- O incremento só autoriza uma criação por beneficiário/cliente, mesmo com outro
-- operation_id. Não altera a semântica nem a identidade dos registros manuais.
create unique index capacidades_one_delegated_result
  on public.capacidades(criado_por_conta_id,delegated_client_id)
  where delegated_client_id is not null;
-- Sem FK em tabelas internas Auth: não impedir exclusão/revogação do cliente.
-- A identidade/consentimento vigente devem ser verificados pela rota a cada uso.
-- ACL/RLS existentes são preservadas; nenhuma policy de cliente é acrescentada.
commit;
