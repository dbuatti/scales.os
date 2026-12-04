-- ============================================================================
-- 0010_scale_review_schedule.sql
-- Spaced-repetition review schedule for mastered scale permutations.
-- Each row tracks the current review interval index and the next due date so
-- the app can resurface previously-mastered items for maintenance practice.
-- Safe to run multiple times.
-- ============================================================================

create table if not exists public.scale_review_schedule (
  id                   uuid primary key default gen_random_uuid(),
  user_id              uuid not null references auth.users (id) on delete cascade,
  scale_permutation_id text not null,
  interval_index       integer not null default 0,
  next_review_date     timestamptz not null default now(),
  last_reviewed_at     timestamptz,
  created_at           timestamptz not null default now(),
  updated_at           timestamptz not null default now(),
  unique (user_id, scale_permutation_id)
);

create index if not exists idx_review_schedule_user_id
  on public.scale_review_schedule (user_id);
create index if not exists idx_review_schedule_due
  on public.scale_review_schedule (user_id, next_review_date);

alter table public.scale_review_schedule enable row level security;

drop policy if exists scales_owner_all on public.scale_review_schedule;
create policy scales_owner_all on public.scale_review_schedule
  for all to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

comment on table public.scale_review_schedule is
  'Spaced-repetition review schedule for mastered scale permutations.';