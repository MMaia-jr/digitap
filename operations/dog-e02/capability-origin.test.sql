-- PROPOSTA: executar SOMENTE em cópia isolada autorizada, nunca no banco vigente.
-- Teste escrito antes da migration. Não executado: aplicação do schema não autorizada.
\set ON_ERROR_STOP on
begin;
set local lock_timeout='3s';
set local statement_timeout='5s';
do $$
declare
  uid uuid := gen_random_uuid();
  client uuid := gen_random_uuid();
  sid uuid;
  account uuid;
  cap uuid;
  observed public.capacidades;
begin
  insert into auth.users(id,email_confirmed_at) values(uid,clock_timestamp());
  sid := public.criar_pf_com_sujeito(uid,'Pessoa sintética DOG-E02');
  select id into strict account from public.contas_acesso where auth_user_id=uid;
  insert into public.capacidades(sujeito_id,criado_por_conta_id,descricao,categoria)
    values(sid,account,'Capacidade manual sintética','tecnologia');
  insert into public.capacidades(sujeito_id,criado_por_conta_id,descricao,categoria,
    delegated_client_id,delegated_operation_id,delegated_input_sha256,delegated_input)
  values(sid,account,'Capacidade sintética','tecnologia',client,'synthetic-operation',
    repeat('a',64),'{"sources":[],"qualification":"synthetic-unverified"}') returning id into cap;
  select * into strict observed from public.capacidades where id=cap;
  assert observed.visibilidade='privada' and observed.versao=1;
  -- Mesmo cliente/beneficiário não ganha uma segunda capacidade com outro pedido.
  begin
    insert into public.capacidades(sujeito_id,criado_por_conta_id,descricao,categoria,
      delegated_client_id,delegated_operation_id,delegated_input_sha256,delegated_input)
    values(sid,account,'Outra capacidade','tecnologia',client,'different-request',
      repeat('b',64),'{}');
    raise exception 'Segunda criação deveria ser rejeitada';
  exception when unique_violation then null;
  end;
  -- Origem incompleta não pode parecer uma operação delegada rastreável.
  begin
    insert into public.capacidades(sujeito_id,criado_por_conta_id,descricao,categoria,delegated_client_id)
    values(sid,account,'Origem incompleta','tecnologia',gen_random_uuid());
    raise exception 'Origem incompleta deveria ser rejeitada';
  exception when check_violation then null;
  end;
  -- Contrato de edição manual existente: muda o conteúdo/versão, conserva a origem.
  update public.capacidades set descricao='Correção humana sintética',versao=versao+1 where id=cap;
  select * into strict observed from public.capacidades where id=cap;
  assert observed.descricao='Correção humana sintética' and observed.versao=2;
  assert observed.delegated_client_id=client and observed.delegated_operation_id='synthetic-operation';
  assert observed.delegated_input_sha256=repeat('a',64);
  assert not has_column_privilege('anon','public.capacidades','delegated_input','select');
  assert not has_column_privilege('authenticated','public.capacidades','delegated_input','select');
end $$;
rollback;
