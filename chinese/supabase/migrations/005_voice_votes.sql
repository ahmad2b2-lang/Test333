-- Listen test for Hawwii's Afaan Oromoo voice: listeners score each voice (names hidden, voices are v1, v2, v3).
-- The page can only add rows; nobody can read them through the public key.
create table if not exists public.om_voice_votes (
  id bigint generated always as identity primary key,
  listener text not null check (char_length(listener) between 1 and 60),
  native boolean not null default false,
  voice text not null check (voice in ('v1', 'v2', 'v3')),
  clarity smallint check (clarity between 1 and 5),
  naturalness smallint check (naturalness between 1 and 5),
  favourite boolean not null default false,
  comment text check (char_length(comment) <= 600),
  created_at timestamptz not null default now()
);
alter table public.om_voice_votes enable row level security;
drop policy if exists om_voice_votes_insert on public.om_voice_votes;
create policy om_voice_votes_insert on public.om_voice_votes for insert to anon, authenticated with check (true);
grant insert on public.om_voice_votes to anon, authenticated;
