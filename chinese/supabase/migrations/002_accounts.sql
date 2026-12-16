-- Chinese Companion: from one learner to accounts (username + PIN, same as the Quran app).
-- The old single-learner tables are kept, renamed zh_legacy_*, and are no longer used.
-- Every new table is reached only through the zh-tutor / zh-signup functions (service role):
-- RLS is on with no policies, so the browser's keys can read or write nothing directly.

-- 1) keep the old data out of the way
alter table public.zh_auth       rename to zh_legacy_auth;
alter table public.zh_sessions   rename to zh_legacy_sessions;
alter table public.zh_settings   rename to zh_legacy_settings;
alter table public.zh_profile    rename to zh_legacy_profile;
alter table public.zh_messages   rename to zh_legacy_messages;
alter table public.zh_words      rename to zh_legacy_words;
alter table public.zh_checkins   rename to zh_legacy_checkins;
alter table public.zh_sent       rename to zh_legacy_sent;
alter table public.zh_push_subs  rename to zh_legacy_push_subs;
alter table public.zh_usage      rename to zh_legacy_usage;
alter table public.zh_days       rename to zh_legacy_days;
alter sequence if exists public.zh_messages_id_seq rename to zh_legacy_messages_id_seq;
alter sequence if exists public.zh_checkins_id_seq rename to zh_legacy_checkins_id_seq;
alter index if exists public.zh_words_hanzi_key rename to zh_legacy_words_hanzi_key;
alter index if exists public.zh_words_due rename to zh_legacy_words_due;
alter index if exists public.zh_messages_mode_id rename to zh_legacy_messages_mode_id;
alter index if exists public.zh_checkins_day rename to zh_legacy_checkins_day;
drop function if exists public.zh_ai_bump(date, integer);
drop function if exists public.zh_usage_add(date, integer, integer, integer);
drop function if exists public.zh_day_add(date, integer, integer, integer);

-- 2) accounts
create table public.zh_learners (
  user_id uuid primary key references auth.users(id) on delete cascade,
  username text not null unique,
  created_at timestamptz not null default now()
);

create table public.zh_settings (
  user_id uuid primary key references public.zh_learners(user_id) on delete cascade,
  tz text not null default 'Europe/London',
  tutor_name text not null default '小月',
  show_pinyin text not null default 'auto',
  show_english text not null default 'auto',
  checkins_per_day int not null default 3,
  active_start text not null default '09:00',
  active_end text not null default '21:00',
  paused_until timestamptz,
  streak_reminder boolean not null default true,
  streak_time text not null default '19:30',
  natural_voice boolean not null default false,
  ai_daily_limit int not null default 150,          -- set by the owner in the table, not by the learner
  updated_at timestamptz not null default now()
);

create table public.zh_profile (
  user_id uuid primary key references public.zh_learners(user_id) on delete cascade,
  level int not null default 1,
  placement_done boolean not null default false,
  memory text not null default '',
  msgs_since_summary int not null default 0,
  ignored int not null default 0,
  last_ping timestamptz,
  level_up_at timestamptz,
  weekly_text text,
  weekly_at timestamptz
);

create table public.zh_messages (
  id bigint generated always as identity primary key,
  user_id uuid not null references public.zh_learners(user_id) on delete cascade,
  role text not null check (role in ('user', 'assistant')),
  content text not null default '',
  data jsonb,
  mode text not null default 'chat',
  scene text,
  created_at timestamptz not null default now()
);
create index zh_messages_user_id on public.zh_messages (user_id, id desc);
create index zh_messages_user_mode on public.zh_messages (user_id, mode, id desc);

create table public.zh_words (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.zh_learners(user_id) on delete cascade,
  hanzi text not null,
  pinyin text not null default '',
  english text not null default '',
  example text not null default '',
  example_en text not null default '',
  source text not null default 'chat',
  created_at timestamptz not null default now(),
  due_at timestamptz not null default now(),
  interval_days real not null default 0,
  ease real not null default 2.5,
  reps int not null default 0,
  lapses int not null default 0,
  last_review timestamptz,
  unique (user_id, hanzi)
);
create index zh_words_user_due on public.zh_words (user_id, due_at);

create table public.zh_checkins (
  id bigint generated always as identity primary key,
  user_id uuid not null references public.zh_learners(user_id) on delete cascade,
  day date not null,
  scheduled_at timestamptz not null,
  sent_at timestamptz,
  status text not null default 'planned',
  message_id bigint
);
create index zh_checkins_user_day on public.zh_checkins (user_id, day);
create index zh_checkins_due on public.zh_checkins (status, scheduled_at);

create table public.zh_sent (
  user_id uuid not null references public.zh_learners(user_id) on delete cascade,
  day date not null,
  slot text not null,
  primary key (user_id, day, slot)
);

create table public.zh_push_subs (
  endpoint text primary key,
  user_id uuid not null references public.zh_learners(user_id) on delete cascade,
  p256dh text not null,
  auth text not null,
  created_at timestamptz not null default now()
);
create index zh_push_subs_user on public.zh_push_subs (user_id);

create table public.zh_days (
  user_id uuid not null references public.zh_learners(user_id) on delete cascade,
  day date not null,
  msgs int not null default 0,
  reviews int not null default 0,
  active_sec int not null default 0,
  primary key (user_id, day)
);

create table public.zh_usage (
  user_id uuid not null references public.zh_learners(user_id) on delete cascade,
  day date not null,
  calls int not null default 0,
  tok_in bigint not null default 0,
  tok_out bigint not null default 0,
  tts_chars int not null default 0,
  primary key (user_id, day)
);
create index zh_usage_day on public.zh_usage (day);

alter table public.zh_learners  enable row level security;
alter table public.zh_settings  enable row level security;
alter table public.zh_profile   enable row level security;
alter table public.zh_messages  enable row level security;
alter table public.zh_words     enable row level security;
alter table public.zh_checkins  enable row level security;
alter table public.zh_sent      enable row level security;
alter table public.zh_push_subs enable row level security;
alter table public.zh_days      enable row level security;
alter table public.zh_usage     enable row level security;

-- 3) counters
-- One AI call for one learner, if both their own limit and the whole site's daily limit allow it.
create or replace function public.zh_ai_bump(p_user uuid, p_day date, p_max int, p_global int)
returns boolean language plpgsql security definer set search_path = '' as $$
declare n int; total int;
begin
  perform pg_advisory_xact_lock(hashtext('zh_ai_bump'), (p_day - date '2000-01-01'));
  select coalesce(sum(calls), 0) into total from public.zh_usage where day = p_day;
  if total >= p_global then return false; end if;
  insert into public.zh_usage (user_id, day, calls) values (p_user, p_day, 1)
  on conflict (user_id, day) do update set calls = public.zh_usage.calls + 1
  where public.zh_usage.calls < p_max
  returning calls into n;
  return n is not null;
end $$;

create or replace function public.zh_usage_add(p_user uuid, p_day date, p_in int, p_out int, p_tts int)
returns void language sql security definer set search_path = '' as $$
  insert into public.zh_usage (user_id, day, tok_in, tok_out, tts_chars) values (p_user, p_day, p_in, p_out, p_tts)
  on conflict (user_id, day) do update set tok_in = public.zh_usage.tok_in + p_in,
    tok_out = public.zh_usage.tok_out + p_out, tts_chars = public.zh_usage.tts_chars + p_tts;
$$;

create or replace function public.zh_day_add(p_user uuid, p_day date, p_msgs int, p_reviews int, p_sec int)
returns void language sql security definer set search_path = '' as $$
  insert into public.zh_days (user_id, day, msgs, reviews, active_sec) values (p_user, p_day, p_msgs, p_reviews, p_sec)
  on conflict (user_id, day) do update set msgs = public.zh_days.msgs + p_msgs,
    reviews = public.zh_days.reviews + p_reviews, active_sec = public.zh_days.active_sec + p_sec;
$$;

revoke all on function public.zh_ai_bump(uuid, date, int, int) from public, anon, authenticated;
revoke all on function public.zh_usage_add(uuid, date, int, int, int) from public, anon, authenticated;
revoke all on function public.zh_day_add(uuid, date, int, int, int) from public, anon, authenticated;
grant execute on function public.zh_ai_bump(uuid, date, int, int) to service_role;
grant execute on function public.zh_usage_add(uuid, date, int, int, int) to service_role;
grant execute on function public.zh_day_add(uuid, date, int, int, int) to service_role;
