-- Applied to First Project as migration "nour_companion".
create table public.nour_lock (id smallint primary key default 1 check (id = 1), salt text not null, hash text not null, fails integer not null default 0, locked_until timestamptz, created_at timestamptz not null default now());
create table public.nour_sessions (token_hash text primary key, expires_at timestamptz not null);
create table public.nour_usage (day date primary key, calls integer not null default 0, chars integer not null default 0);
-- RLS on with no policies: only the "nour" edge function reaches these. See the live database for nour_count() and nour_try().
