-- BenchMarkr Phase 7 Auth, User Accounts & Row Level Security Migration
-- Run this in your Supabase SQL Editor after supabase/schema.sql.

-- 1. Attach user_id (referencing auth.users) to reports & watched_competitors
alter table public.reports
  add column if not exists user_id uuid references auth.users(id) on delete cascade;

alter table public.watched_competitors
  add column if not exists user_id uuid references auth.users(id) on delete cascade;

create index if not exists idx_reports_user_id
  on public.reports (user_id, created_at desc);

create index if not exists idx_watched_competitors_user_id
  on public.watched_competitors (user_id, created_at desc);

-- 2. Scope watched_competitors uniqueness per user so multiple users can watch the same domain
alter table public.watched_competitors
  drop constraint if exists watched_competitors_url_key;

drop index if exists idx_watched_competitors_url;
create index if not exists idx_watched_competitors_url
  on public.watched_competitors (url);

drop index if exists idx_watched_competitors_user_url;
create unique index idx_watched_competitors_user_url
  on public.watched_competitors (user_id, url)
  where user_id is not null;

drop index if exists idx_watched_competitors_guest_url;
create unique index idx_watched_competitors_guest_url
  on public.watched_competitors (url)
  where user_id is null;

-- 3. Enable Row Level Security (RLS)
alter table public.reports enable row level security;
alter table public.watched_competitors enable row level security;

-- 4. RLS Policies for `reports`
-- Users can SELECT, INSERT, and DELETE their own rows (auth.uid() = user_id)
-- Anyone can SELECT shareable reports by unique slug for public /report/[slug] links
drop policy if exists "Users can view their own reports" on public.reports;
drop policy if exists "Anyone can view shareable reports by slug" on public.reports;
drop policy if exists "Users can insert their own reports" on public.reports;
drop policy if exists "Users can delete their own reports" on public.reports;

create policy "Users can view their own reports"
  on public.reports
  for select
  using (auth.uid() = user_id);

create policy "Anyone can view shareable reports by slug"
  on public.reports
  for select
  using (slug is not null);

create policy "Users can insert their own reports"
  on public.reports
  for insert
  to authenticated
  with check (auth.uid() = user_id);

create policy "Users can delete their own reports"
  on public.reports
  for delete
  to authenticated
  using (auth.uid() = user_id);

-- 5. RLS Policies for `watched_competitors`
-- Strict per-user isolation: users can only SELECT, INSERT, UPDATE, and DELETE their own rows
drop policy if exists "Users can view their own watched competitors" on public.watched_competitors;
drop policy if exists "Users can insert their own watched competitors" on public.watched_competitors;
drop policy if exists "Users can update their own watched competitors" on public.watched_competitors;
drop policy if exists "Users can delete their own watched competitors" on public.watched_competitors;

create policy "Users can view their own watched competitors"
  on public.watched_competitors
  for select
  to authenticated
  using (auth.uid() = user_id);

create policy "Users can insert their own watched competitors"
  on public.watched_competitors
  for insert
  to authenticated
  with check (auth.uid() = user_id);

create policy "Users can update their own watched competitors"
  on public.watched_competitors
  for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Users can delete their own watched competitors"
  on public.watched_competitors
  for delete
  to authenticated
  using (auth.uid() = user_id);
