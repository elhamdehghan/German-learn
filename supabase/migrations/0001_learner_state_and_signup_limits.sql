create table public.learner_state (
  user_id uuid primary key references auth.users (id) on delete cascade,
  state jsonb not null default '{}'::jsonb check (jsonb_typeof(state) = 'object' and pg_column_size(state) < 1000000),
  updated_at timestamptz not null default now()
);
comment on table public.learner_state is 'One row per learner: merged progress (stops, spaced repetition, daily XP, settings).';

alter table public.learner_state enable row level security;

create policy "Learners read their own state" on public.learner_state
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "Learners create their own state" on public.learner_state
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "Learners update their own state" on public.learner_state
  for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "Learners delete their own state" on public.learner_state
  for delete to authenticated using ((select auth.uid()) = user_id);

revoke all on public.learner_state from anon;
grant select, insert, update, delete on public.learner_state to authenticated;

-- Only the sign-up edge function (service role) touches this table.
create table public.signup_attempts (
  id bigint generated always as identity primary key,
  ip_hash text not null,
  created_at timestamptz not null default now()
);
create index signup_attempts_ip_time on public.signup_attempts (ip_hash, created_at desc);
alter table public.signup_attempts enable row level security;
revoke all on public.signup_attempts from anon, authenticated;
grant select, insert, delete on public.signup_attempts to service_role;
