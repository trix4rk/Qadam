-- =============================================================================
-- Qadam — Supabase Production Schema (Postgres + Strict Row-Level Security)
-- Paste this entire file into Supabase Dashboard -> SQL Editor -> Run
-- =============================================================================

create extension if not exists pgcrypto;

-- Helper: updated_at auto-touch
create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- =============================================================================
-- 1. PROFILES (1 row per auth.users account)
-- =============================================================================
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  name text not null default '',
  email text not null default '',
  role text not null default 'user' check (role in ('user', 'owner')),
  setup boolean not null default false,
  step integer not null default 1,
  steps_done jsonb not null default '[0]'::jsonb,
  hidden jsonb not null default '[]'::jsonb,
  backup_at date,
  timezone text not null default 'Asia/Kolkata',
  gcal_prefs jsonb not null default '{"tasks":true,"prayers":true,"milestones":true,"special":true}'::jsonb,
  pin_hash text,
  pin_salt text,
  pin_lock_minutes integer not null default 15,
  consent_version text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger trg_profiles_updated
  before update on public.profiles
  for each row execute function public.set_updated_at();

-- Helper: check if current user is an Owner
create or replace function public.is_owner()
returns boolean language sql stable security definer as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'owner'
  );
$$;

-- Auto-create profile row when a new user signs up
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, email, name, role)
  values (
    new.id,
    coalesce(new.email, ''),
    coalesce(new.raw_user_meta_data->>'name', split_part(coalesce(new.email, ''), '@', 1)),
    case when not exists (select 1 from public.profiles) then 'owner' else 'user' end
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

alter table public.profiles enable row level security;

create policy "Users can read own profile"
  on public.profiles for select using (auth.uid() = id);

create policy "Users can update own profile (except role)"
  on public.profiles for update
  using (auth.uid() = id)
  with check (auth.uid() = id and role = (select role from public.profiles where id = auth.uid()));

-- =============================================================================
-- 2. QADAM RECORDS (all 21 active tables, per-record sync + soft delete)
-- Tables: areas, goals, milestones, tasks, habits, challenges, payments,
--         reviews, timelog, unfinished, routines, blocks, special, entries,
--         funds, lists, listrows, checkins, tight, qada, body
-- =============================================================================
create table if not exists public.qadam_records (
  user_id uuid not null references auth.users(id) on delete cascade,
  table_name text not null,
  id text not null,
  data jsonb not null default '{}'::jsonb,
  gcal_event_id text,
  deleted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (user_id, table_name, id)
);

create index if not exists idx_qadam_records_user_table
  on public.qadam_records (user_id, table_name)
  where deleted_at is null;

create index if not exists idx_qadam_records_gcal
  on public.qadam_records (user_id, gcal_event_id)
  where gcal_event_id is not null;

create trigger trg_qadam_records_updated
  before update on public.qadam_records
  for each row execute function public.set_updated_at();

alter table public.qadam_records enable row level security;

create policy "Users manage own qadam_records"
  on public.qadam_records for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- =============================================================================
-- 3. USER ANSWERS (onboarding & settings answers)
-- =============================================================================
create table if not exists public.user_answers (
  user_id uuid primary key references auth.users(id) on delete cascade,
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

create trigger trg_user_answers_updated
  before update on public.user_answers
  for each row execute function public.set_updated_at();

alter table public.user_answers enable row level security;

create policy "Users manage own answers"
  on public.user_answers for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- =============================================================================
-- 4. DAILY LOGS (fast per-day writes for ticks, water, sleep, prayer status)
-- =============================================================================
create table if not exists public.daily_logs (
  user_id uuid not null references auth.users(id) on delete cascade,
  log_date date not null,
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  primary key (user_id, log_date)
);

create trigger trg_daily_logs_updated
  before update on public.daily_logs
  for each row execute function public.set_updated_at();

alter table public.daily_logs enable row level security;

create policy "Users manage own daily_logs"
  on public.daily_logs for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- =============================================================================
-- 5. OWNER CONFIG (global questions & starter lists — owner write, auth read)
-- =============================================================================
create table if not exists public.owner_config (
  key text primary key,
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

create trigger trg_owner_config_updated
  before update on public.owner_config
  for each row execute function public.set_updated_at();

alter table public.owner_config enable row level security;

create policy "Authenticated users read owner_config"
  on public.owner_config for select
  using (auth.role() = 'authenticated');

create policy "Only owners modify owner_config"
  on public.owner_config for all
  using (public.is_owner())
  with check (public.is_owner());

-- =============================================================================
-- 6. PUSH SUBSCRIPTIONS (Activity 7B — Web Push / VAPID)
-- =============================================================================
create table if not exists public.push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  endpoint text not null unique,
  p256dh text not null,
  auth_key text not null,
  device_label text,
  created_at timestamptz not null default now()
);

alter table public.push_subscriptions enable row level security;

create policy "Users manage own push_subscriptions"
  on public.push_subscriptions for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- =============================================================================
-- 7. CONSENT LOGS (immutable India DPDP Act 2023/2025 audit trail)
-- =============================================================================
create table if not exists public.consent_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  purpose text not null,
  notice_version text not null,
  granted boolean not null,
  accepted_at timestamptz not null default now()
);

alter table public.consent_logs enable row level security;

create policy "Users can read and insert own consent_logs"
  on public.consent_logs for select using (auth.uid() = user_id);

create policy "Users can append own consent_logs"
  on public.consent_logs for insert with check (auth.uid() = user_id);

-- =============================================================================
-- 8. SCHEMA VERSION TRACKER
-- =============================================================================
create table if not exists public.schema_meta (
  key text primary key,
  value text not null,
  updated_at timestamptz not null default now()
);

insert into public.schema_meta (key, value)
values ('qadam_schema_version', '1')
on conflict (key) do nothing;

alter table public.schema_meta enable row level security;

create policy "Authenticated users read schema_meta"
  on public.schema_meta for select using (auth.role() = 'authenticated');

-- =============================================================================
-- 9. GRANTS (Required so Supabase authenticated role can access tables under RLS)
-- =============================================================================
grant usage on schema public to anon, authenticated;
grant select, update on public.profiles to authenticated;
grant select, insert, update, delete on public.qadam_records to authenticated;
grant select, insert, update, delete on public.user_answers to authenticated;
grant select, insert, update, delete on public.daily_logs to authenticated;
grant select, insert, update, delete on public.owner_config to authenticated;
grant select, insert, update, delete on public.push_subscriptions to authenticated;
grant select, insert on public.consent_logs to authenticated;
grant select on public.schema_meta to authenticated;

-- =============================================================================
-- 10. REALTIME (Instant cross-device sync without manual refresh)
-- =============================================================================
alter table public.qadam_records replica identity full;
alter table public.daily_logs replica identity full;
alter table public.user_answers replica identity full;
alter publication supabase_realtime add table public.qadam_records;
alter publication supabase_realtime add table public.daily_logs;
alter publication supabase_realtime add table public.user_answers;
