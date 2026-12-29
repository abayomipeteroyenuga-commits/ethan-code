-- Ethan Code learner cloud progress
-- Apply to the ETHAN CODE Neon project, database ethancode, production branch.
-- This is additive: it does not alter or delete classroom records.
create table if not exists public.ethan_code_learner_progress (
  user_id text primary key default auth.user_id() not null,
  state jsonb not null default '{"done":[],"stars":0,"checks":{},"missions":{}}'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.ethan_code_learner_progress enable row level security;

-- The authenticated Data API role receives only the operations protected by RLS.
grant select, insert, update on public.ethan_code_learner_progress to authenticated;

drop policy if exists learner_progress_read_own on public.ethan_code_learner_progress;
create policy learner_progress_read_own
  on public.ethan_code_learner_progress for select to authenticated
  using (user_id = auth.user_id());

drop policy if exists learner_progress_insert_own on public.ethan_code_learner_progress;
create policy learner_progress_insert_own
  on public.ethan_code_learner_progress for insert to authenticated
  with check (user_id = auth.user_id());

drop policy if exists learner_progress_update_own on public.ethan_code_learner_progress;
create policy learner_progress_update_own
  on public.ethan_code_learner_progress for update to authenticated
  using (user_id = auth.user_id())
  with check (user_id = auth.user_id());
