-- BenchMarkr Phase 5 Database Schema (PostgreSQL / Supabase)
create extension if not exists "pgcrypto";

-- 1. Shareable Competitive Intelligence Reports
create table if not exists public.reports (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  user_url text not null,
  competitor_urls jsonb not null default '[]'::jsonb,
  provider_mode text not null default 'auto',
  consensus_confidence int,
  report_data jsonb not null,
  created_at timestamptz not null default now()
);

create index if not exists idx_reports_slug on public.reports (slug);
create index if not exists idx_reports_created_at on public.reports (created_at desc);

-- 2. Watched Competitors for Automated Change Monitoring
create table if not exists public.watched_competitors (
  id uuid primary key default gen_random_uuid(),
  url text unique not null,
  last_content_hash text,
  last_snapshot text,
  last_change_summary text,
  last_checked_at timestamptz,
  alert_email text,
  created_at timestamptz not null default now()
);

create index if not exists idx_watched_competitors_url on public.watched_competitors (url);
