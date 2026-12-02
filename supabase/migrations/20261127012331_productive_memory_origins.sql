-- Restricted references to cooperation events. Existing declarations retain a null origin.
alter table public.capacidades
  add column origem_atividade_id uuid,
  add column origem_sequencia integer,
  add constraint capacidades_origem_completa
    check ((origem_atividade_id is null) = (origem_sequencia is null)),
  add constraint capacidades_origem_evento
    foreign key (origem_atividade_id,sujeito_id,origem_sequencia)
    references public.cooperation_events(activity_id,provider_id,sequence) on delete restrict;

alter table public.interesses_necessidade
  add column origem_atividade_id uuid,
  add column origem_sequencia integer,
  add constraint interesses_origem_completa
    check ((origem_atividade_id is null) = (origem_sequencia is null)),
  add constraint interesses_origem_evento
    foreign key (origem_atividade_id,sujeito_id,origem_sequencia)
    references public.cooperation_events(activity_id,provider_id,sequence) on delete restrict;
