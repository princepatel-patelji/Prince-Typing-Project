-- ════════════════════════════════════════════════════════════════
-- KeyDrift v2.0.0 — Supabase PostgreSQL Schema, RLS & Triggers
-- Run this ENTIRE script once inside Supabase Dashboard -> SQL Editor.
-- Safe to re-run (uses IF NOT EXISTS / CREATE OR REPLACE).
-- ════════════════════════════════════════════════════════════════

-- 1. PROFILES TABLE (1 row per authenticated user)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text not null,
  display_name text not null default 'Driver',
  avatar text not null default 'A',
  country text not null default '',
  show_country boolean not null default false,
  selected_vehicle text not null default 'apex-hatch',
  vehicle_custom jsonb not null default '{}'::jsonb,
  unlocked_vehicles jsonb not null default '["apex-hatch","kuro-s14"]'::jsonb,
  theme text not null default 'warm-paper',
  settings jsonb not null default '{}'::jsonb,
  goals jsonb not null default '{}'::jsonb,
  weak_keys jsonb not null default '{}'::jsonb,
  achievements jsonb not null default '[]'::jsonb,
  social_links jsonb not null default '{"instagram":{"url":"","public":false},"youtube":{"url":"","public":false},"website":{"url":"","public":false}}'::jsonb,
  xp integer not null default 0 check (xp >= 0),
  best_wpm integer not null default 0 check (best_wpm >= 0 and best_wpm <= 350),
  best_accuracy numeric(5,2) not null default 0 check (best_accuracy >= 0 and best_accuracy <= 100),
  avg_accuracy numeric(5,2) not null default 0 check (avg_accuracy >= 0 and avg_accuracy <= 100),
  total_races integer not null default 0 check (total_races >= 0),
  total_words integer not null default 0 check (total_words >= 0),
  total_time_sec integer not null default 0 check (total_time_sec >= 0),
  streak integer not null default 0 check (streak >= 0),
  last_active_date text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint username_format check (char_length(username) between 3 and 20 and username ~ '^[a-zA-Z0-9_]+$')
);

-- Case-insensitive unique username index
create unique index if not exists idx_profiles_username_lower on public.profiles (lower(username));

-- 2. RACES TABLE (every real completed typing race)
create table if not exists public.races (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  mode text not null,
  label text not null default '',
  difficulty text not null default 'medium',
  category text not null default 'common',
  lang text not null default 'en200',
  duration_sec integer not null default 0 check (duration_sec >= 0 and duration_sec <= 3600),
  net_wpm integer not null check (net_wpm >= 0 and net_wpm <= 350),
  raw_wpm integer not null check (raw_wpm >= 0 and raw_wpm <= 400),
  accuracy numeric(5,2) not null check (accuracy >= 0 and accuracy <= 100),
  consistency integer not null default 0 check (consistency >= 0 and consistency <= 100),
  errors integer not null default 0 check (errors >= 0),
  correct_chars integer not null default 0 check (correct_chars >= 0),
  total_chars integer not null default 0 check (total_chars >= 0),
  vehicle_id text not null default 'apex-hatch',
  punct boolean not null default false,
  nums boolean not null default false,
  exam_passed boolean,
  is_daily boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists idx_races_user_created on public.races (user_id, created_at desc);
create index if not exists idx_races_created_wpm on public.races (created_at desc, net_wpm desc);

-- 3. AUTO-UPDATE updated_at TIMESTAMP
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_profiles_updated_at on public.profiles;
create trigger trg_profiles_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

-- 4. AUTO-CREATE PROFILE ON SIGNUP (guarantees every registered user gets a unique profile)
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  raw_un text;
  clean_un text;
  disp text;
begin
  raw_un := coalesce(new.raw_user_meta_data->>'username', split_part(new.email, '@', 1));
  clean_un := regexp_replace(lower(raw_un), '[^a-z0-9_]', '', 'g');
  if char_length(clean_un) < 3 then
    clean_un := 'driver_' || substr(replace(new.id::text, '-', ''), 1, 6);
  end if;
  clean_un := substr(clean_un, 1, 20);

  -- Append short suffix if username already exists
  if exists (select 1 from public.profiles where lower(username) = lower(clean_un)) then
    clean_un := substr(clean_un, 1, 14) || '_' || substr(replace(new.id::text, '-', ''), 1, 5);
  end if;

  disp := coalesce(nullif(trim(new.raw_user_meta_data->>'display_name'), ''), clean_un);

  insert into public.profiles (id, username, display_name, avatar)
  values (new.id, clean_un, substr(disp, 1, 24), upper(substr(disp, 1, 1)))
  on conflict (id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- 5. AUTO-RECOMPUTE PROFILE AGGREGATE STATS WHEN A RACE IS RECORDED
create or replace function public.sync_profile_after_race()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  new_best_wpm integer;
  new_best_acc numeric(5,2);
  new_avg_acc numeric(5,2);
  new_total integer;
  new_time integer;
  new_words integer;
  earned_xp integer;
begin
  select
    coalesce(max(net_wpm) filter (where accuracy >= 80), 0),
    coalesce(max(accuracy), 0),
    coalesce(round(avg(accuracy)::numeric, 2), 0),
    count(*)::integer,
    coalesce(sum(duration_sec), 0)::integer,
    coalesce(round(sum(correct_chars) / 5.0), 0)::integer
  into new_best_wpm, new_best_acc, new_avg_acc, new_total, new_time, new_words
  from public.races
  where user_id = new.user_id;

  earned_xp := case
    when new.total_chars >= 15 and new.duration_sec >= 5 then
      least(250, greatest(5, round(new.correct_chars / 4.0)::integer +
        case when new.accuracy >= 98 then 25 when new.accuracy >= 95 then 15 when new.accuracy >= 90 then 8 else 0 end +
        case when coalesce(new.exam_passed, false) then 40 else 0 end +
        case when new.is_daily then 30 else 0 end))
    else 0
  end;

  update public.profiles
  set
    best_wpm = greatest(best_wpm, new_best_wpm),
    best_accuracy = greatest(best_accuracy, new_best_acc),
    avg_accuracy = new_avg_acc,
    total_races = new_total,
    total_time_sec = new_time,
    total_words = new_words,
    xp = xp + earned_xp
  where id = new.user_id;

  return new;
end;
$$;

drop trigger if exists trg_sync_profile_after_race on public.races;
create trigger trg_sync_profile_after_race
  after insert on public.races
  for each row execute function public.sync_profile_after_race();

-- 6. ROW LEVEL SECURITY (RLS)
alter table public.profiles enable row level security;
alter table public.races enable row level security;

-- Profiles: users can read/insert/update ONLY their own full private row
drop policy if exists "profiles_select_own" on public.profiles;
create policy "profiles_select_own" on public.profiles
  for select using (auth.uid() = id);

drop policy if exists "profiles_insert_own" on public.profiles;
create policy "profiles_insert_own" on public.profiles
  for insert with check (auth.uid() = id);

drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own" on public.profiles
  for update using (auth.uid() = id) with check (auth.uid() = id);

-- Races: users can insert/read only their own races
drop policy if exists "races_select_own" on public.races;
create policy "races_select_own" on public.races
  for select using (auth.uid() = user_id);

drop policy if exists "races_insert_own" on public.races;
create policy "races_insert_own" on public.races
  for insert with check (auth.uid() = user_id);

-- 7. PUBLIC GLOBAL LEADERBOARD VIEW (NO private emails, NO private social links, NO hidden countries)
create or replace view public.leaderboard_public
with (security_invoker = false) as
select
  p.id,
  p.username,
  p.display_name,
  p.avatar,
  case when p.show_country then p.country else '' end as country,
  p.selected_vehicle,
  coalesce(p.vehicle_custom -> p.selected_vehicle, '{}'::jsonb) as vehicle_livery,
  p.best_wpm,
  p.best_accuracy,
  p.avg_accuracy,
  p.total_races,
  p.xp,
  p.achievements,
  jsonb_build_object(
    'instagram', case when coalesce((p.social_links->'instagram'->>'public')::boolean, false) then coalesce(p.social_links->'instagram'->>'url', '') else '' end,
    'youtube',   case when coalesce((p.social_links->'youtube'->>'public')::boolean, false)   then coalesce(p.social_links->'youtube'->>'url', '')   else '' end,
    'website',   case when coalesce((p.social_links->'website'->>'public')::boolean, false)   then coalesce(p.social_links->'website'->>'url', '')   else '' end
  ) as public_socials,
  p.updated_at
from public.profiles p
where p.total_races > 0
order by p.best_wpm desc, p.best_accuracy desc, p.total_races desc;

grant select on public.leaderboard_public to anon, authenticated;

-- 8. RPC FUNCTION: Period-filtered leaderboard (all | week | today)
create or replace function public.get_leaderboard(period text default 'all', max_rows integer default 50)
returns table (
  id uuid,
  username text,
  display_name text,
  avatar text,
  country text,
  selected_vehicle text,
  vehicle_livery jsonb,
  best_wpm integer,
  accuracy numeric,
  total_races bigint,
  xp integer,
  achievements jsonb,
  public_socials jsonb
)
language sql
security definer
set search_path = public
as $$
  with filtered_races as (
    select r.*
    from public.races r
    where
      case
        when period = 'today' then r.created_at >= date_trunc('day', now())
        when period = 'week'  then r.created_at >= now() - interval '7 days'
        else true
      end
      and r.accuracy >= 80
  ),
  agg as (
    select
      user_id,
      max(net_wpm) as top_wpm,
      round(avg(accuracy)::numeric, 1) as avg_acc,
      count(*) as race_cnt
    from filtered_races
    group by user_id
  )
  select
    p.id,
    p.username,
    p.display_name,
    p.avatar,
    case when p.show_country then p.country else '' end as country,
    p.selected_vehicle,
    coalesce(p.vehicle_custom -> p.selected_vehicle, '{}'::jsonb) as vehicle_livery,
    a.top_wpm as best_wpm,
    a.avg_acc as accuracy,
    a.race_cnt as total_races,
    p.xp,
    p.achievements,
    jsonb_build_object(
      'instagram', case when coalesce((p.social_links->'instagram'->>'public')::boolean, false) then coalesce(p.social_links->'instagram'->>'url', '') else '' end,
      'youtube',   case when coalesce((p.social_links->'youtube'->>'public')::boolean, false)   then coalesce(p.social_links->'youtube'->>'url', '')   else '' end,
      'website',   case when coalesce((p.social_links->'website'->>'public')::boolean, false)   then coalesce(p.social_links->'website'->>'url', '')   else '' end
    ) as public_socials
  from agg a
  join public.profiles p on p.id = a.user_id
  order by a.top_wpm desc, a.avg_acc desc, a.race_cnt desc
  limit greatest(1, least(100, max_rows));
$$;

grant execute on function public.get_leaderboard(text, integer) to anon, authenticated;

-- 9. RPC FUNCTION: Check if username is available during signup
create or replace function public.check_username_available(candidate text)
returns boolean
language sql
security definer
set search_path = public
as $$
  select not exists (
    select 1 from public.profiles where lower(username) = lower(trim(candidate))
  );
$$;

grant execute on function public.check_username_available(text) to anon, authenticated;
