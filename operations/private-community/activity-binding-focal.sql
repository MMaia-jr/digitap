-- Synthetic, disposable PostgreSQL fixture. Run inside a transaction; no hosted data.
begin;
insert into auth.users(id) values ('00000000-0000-4000-8000-000000000001');
insert into public.contas_acesso(id, auth_user_id, papel, situacao)
values ('00000000-0000-4000-8000-000000000002','00000000-0000-4000-8000-000000000001','editor','ativa');
insert into public.sujeitos_publicadores(id,tipo,nome_publico,estado,origem,criado_por_conta_id)
values ('00000000-0000-4000-8000-000000000003','pessoa_fisica','Pessoa sintética','ativo','cadastro','00000000-0000-4000-8000-000000000002');
insert into public.pessoas_fisicas(sujeito_id,conta_id)
values ('00000000-0000-4000-8000-000000000003','00000000-0000-4000-8000-000000000002');
insert into public.projetos(id,sujeito_id,titulo,ano)
values ('00000000-0000-4000-8000-000000000004','00000000-0000-4000-8000-000000000003','Projeto sintético',2026),
       ('00000000-0000-4000-8000-000000000005','00000000-0000-4000-8000-000000000003','Outro projeto sintético',2026);
insert into public.comunidades_privadas(id,titular_id,nome)
values ('00000000-0000-4000-8000-000000000006','00000000-0000-4000-8000-000000000003','Comunidade sintética');
insert into public.grupos_privados(id,comunidade_id,titular_id,projeto_id,nome)
values ('00000000-0000-4000-8000-000000000007','00000000-0000-4000-8000-000000000006','00000000-0000-4000-8000-000000000003','00000000-0000-4000-8000-000000000004','Grupo sintético');
-- The seed does not exercise existing activity lifecycle triggers.
alter table public.atividades disable trigger user;
insert into public.atividades(id,criada_por_conta_id,titulo,descricao,inicio_previsto,orientacao_acesso,sujeito_id,politica_publicacao,projeto_id,criado_por_sujeito_id)
values ('00000000-0000-4000-8000-000000000008','00000000-0000-4000-8000-000000000002','Atividade sintética','Descrição sintética suficiente',now(),'Acesso privado','00000000-0000-4000-8000-000000000003','i4','00000000-0000-4000-8000-000000000004','00000000-0000-4000-8000-000000000003'),
       ('00000000-0000-4000-8000-000000000009','00000000-0000-4000-8000-000000000002','Atividade de outro projeto','Descrição sintética suficiente',now(),'Acesso privado','00000000-0000-4000-8000-000000000003','i4','00000000-0000-4000-8000-000000000005','00000000-0000-4000-8000-000000000003');
alter table public.atividades enable trigger user;
insert into public.comentarios_grupo_privado(id,grupo_id,autor_conta_id,autor_sujeito_id,autor_nome,pedido_id,tipo,texto,atividade_id)
values ('00000000-0000-4000-8000-00000000000a','00000000-0000-4000-8000-000000000007','00000000-0000-4000-8000-000000000002','00000000-0000-4000-8000-000000000003','Pessoa sintética','00000000-0000-4000-8000-00000000000b','comentario','Solicitação sintética','00000000-0000-4000-8000-000000000008');
insert into public.vinculos_clientes_coop(id,agente,emissor,sujeito_externo)
values ('00000000-0000-4000-8000-000000000010','Codex','emissor-sintetico','sujeito-sintetico');
insert into public.mandatos_codex_grupo(id,grupo_id,solicitacao_id,credencial_sha256,expira_em,agente,finalidade,vinculo_cliente)
values ('00000000-0000-4000-8000-00000000000c','00000000-0000-4000-8000-000000000007','00000000-0000-4000-8000-00000000000a',repeat('0',64),now()+interval '1 hour','Codex','responder','00000000-0000-4000-8000-000000000010');
insert into public.comentarios_grupo_privado(grupo_id,autor_nome,pedido_id,tipo,texto,atividade_id,mandato_codex_id,evidencia_commit)
values ('00000000-0000-4000-8000-000000000007','Codex','00000000-0000-4000-8000-00000000000d','comentario','Resposta sintética','00000000-0000-4000-8000-000000000008','00000000-0000-4000-8000-00000000000c',repeat('a',40));
do $$
begin
 begin
  insert into public.comentarios_grupo_privado(grupo_id,autor_conta_id,autor_sujeito_id,autor_nome,pedido_id,tipo,texto,atividade_id)
  values ('00000000-0000-4000-8000-000000000007','00000000-0000-4000-8000-000000000002','00000000-0000-4000-8000-000000000003','Pessoa sintética','00000000-0000-4000-8000-00000000000e','comentario','Outra atividade','00000000-0000-4000-8000-000000000009');
  raise exception 'FAIL: cross-project link accepted';
 exception when check_violation then null; end;
 begin
  insert into public.comentarios_grupo_privado(grupo_id,autor_nome,pedido_id,tipo,texto,atividade_id,mandato_codex_id,evidencia_commit)
  values ('00000000-0000-4000-8000-000000000007','Codex','00000000-0000-4000-8000-00000000000f','comentario','Resposta desviada',null,'00000000-0000-4000-8000-00000000000c',repeat('b',40));
  raise exception 'FAIL: changed source activity accepted';
 exception when check_violation then null; end;
end;
$$;
rollback;
