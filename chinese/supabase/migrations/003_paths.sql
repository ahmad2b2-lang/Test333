-- Talk Buddy: two learning paths (zh = Chinese, om = Afaan Oromoo) on the same account.
-- Existing rows are all Chinese, so every new lang column defaults to 'zh' and nothing else changes for them.

-- ---------- tag per-learner data by path ----------
alter table public.zh_settings add column if not exists path text check (path in ('zh', 'om'));

alter table public.zh_profile add column if not exists lang text not null default 'zh' check (lang in ('zh', 'om'));
alter table public.zh_profile add column if not exists tutor_name text;
update public.zh_profile p set tutor_name = s.tutor_name from public.zh_settings s where s.user_id = p.user_id and p.tutor_name is null;
alter table public.zh_profile drop constraint if exists zh_profile_pkey1;
alter table public.zh_profile add primary key (user_id, lang);

alter table public.zh_messages add column if not exists lang text not null default 'zh' check (lang in ('zh', 'om'));
create index if not exists zh_messages_user_lang_id on public.zh_messages (user_id, lang, id desc);

alter table public.zh_words add column if not exists lang text not null default 'zh' check (lang in ('zh', 'om'));
alter table public.zh_words drop constraint if exists zh_words_user_id_hanzi_key;
alter table public.zh_words add constraint zh_words_user_lang_word unique (user_id, lang, hanzi);
create index if not exists zh_words_user_lang_due on public.zh_words (user_id, lang, due_at);

alter table public.zh_days add column if not exists lang text not null default 'zh' check (lang in ('zh', 'om'));
alter table public.zh_days drop constraint if exists zh_days_pkey1;
alter table public.zh_days add primary key (user_id, lang, day);

drop function if exists public.zh_day_add(uuid, date, integer, integer, integer);
create or replace function public.zh_day_add(p_user uuid, p_day date, p_msgs integer, p_reviews integer, p_sec integer, p_lang text default 'zh')
returns void language sql security definer set search_path = public as $$
  insert into zh_days (user_id, lang, day, msgs, reviews, active_sec)
  values (p_user, p_lang, p_day, greatest(p_msgs, 0), greatest(p_reviews, 0), greatest(p_sec, 0))
  on conflict (user_id, lang, day) do update set
    msgs = greatest(zh_days.msgs + p_msgs, 0),
    reviews = greatest(zh_days.reviews + p_reviews, 0),
    active_sec = greatest(zh_days.active_sec + p_sec, 0);
$$;
revoke all on function public.zh_day_add(uuid, date, integer, integer, integer, text) from public, anon, authenticated;
grant execute on function public.zh_day_add(uuid, date, integer, integer, integer, text) to service_role;

-- ---------- "Report a mistake" ----------
create table if not exists public.zh_reports (
  id bigint generated always as identity primary key,
  user_id uuid not null references public.zh_learners (user_id) on delete cascade,
  lang text not null default 'zh',
  message_id bigint,
  content text not null default '',
  data jsonb,
  note text not null default '',
  status text not null default 'new',
  created_at timestamptz not null default now()
);
alter table public.zh_reports enable row level security;

-- ---------- Oromo dictionary (Wiktionary, via kaikki.org) ----------
create table if not exists public.om_dict (
  id bigint generated always as identity primary key,
  word text not null,
  norm text not null,
  stem text not null,
  pos text not null default '',
  glosses text[] not null default '{}',
  ipa text not null default '',
  form_of text not null default '',
  en text not null default '',
  en_tsv tsvector generated always as (to_tsvector('english'::regconfig, en)) stored
);
create index if not exists om_dict_norm on public.om_dict (norm);
create index if not exists om_dict_stem on public.om_dict (stem);
create index if not exists om_dict_en on public.om_dict using gin (en_tsv);
alter table public.om_dict enable row level security;

-- Words outside Wiktionary: Google Translate results (ok = true) and words nobody knows (ok = false), with counts.
create table if not exists public.om_extra (
  norm text primary key,
  english text not null default '',
  ok boolean not null default false,
  source text not null default 'unknown',
  hits integer not null default 1,
  checked_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.om_extra enable row level security;

-- Oromo text -> normalized word (lowercase, curly apostrophes -> ', no punctuation)
create or replace function public.om_norm(t text) returns text language sql immutable as $$
  select regexp_replace(translate(lower(coalesce(t, '')), '’‘`´ʼ', repeat(chr(39), 5)), '[^a-z'']', '', 'g');
$$;
-- Dictionary stem: verbs lose -uu (deemuu -> deem), other words lose their final vowels (mana -> man)
create or replace function public.om_stem(n text) returns text language sql immutable as $$
  select case when n ~ 'uu$' and length(n) > 4 then left(n, -2)
              when n ~ '[aeiou]+$' and length(regexp_replace(n, '[aeiou]+$', '')) >= 3 then regexp_replace(n, '[aeiou]+$', '')
              else n end;
$$;

-- Common Oromo endings (cases, plurals, possessives, verb persons and tenses) for matching inflected forms
create or replace function public.om_endings() returns text language sql immutable as $$
  select '^(a|aa|e|ee|i|ii|o|oo|u|uu|n|ni|an|aan|en|een|in|iin|uun|tu|ti|tii|tti|ttii|itti|tiin|dha|dhaa|dhaan|f|if|iif|uuf|rra|irra|rraa|irraa|wwan|oota|ota|olii|te|tee|ne|nu|na|ta|tan|tani|nne|nna|du|da|di|ama|ame|amu|ate|atte|adhe|atee|achuu|attan|isa|ishee|kee|koo|ke|ko|keenya|keessan|saa|sii|nii|iinii)$';
$$;

-- For each word: is it known, and its best English meaning.
-- 1) exact dictionary word, 2) an inflected form of a dictionary word (prefix down to 5 letters shorter, min 3),
-- 3) a word Google Translate knew.
create or replace function public.om_lookup(p_words text[])
returns table (word text, known boolean, english text, base text, source text)
language sql stable security definer set search_path = public as $$
  with w as (select distinct om_norm(x) n from unnest(p_words) x where om_norm(x) <> ''),
  exact as (
    select distinct on (w.n) w.n, d.word, array_to_string(d.glosses[1:3], '; ') g
    from w join om_dict d on d.norm = w.n
    order by w.n, (d.form_of <> ''), cardinality(d.glosses) desc
  ),
  pre as (
    select distinct on (w.n) w.n, d.word, array_to_string(d.glosses[1:2], '; ') g
    from w
    cross join lateral generate_series(length(w.n) - 1, greatest(3, length(w.n) - 5), -1) k
    join om_dict d on d.stem = left(w.n, k) and length(d.stem) >= 3
    where length(w.n) >= 4 and substr(w.n, k + 1) ~ om_endings()
    order by w.n, k desc, (d.form_of <> ''), cardinality(d.glosses) desc
  )
  select w.n,
         (e.n is not null or p.n is not null or coalesce(x.ok, false)),
         coalesce(e.g, case when x.ok then x.english end, p.g, ''),
         coalesce(e.word, p.word, ''),
         case when e.n is not null then 'dict' when x.ok then x.source when p.n is not null then 'form' else 'none' end
  from w
  left join exact e on e.n = w.n
  left join pre p on p.n = w.n
  left join om_extra x on x.norm = w.n;
$$;

-- English -> Oromo: dictionary entries whose meaning matches English words (for "how do I say ...")
create or replace function public.om_from_english(p_text text, p_limit integer default 12)
returns table (word text, english text)
language sql stable security definer set search_path = public as $$
  select d.word, array_to_string(d.glosses[1:2], '; ')
  from om_dict d
  where d.form_of = '' and numnode(plainto_tsquery('english', p_text)) > 0
    and d.en_tsv @@ replace(plainto_tsquery('english', p_text)::text, '&', '|')::tsquery
  order by ts_rank(d.en_tsv, replace(plainto_tsquery('english', p_text)::text, '&', '|')::tsquery) desc, length(d.word)
  limit p_limit;
$$;

-- Count unknown words
create or replace function public.om_unknown_add(p_words text[])
returns void language sql security definer set search_path = public as $$
  insert into om_extra (norm) select distinct om_norm(x) from unnest(p_words) x where om_norm(x) <> ''
  on conflict (norm) do update set hits = om_extra.hits + 1, updated_at = now();
$$;

revoke all on function public.om_lookup(text[]) from public, anon, authenticated;
revoke all on function public.om_from_english(text, integer) from public, anon, authenticated;
revoke all on function public.om_unknown_add(text[]) from public, anon, authenticated;
grant execute on function public.om_lookup(text[]) to service_role;
grant execute on function public.om_from_english(text, integer) to service_role;
grant execute on function public.om_unknown_add(text[]) to service_role;

-- ---------- Oromo blind test (same chats to each model, scored by a native speaker) ----------
create table if not exists public.om_blind_runs (
  run text primary key,
  token text not null unique,
  created_at timestamptz not null default now()
);
create table if not exists public.om_blind (
  id bigint generated always as identity primary key,
  run text not null references public.om_blind_runs (run) on delete cascade,
  item integer not null,
  model text not null,
  prompt jsonb,
  reply jsonb,
  ord double precision not null default random(),
  correct integer check (correct between 1 and 5),
  fluent integer check (fluent between 1 and 5),
  teaching integer check (teaching between 1 and 5),
  comment text not null default '',
  scored_at timestamptz,
  created_at timestamptz not null default now(),
  unique (run, item, model)
);
alter table public.om_blind_runs enable row level security;
alter table public.om_blind enable row level security;
