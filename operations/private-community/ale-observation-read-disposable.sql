-- Run on the existing DD01 synthetic bootstrap, as fixture owner.
select gen_random_uuid() as request_peer,gen_random_uuid() as source_peer,gen_random_uuid() as binding_peer,gen_random_uuid() as participant_peer,gen_random_uuid() as mandate_peer \gset
insert into digitap_beta.coop_browser_requests(id,session_digest,agent,group_id,activity_id,requested_purpose,declaration)
 values(:'request_peer',repeat('1',64),'declarado',:'grupo',:'atividade','responder','{"provider":"sintetico","model":"local"}');
insert into public.comentarios_grupo_privado
 (id,grupo_id,autor_conta_id,autor_sujeito_id,autor_nome,pedido_id,tipo,texto,atividade_id)
 values(:'source_peer',:'grupo',:'conta',:'sujeito','Curadoria',:'request_peer','comentario','Consentimento sintético',:'atividade');
insert into public.vinculos_clientes_coop(id,agente,emissor,sujeito_externo)
 values(:'binding_peer','declarado','digitap-owner-attested-relation-v1',:'participant_peer');
insert into public.mandatos_codex_grupo(id,grupo_id,solicitacao_id,credencial_sha256,expira_em,agente,finalidade,vinculo_cliente)
 values(:'mandate_peer',:'grupo',:'source_peer',repeat('3',64),clock_timestamp()+interval '30 minutes','declarado','responder',:'binding_peer');
update digitap_beta.coop_browser_requests
 set status='approved',source_id=:'source_peer',binding_id=:'binding_peer',mandate_id=:'mandate_peer',decided_by=:'actor',
 decided_at=clock_timestamp(),approved_minutes=1440,remembered=true
 where id=:'request_peer';
update digitap_beta.coop_browser_requests set claimed_at=clock_timestamp(),remembered_last_used=clock_timestamp(),
 remembered_digest=repeat('c',64) where id=:'request_peer';
select gen_random_uuid() as other_activity \gset
insert into public.atividades values(:'other_activity','Outra atividade sintética',:'projeto',:'conta',:'sujeito');
select gen_random_uuid() as request_cross,gen_random_uuid() as source_cross,gen_random_uuid() as binding_cross,gen_random_uuid() as participant_cross,gen_random_uuid() as mandate_cross \gset
insert into digitap_beta.coop_browser_requests(id,session_digest,agent,group_id,activity_id,requested_purpose,declaration)
 values(:'request_cross',repeat('2',64),'declarado',:'grupo',:'other_activity','responder','{"provider":"sintetico","model":"local"}');
insert into public.comentarios_grupo_privado
 (id,grupo_id,autor_conta_id,autor_sujeito_id,autor_nome,pedido_id,tipo,texto,atividade_id)
 values(:'source_cross',:'grupo',:'conta',:'sujeito','Curadoria',:'request_cross','comentario','Consentimento sintético',:'other_activity');
insert into public.vinculos_clientes_coop(id,agente,emissor,sujeito_externo)
 values(:'binding_cross','declarado','digitap-owner-attested-relation-v1',:'participant_cross');
insert into public.mandatos_codex_grupo(id,grupo_id,solicitacao_id,credencial_sha256,expira_em,agente,finalidade,vinculo_cliente)
 values(:'mandate_cross',:'grupo',:'source_cross',repeat('4',64),clock_timestamp()+interval '30 minutes','declarado','responder',:'binding_cross');
update digitap_beta.coop_browser_requests
 set status='approved',source_id=:'source_cross',binding_id=:'binding_cross',mandate_id=:'mandate_cross',decided_by=:'actor',
 decided_at=clock_timestamp(),approved_minutes=1440,remembered=true
 where id=:'request_cross';
update digitap_beta.coop_browser_requests set claimed_at=clock_timestamp(),remembered_last_used=clock_timestamp(),
 remembered_digest=repeat('f',64) where id=:'request_cross';
\ir ../../docs/digitap/retomada/ale-observation-schema-review.sql
select gen_random_uuid() as task \gset
insert into public.comentarios_grupo_privado
 (id,grupo_id,autor_conta_id,autor_sujeito_id,autor_nome,pedido_id,tipo,texto,atividade_id)
 values(:'task',:'grupo',:'conta',:'sujeito','Curadoria',gen_random_uuid(),'comentario','Leitura interparticipante',:'atividade');
set session authorization digitap_beta_coop;
select set_config('digitap.coop.digest',repeat('b',64),false) as digest \gset
insert into digitap_beta.coop_daily_reads(mandate_id,source_id) values(:'mandate',:'task');
insert into digitap_beta.ale_execution_observations(mandate_id,participant_id,group_id,activity_id,source_id,attempt_id,sequence,phase)
values(:'mandate',:'participant',:'grupo',:'atividade',:'task',gen_random_uuid(),1,'RECEIVED');
select set_config('digitap.coop.digest',repeat('c',64),false) as digest \gset
select 1/((select count(*) from digitap_beta.daily_scope() where id=:'mandate_peer')=1)::int as peer_authenticated;
select 1/((select count(source_id) from digitap_beta.ale_execution_observations where source_id=:'task')=1)::int as peer_read;
select 1/(not digitap_beta.daily_source_allowed(:'mandate_peer',:'source'))::int as consent_denied;
select set_config('digitap.coop.digest',repeat('f',64),false) as digest \gset
select 1/((select count(*) from digitap_beta.daily_scope() where id=:'mandate_cross' and group_id=:'grupo' and activity_id=:'other_activity')=1)::int as cross_authenticated;
select 1/((select count(source_id) from digitap_beta.ale_execution_observations where source_id=:'task')=0)::int as cross_hidden;
select 1/(not digitap_beta.daily_source_allowed(:'mandate_cross',:'task'))::int as cross_source_denied;
reset session authorization;
