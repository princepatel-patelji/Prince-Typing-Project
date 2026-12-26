-- ════════════════════════════════════════════════════════════════
-- KeyDrift v3.0.0 — Supabase PostgreSQL Schema, RLS, Atomic RPCs
-- & Realtime Multiplayer (Rooms, Participants, Invitations)
-- Run this ENTIRE script once inside Supabase Dashboard -> SQL Editor.
-- Safe to re-run (uses IF NOT EXISTS / CREATE OR REPLACE / DO blocks).
-- ════════════════════════════════════════════════════════════════

-- 1. PROFILES TABLE (1 row per authenticated user)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text not null,
  display_name text not null default 'Driver',
  avatar text not null default 'D',
  country text not null default '',
  show_country boolean not null default false,
  selected_vehicle text not null default 'mahindra-thar',
  vehicle_custom jsonb not null default '{}'::jsonb,
  unlocked_vehicles jsonb not null default '["mahindra-thar","maruti-swift","apex-hatch","kuro-s14"]'::jsonb,
  theme text not null default 'prince-editorial',
  settings jsonb not null default '{}'::jsonb,
  font_prefs jsonb not null default '{}'::jsonb,
  goals jsonb not null default '{}'::jsonb,
  weak_keys jsonb not null default '{}'::jsonb,
  achievements jsonb not null default '[]'::jsonb,
  social_links jsonb not null default '{"instagram":{"url":"","public":false},"youtube":{"url":"","public":false},"website":{"url":"","public":false}}'::jsonb,
  xp integer not null default 0 check (xp >= 0),
  best_wpm integer not null default 0 check (best_wpm >= 0 and best_wpm <= 350),
  avg_wpm integer not null default 0 check (avg_wpm >= 0 and avg_wpm <= 350),
  best_accuracy numeric(5,2) not null default 0 check (best_accuracy >= 0 and best_accuracy <= 100),
  avg_accuracy numeric(5,2) not null default 0 check (avg_accuracy >= 0 and avg_accuracy <= 100),
  total_races integer not null default 0 check (total_races >= 0),
  wins integer not null default 0 check (wins >= 0),
  total_words integer not null default 0 check (total_words >= 0),
  total_time_sec integer not null default 0 check (total_time_sec >= 0),
  streak integer not null default 0 check (streak >= 0),
  last_active_date text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint username_format check (char_length(username) between 3 and 20 and username ~ '^[a-zA-Z0-9_]+$')
);

-- Upgrade existing v2 installations safely
alter table public.profiles add column if not exists font_prefs jsonb not null default '{}'::jsonb;
alter table public.profiles add column if not exists avg_wpm integer not null default 0;
alter table public.profiles add column if not exists wins integer not null default 0;
alter table public.profiles alter column selected_vehicle set default 'mahindra-thar';
alter table public.profiles alter column unlocked_vehicles set default '["mahindra-thar","maruti-swift","apex-hatch","kuro-s14"]'::jsonb;
alter table public.profiles alter column theme set default 'prince-editorial';

create unique index if not exists idx_profiles_username_lower on public.profiles (lower(username));

-- 2. RACES TABLE (every real completed typing race)
create table if not exists public.races (
  id uuid primary key default gen_random_uuid(),
  client_race_id uuid,
  room_id uuid,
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
  vehicle_id text not null default 'mahindra-thar',
  punct boolean not null default false,
  nums boolean not null default false,
  exam_passed boolean,
  is_daily boolean not null default false,
  created_at timestamptz not null default now()
);

alter table public.races add column if not exists client_race_id uuid;
alter table public.races add column if not exists room_id uuid;

create unique index if not exists idx_races_client_race_id on public.races (client_race_id) where client_race_id is not null;
create index if not exists idx_races_user_created on public.races (user_id, created_at desc);
create index if not exists idx_races_created_wpm on public.races (created_at desc, net_wpm desc);

-- 3. MULTIPLAYER TABLES (Private Racing Rooms, Participants, Invitations)
create table if not exists public.rooms (
  id uuid primary key default gen_random_uuid(),
  code text not null unique check (char_length(code) = 6 and code ~ '^[A-Z0-9]{6}$'),
  host_id uuid not null references public.profiles(id) on delete cascade,
  status text not null default 'lobby' check (status in ('lobby', 'countdown', 'racing', 'finished', 'cancelled')),
  passage_text text not null,
  duration_sec integer not null default 45 check (duration_sec between 15 and 300),
  difficulty text not null default 'medium',
  max_players integer not null default 6 check (max_players between 2 and 12),
  starts_at timestamptz,
  winner_id uuid references public.profiles(id) on delete set null,
  winner_username text,
  winner_display_name text,
  winner_wpm integer,
  winner_accuracy numeric(5,2),
  winner_vehicle text,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default (now() + interval '2 hours')
);

create index if not exists idx_rooms_host on public.rooms (host_id, created_at desc);
create index if not exists idx_rooms_code on public.rooms (code);

create table if not exists public.room_participants (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references public.rooms(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  username text not null,
  display_name text not null,
  avatar text not null default 'D',
  vehicle_id text not null default 'mahindra-thar',
  vehicle_livery jsonb not null default '{}'::jsonb,
  progress_pct numeric(5,2) not null default 0 check (progress_pct >= 0 and progress_pct <= 100),
  net_wpm integer not null default 0 check (net_wpm >= 0 and net_wpm <= 350),
  raw_wpm integer not null default 0 check (raw_wpm >= 0 and raw_wpm <= 400),
  accuracy numeric(5,2) not null default 100 check (accuracy >= 0 and accuracy <= 100),
  errors integer not null default 0 check (errors >= 0),
  is_ready boolean not null default false,
  finished_at timestamptz,
  finish_time_sec numeric(7,2),
  updated_at timestamptz not null default now(),
  unique(room_id, user_id)
);

create index if not exists idx_rp_room on public.room_participants (room_id);
create index if not exists idx_rp_user on public.room_participants (user_id);

create table if not exists public.room_invitations (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references public.rooms(id) on delete cascade,
  room_code text not null,
  from_user_id uuid not null references public.profiles(id) on delete cascade,
  from_username text not null,
  from_display_name text not null,
  to_user_id uuid not null references public.profiles(id) on delete cascade,
  status text not null default 'pending' check (status in ('pending', 'accepted', 'declined', 'expired')),
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default (now() + interval '15 minutes')
);

create index if not exists idx_inv_to on public.room_invitations (to_user_id, created_at desc);
create index if not exists idx_inv_from on public.room_invitations (from_user_id, created_at desc);

-- 4. AUTO-UPDATE updated_at & PROTECT SERVER-OWNED PROFILE STATS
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

drop trigger if exists trg_rp_updated_at on public.room_participants;
create trigger trg_rp_updated_at
  before update on public.room_participants
  for each row execute function public.set_updated_at();

-- Prevents clients from forging wins/best_wpm/xp via direct PATCH to profiles
create or replace function public.protect_profile_server_stats()
returns trigger
language plpgsql
as $$
begin
  if current_setting('keydrift.allow_stats_update', true) is distinct from 'on' then
    new.best_wpm := old.best_wpm;
    new.avg_wpm := old.avg_wpm;
    new.best_accuracy := old.best_accuracy;
    new.avg_accuracy := old.avg_accuracy;
    new.total_races := old.total_races;
    new.total_words := old.total_words;
    new.total_time_sec := old.total_time_sec;
    new.xp := old.xp;
    new.wins := old.wins;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_protect_profile_stats on public.profiles;
create trigger trg_protect_profile_stats
  before update on public.profiles
  for each row execute function public.protect_profile_server_stats();

-- 5. AUTO-CREATE PROFILE ON SIGNUP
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

-- 6. AUTO-RECOMPUTE PROFILE AGGREGATE STATS AFTER RACE INSERT
create or replace function public.sync_profile_after_race()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  new_best_wpm integer;
  new_avg_wpm integer;
  new_best_acc numeric(5,2);
  new_avg_acc numeric(5,2);
  new_total integer;
  new_time integer;
  new_words integer;
  earned_xp integer;
begin
  select
    coalesce(max(net_wpm) filter (where accuracy >= 80), 0),
    coalesce(round(avg(net_wpm))::integer, 0),
    coalesce(max(accuracy), 0),
    coalesce(round(avg(accuracy)::numeric, 2), 0),
    count(*)::integer,
    coalesce(sum(duration_sec), 0)::integer,
    coalesce(round(sum(correct_chars) / 5.0), 0)::integer
  into new_best_wpm, new_avg_wpm, new_best_acc, new_avg_acc, new_total, new_time, new_words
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

  perform set_config('keydrift.allow_stats_update', 'on', true);

  update public.profiles
  set
    best_wpm = greatest(best_wpm, new_best_wpm),
    avg_wpm = new_avg_wpm,
    best_accuracy = greatest(best_accuracy, new_best_acc),
    avg_accuracy = new_avg_acc,
    total_races = new_total,
    total_time_sec = new_time,
    total_words = new_words,
    xp = xp + earned_xp
  where id = new.user_id;

  perform set_config('keydrift.allow_stats_update', 'off', true);
  return new;
end;
$$;

drop trigger if exists trg_sync_profile_after_race on public.races;
create trigger trg_sync_profile_after_race
  after insert on public.races
  for each row execute function public.sync_profile_after_race();

-- 7. HELPER: MEMBERSHIP CHECK (avoids recursive RLS lookups)
create or replace function public.is_room_member(p_room_id uuid)
returns boolean
language sql
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.room_participants
    where room_id = p_room_id and user_id = auth.uid()
  );
$$;

grant execute on function public.is_room_member(uuid) to authenticated;

-- 8. ROW LEVEL SECURITY (RLS) ON EVERY TABLE
alter table public.profiles enable row level security;
alter table public.races enable row level security;
alter table public.rooms enable row level security;
alter table public.room_participants enable row level security;
alter table public.room_invitations enable row level security;

-- Profiles: own private row only
drop policy if exists "profiles_select_own" on public.profiles;
create policy "profiles_select_own" on public.profiles
  for select using (auth.uid() = id);
drop policy if exists "profiles_insert_own" on public.profiles;
create policy "profiles_insert_own" on public.profiles
  for insert with check (auth.uid() = id);
drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own" on public.profiles
  for update using (auth.uid() = id) with check (auth.uid() = id);

-- Races: own races only
drop policy if exists "races_select_own" on public.races;
create policy "races_select_own" on public.races
  for select using (auth.uid() = user_id);
drop policy if exists "races_insert_own" on public.races;
create policy "races_insert_own" on public.races
  for insert with check (auth.uid() = user_id);

-- Rooms: visible only to host or room participants
drop policy if exists "rooms_select_member" on public.rooms;
create policy "rooms_select_member" on public.rooms
  for select using (auth.uid() = host_id or public.is_room_member(id));
drop policy if exists "rooms_update_host" on public.rooms;
create policy "rooms_update_host" on public.rooms
  for update using (auth.uid() = host_id) with check (auth.uid() = host_id);

-- Room participants: visible to members of same room; update ONLY own row
drop policy if exists "rp_select_member" on public.room_participants;
create policy "rp_select_member" on public.room_participants
  for select using (public.is_room_member(room_id));
drop policy if exists "rp_update_own" on public.room_participants;
create policy "rp_update_own" on public.room_participants
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists "rp_delete_own" on public.room_participants;
create policy "rp_delete_own" on public.room_participants
  for delete using (auth.uid() = user_id);

-- Invitations: visible ONLY to sender or recipient
drop policy if exists "inv_select_parties" on public.room_invitations;
create policy "inv_select_parties" on public.room_invitations
  for select using (auth.uid() = from_user_id or auth.uid() = to_user_id);
drop policy if exists "inv_insert_sender" on public.room_invitations;
create policy "inv_insert_sender" on public.room_invitations
  for insert with check (auth.uid() = from_user_id and from_user_id <> to_user_id);
drop policy if exists "inv_update_parties" on public.room_invitations;
create policy "inv_update_parties" on public.room_invitations
  for update using (auth.uid() = to_user_id or auth.uid() = from_user_id);

-- 9. SERVER-VALIDATED, DEDUPLICATED RACE SUBMISSION RPC
create or replace function public.submit_race_result(
  p_client_race_id uuid,
  p_mode text,
  p_label text,
  p_difficulty text,
  p_category text,
  p_lang text,
  p_duration_sec integer,
  p_net_wpm integer,
  p_raw_wpm integer,
  p_accuracy numeric,
  p_consistency integer,
  p_errors integer,
  p_correct_chars integer,
  p_total_chars integer,
  p_vehicle_id text,
  p_punct boolean,
  p_nums boolean,
  p_exam_passed boolean default null,
  p_is_daily boolean default false,
  p_room_id uuid default null
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_existing uuid;
  v_race_id uuid;
  v_calc_net integer;
  v_calc_raw integer;
begin
  if v_uid is null then
    raise exception 'Authentication required to submit race results.';
  end if;

  if p_client_race_id is not null then
    select id into v_existing from public.races where client_race_id = p_client_race_id;
    if v_existing is not null then
      return jsonb_build_object('ok', true, 'id', v_existing, 'duplicate', true);
    end if;
  end if;

  if p_duration_sec < 1 or p_duration_sec > 3600 then
    raise exception 'Invalid race duration.';
  end if;
  if p_correct_chars < 0 or p_total_chars < 0 or p_correct_chars > p_total_chars then
    raise exception 'Invalid character counts.';
  end if;
  if p_accuracy < 0 or p_accuracy > 100 then
    raise exception 'Invalid accuracy percentage.';
  end if;

  -- Server-side WPM cross-check (allows small rounding tolerance vs client)
  v_calc_net := round((p_correct_chars / 5.0) / greatest(p_duration_sec / 60.0, 0.02))::integer;
  v_calc_raw := round((p_total_chars / 5.0) / greatest(p_duration_sec / 60.0, 0.02))::integer;

  if p_net_wpm > 350 or p_raw_wpm > 400 or p_net_wpm > (v_calc_net + 18) or p_raw_wpm > (v_calc_raw + 22) then
    raise exception 'Submitted WPM failed server-side consistency validation.';
  end if;

  insert into public.races (
    client_race_id, room_id, user_id, mode, label, difficulty, category, lang,
    duration_sec, net_wpm, raw_wpm, accuracy, consistency, errors,
    correct_chars, total_chars, vehicle_id, punct, nums, exam_passed, is_daily
  ) values (
    p_client_race_id, p_room_id, v_uid,
    coalesce(nullif(trim(p_mode), ''), 'time'),
    substr(coalesce(p_label, ''), 1, 64),
    coalesce(nullif(trim(p_difficulty), ''), 'medium'),
    coalesce(nullif(trim(p_category), ''), 'common'),
    coalesce(nullif(trim(p_lang), ''), 'en200'),
    p_duration_sec,
    least(350, greatest(0, p_net_wpm)),
    least(400, greatest(0, p_raw_wpm)),
    round(p_accuracy, 2),
    least(100, greatest(0, coalesce(p_consistency, 0))),
    greatest(0, coalesce(p_errors, 0)),
    p_correct_chars,
    p_total_chars,
    coalesce(nullif(trim(p_vehicle_id), ''), 'mahindra-thar'),
    coalesce(p_punct, false),
    coalesce(p_nums, false),
    p_exam_passed,
    coalesce(p_is_daily, false)
  )
  returning id into v_race_id;

  return jsonb_build_object('ok', true, 'id', v_race_id, 'duplicate', false);
end;
$$;

grant execute on function public.submit_race_result to authenticated;

-- 10. MULTIPLAYER RPCS (Rate-limited Create, Join, Countdown, Atomic Winner!)
create or replace function public.create_private_room(
  p_duration_sec integer,
  p_difficulty text,
  p_passage_text text,
  p_vehicle_id text,
  p_vehicle_livery jsonb default '{}'::jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_prof public.profiles;
  v_recent_cnt integer;
  v_code text;
  v_room public.rooms;
  v_alphabet text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  i integer;
  attempts integer := 0;
begin
  if v_uid is null then
    raise exception 'Sign in to create a private racing room.';
  end if;

  -- Simple abuse protection: max 6 rooms created per 10 minutes
  select count(*) into v_recent_cnt
  from public.rooms
  where host_id = v_uid and created_at > now() - interval '10 minutes';

  if v_recent_cnt >= 6 then
    raise exception 'Too many rooms created recently. Please wait a few minutes.';
  end if;

  select * into v_prof from public.profiles where id = v_uid;
  if v_prof.id is null then
    raise exception 'Player profile not found.';
  end if;

  if char_length(trim(coalesce(p_passage_text, ''))) < 15 then
    raise exception 'Room passage text is too short.';
  end if;

  loop
    attempts := attempts + 1;
    v_code := '';
    for i in 1..6 loop
      v_code := v_code || substr(v_alphabet, 1 + floor(random() * length(v_alphabet))::integer, 1);
    end loop;
    exit when not exists (select 1 from public.rooms where code = v_code) or attempts > 20;
  end loop;

  insert into public.rooms (code, host_id, status, passage_text, duration_sec, difficulty)
  values (
    v_code, v_uid, 'lobby',
    substr(trim(p_passage_text), 1, 2000),
    least(300, greatest(15, coalesce(p_duration_sec, 45))),
    coalesce(nullif(trim(p_difficulty), ''), 'medium')
  )
  returning * into v_room;

  insert into public.room_participants (
    room_id, user_id, username, display_name, avatar, vehicle_id, vehicle_livery, is_ready
  ) values (
    v_room.id, v_uid, v_prof.username, v_prof.display_name, v_prof.avatar,
    coalesce(nullif(trim(p_vehicle_id), ''), v_prof.selected_vehicle),
    coalesce(p_vehicle_livery, '{}'::jsonb),
    true
  );

  return to_jsonb(v_room);
end;
$$;

grant execute on function public.create_private_room to authenticated;

create or replace function public.join_room_by_code(
  p_code text,
  p_vehicle_id text,
  p_vehicle_livery jsonb default '{}'::jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_code text := upper(regexp_replace(coalesce(p_code, ''), '[^A-Za-z0-9]', '', 'g'));
  v_room public.rooms;
  v_prof public.profiles;
  v_count integer;
begin
  if v_uid is null then
    raise exception 'Sign in to join a private racing room.';
  end if;
  if char_length(v_code) <> 6 then
    raise exception 'Enter a valid 6-character room code.';
  end if;

  select * into v_room from public.rooms where code = v_code for update;
  if v_room.id is null then
    raise exception 'Room code not found. Double-check the code with your friend.';
  end if;
  if v_room.expires_at < now() then
    raise exception 'This racing room has expired.';
  end if;
  if v_room.status = 'cancelled' then
    raise exception 'This racing room was cancelled by the host.';
  end if;

  select * into v_prof from public.profiles where id = v_uid;

  -- Reconnection allowed for existing participants at any active status
  if exists (select 1 from public.room_participants where room_id = v_room.id and user_id = v_uid) then
    update public.room_participants
    set vehicle_id = coalesce(nullif(trim(p_vehicle_id), ''), v_prof.selected_vehicle),
        vehicle_livery = coalesce(p_vehicle_livery, '{}'::jsonb)
    where room_id = v_room.id and user_id = v_uid;
    return to_jsonb(v_room);
  end if;

  if v_room.status <> 'lobby' then
    raise exception 'This race has already started or finished.';
  end if;

  select count(*) into v_count from public.room_participants where room_id = v_room.id;
  if v_count >= v_room.max_players then
    raise exception 'This room is full.';
  end if;

  insert into public.room_participants (
    room_id, user_id, username, display_name, avatar, vehicle_id, vehicle_livery, is_ready
  ) values (
    v_room.id, v_uid, v_prof.username, v_prof.display_name, v_prof.avatar,
    coalesce(nullif(trim(p_vehicle_id), ''), v_prof.selected_vehicle),
    coalesce(p_vehicle_livery, '{}'::jsonb),
    false
  );

  return to_jsonb(v_room);
end;
$$;

grant execute on function public.join_room_by_code to authenticated;

create or replace function public.start_room_countdown(p_room_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_room public.rooms;
begin
  select * into v_room from public.rooms where id = p_room_id for update;
  if v_room.id is null then raise exception 'Room not found.'; end if;
  if v_room.host_id <> v_uid then raise exception 'Only the room host can start the race.'; end if;
  if v_room.status <> 'lobby' then raise exception 'Race countdown has already started.'; end if;

  update public.rooms
  set status = 'countdown',
      starts_at = now() + interval '4 seconds'
  where id = p_room_id
  returning * into v_room;

  return to_jsonb(v_room);
end;
$$;

grant execute on function public.start_room_countdown(uuid) to authenticated;

-- Atomic & deterministic winner selection — every device sees the exact same winner!
create or replace function public.finish_multiplayer_race(p_room_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_room public.rooms;
  v_winner public.room_participants;
begin
  if not public.is_room_member(p_room_id) then
    raise exception 'Not a participant of this room.';
  end if;

  select * into v_room from public.rooms where id = p_room_id for update;
  if v_room.id is null then raise exception 'Room not found.'; end if;

  -- Idempotent: if winner already decided atomically, return existing winner
  if v_room.status = 'finished' and v_room.winner_id is not null then
    return to_jsonb(v_room);
  end if;

  select * into v_winner
  from public.room_participants
  where room_id = p_room_id
  order by finished_at asc nulls last, net_wpm desc, accuracy desc, updated_at asc
  limit 1;

  if v_winner.user_id is null then
    return to_jsonb(v_room);
  end if;

  update public.rooms
  set status = 'finished',
      winner_id = v_winner.user_id,
      winner_username = v_winner.username,
      winner_display_name = v_winner.display_name,
      winner_wpm = v_winner.net_wpm,
      winner_accuracy = v_winner.accuracy,
      winner_vehicle = v_winner.vehicle_id
  where id = p_room_id
  returning * into v_room;

  perform set_config('keydrift.allow_stats_update', 'on', true);
  update public.profiles
  set wins = wins + 1
  where id = v_winner.user_id;
  perform set_config('keydrift.allow_stats_update', 'off', true);

  return to_jsonb(v_room);
end;
$$;

grant execute on function public.finish_multiplayer_race(uuid) to authenticated;

-- 11. PUBLIC PLAYER LOOKUP (For inviting friends by username — NO emails exposed!)
create or replace function public.find_public_player_by_username(p_username text)
returns table (
  id uuid,
  username text,
  display_name text,
  avatar text,
  selected_vehicle text
)
language sql
security definer
set search_path = public
as $$
  select id, username, display_name, avatar, selected_vehicle
  from public.profiles
  where lower(username) = lower(trim(p_username))
  limit 1;
$$;

grant execute on function public.find_public_player_by_username(text) to authenticated;

-- 12. ACCOUNT DELETION RPC (User-initiated GDPR/privacy deletion)
create or replace function public.delete_own_account()
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then
    raise exception 'Must be signed in to delete your account.';
  end if;
  delete from auth.users where id = v_uid;
  return true;
end;
$$;

grant execute on function public.delete_own_account() to authenticated;

-- 13. PUBLIC GLOBAL LEADERBOARD VIEW & PERIOD RPC (Strictly NO private data!)
drop view if exists public.leaderboard_public;
create view public.leaderboard_public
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
  p.avg_wpm,
  p.best_accuracy,
  p.avg_accuracy,
  p.total_races,
  p.wins,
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
order by p.best_wpm desc, p.best_accuracy desc, p.wins desc, p.total_races desc;

grant select on public.leaderboard_public to anon, authenticated;
drop function if exists public.get_leaderboard(text, integer);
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
  avg_wpm integer,
  accuracy numeric,
  total_races bigint,
  wins integer,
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
      round(avg(net_wpm))::integer as mean_wpm,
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
    a.mean_wpm as avg_wpm,
    a.avg_acc as accuracy,
    a.race_cnt as total_races,
    p.wins,
    p.xp,
    p.achievements,
    jsonb_build_object(
      'instagram', case when coalesce((p.social_links->'instagram'->>'public')::boolean, false) then coalesce(p.social_links->'instagram'->>'url', '') else '' end,
      'youtube',   case when coalesce((p.social_links->'youtube'->>'public')::boolean, false)   then coalesce(p.social_links->'youtube'->>'url', '')   else '' end,
      'website',   case when coalesce((p.social_links->'website'->>'public')::boolean, false)   then coalesce(p.social_links->'website'->>'url', '')   else '' end
    ) as public_socials
  from agg a
  join public.profiles p on p.id = a.user_id
  order by a.top_wpm desc, a.avg_acc desc, p.wins desc, a.race_cnt desc
  limit greatest(1, least(100, max_rows));
$$;

grant execute on function public.get_leaderboard(text, integer) to anon, authenticated;

-- 14. CHECK USERNAME AVAILABILITY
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

-- 15. ENABLE SUPABASE REALTIME PUBLICATION (idempotent)
do $$
begin
  alter publication supabase_realtime add table public.rooms;
exception when duplicate_object then null; when undefined_object then null;
end $$;
do $$
begin
  alter publication supabase_realtime add table public.room_participants;
exception when duplicate_object then null; when undefined_object then null;
end $$;
do $$
begin
  alter publication supabase_realtime add table public.room_invitations;
exception when duplicate_object then null; when undefined_object then null;
end $$;
do $$
begin
  alter publication supabase_realtime add table public.profiles;
exception when duplicate_object then null; when undefined_object then null;
end $$;
