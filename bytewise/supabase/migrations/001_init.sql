create table public.bw_categories(
  id text primary key check (id ~ '^[a-z0-9-]{2,40}$'),
  name text not null check (length(name) between 1 and 60),
  blurb text not null default '' check (length(blurb)<=200),
  color text not null default 'custom',
  icon text not null default 'book',
  sort int not null default 99
);
comment on table public.bw_categories is 'Bytewise webapp (Test333 repo, /bytewise): topic categories. Public read; written only by Claude/admin.';

create table public.bw_topics(
  id text primary key check (id ~ '^[a-z0-9-]{2,60}$'),
  category_id text not null references public.bw_categories(id),
  title text not null check (length(title) between 1 and 80),
  hook text not null check (length(hook) between 1 and 160),
  motif text not null default 'book',
  cards jsonb not null check (jsonb_typeof(cards)='array' and jsonb_array_length(cards) between 3 and 10),
  try_it text not null check (length(try_it) between 1 and 400),
  source text not null default '',
  photo jsonb,
  live boolean not null default true,
  batch int not null default 1,
  sort int not null default 0,
  created_at timestamptz not null default now()
);
create index bw_topics_cat on public.bw_topics(category_id);
comment on table public.bw_topics is 'Bytewise: ready topics. cards=[{h,t}] (6 short cards), try_it=one action for today, photo={url,by,by_url,page} from Unsplash. Public read of live rows; topped up weekly by a Claude scheduled task to keep 5 unread per category.';

create table public.bw_profiles(
  id uuid primary key default gen_random_uuid(),
  key_hash text not null unique,
  state jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  last_seen timestamptz not null default now()
);
comment on table public.bw_profiles is 'Bytewise: one row per reader. The secret key lives on their devices, only its hash is here. state={done:{topicId:time},votes:{topicId:1|-1},saved:[],customTopics:[],customCats:[]}. No policies: access only through bw_* functions.';

create table public.bw_push_subs(
  endpoint text primary key check (endpoint ~ '^https://([a-z0-9-]+\.)*(fcm\.googleapis\.com|push\.services\.mozilla\.com|push\.apple\.com|notify\.windows\.com)/' and length(endpoint)<1000),
  profile_id uuid not null references public.bw_profiles(id) on delete cascade,
  p256dh text not null check (length(p256dh)<200),
  auth text not null check (length(auth)<100),
  tz text not null default 'Asia/Riyadh',
  remind_min int not null default 420 check (remind_min between 0 and 1439),
  last_notified_on date,
  last_topic text,
  created_at timestamptz not null default now()
);
create index bw_push_subs_profile on public.bw_push_subs(profile_id);
comment on table public.bw_push_subs is 'Bytewise: phones that get the daily 7:00 am (local time) topic notification. No policies.';

alter table public.bw_categories enable row level security;
alter table public.bw_topics enable row level security;
alter table public.bw_profiles enable row level security;
alter table public.bw_push_subs enable row level security;
revoke all on public.bw_categories, public.bw_topics, public.bw_profiles, public.bw_push_subs from anon, authenticated;
grant select on public.bw_categories, public.bw_topics to anon, authenticated;
create policy "anyone can read categories" on public.bw_categories for select to anon, authenticated using (true);
create policy "anyone can read live topics" on public.bw_topics for select to anon, authenticated using (live);

-- find (or create) the reader for a device key
create function public.bw_profile(p_key text, p_create boolean) returns uuid
language plpgsql security definer set search_path = '' as $$
declare v uuid; h text;
begin
  if p_key is null or p_key !~ '^bw_[0-9a-f]{48}$' then raise exception 'bad key'; end if;
  h := encode(sha256(convert_to(p_key,'UTF8')),'hex');
  update public.bw_profiles set last_seen=now() where key_hash=h returning id into v;
  if v is null and p_create then
    if (select count(*) from public.bw_profiles) >= 500 then raise exception 'full'; end if;
    insert into public.bw_profiles(key_hash) values(h) returning id into v;
  end if;
  return v;
end $$;

create function public.bw_load(p_key text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v uuid;
begin
  v := public.bw_profile(p_key,false);
  return (select state from public.bw_profiles where id=v);
end $$;

create function public.bw_save(p_key text, p_state jsonb) returns boolean
language plpgsql security definer set search_path = '' as $$
declare v uuid;
begin
  if jsonb_typeof(p_state) is distinct from 'object' or length(p_state::text) > 3000000 then raise exception 'bad state'; end if;
  v := public.bw_profile(p_key,true);
  update public.bw_profiles set state=p_state where id=v;
  return true;
end $$;

create function public.bw_push_on(p_key text, p_endpoint text, p_p256dh text, p_auth text, p_tz text) returns boolean
language plpgsql security definer set search_path = '' as $$
declare v uuid; z text;
begin
  v := public.bw_profile(p_key,true);
  z := case when exists(select 1 from pg_catalog.pg_timezone_names where name=p_tz) then p_tz else 'Asia/Riyadh' end;
  if (select count(*) from public.bw_push_subs where profile_id=v) >= 10 then
    delete from public.bw_push_subs where endpoint=(select endpoint from public.bw_push_subs where profile_id=v order by created_at limit 1);
  end if;
  insert into public.bw_push_subs(endpoint,profile_id,p256dh,auth,tz) values(p_endpoint,v,p_p256dh,p_auth,z)
  on conflict(endpoint) do update set profile_id=excluded.profile_id,p256dh=excluded.p256dh,auth=excluded.auth,tz=excluded.tz;
  return true;
end $$;

create function public.bw_push_off(p_key text, p_endpoint text) returns boolean
language plpgsql security definer set search_path = '' as $$
declare v uuid;
begin
  v := public.bw_profile(p_key,false);
  delete from public.bw_push_subs where endpoint=p_endpoint and profile_id=v;
  return found;
end $$;

-- is any phone due right now? (07:00 local, retry until 10:00)
create function public.bw_any_due() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists(select 1 from public.bw_push_subs s
    where extract(hour from now() at time zone s.tz)*60+extract(minute from now() at time zone s.tz) between s.remind_min and s.remind_min+180
      and s.last_notified_on is distinct from (now() at time zone s.tz)::date);
$$;

-- pick an unread topic for a reader: not the one sent last, from the category read least
create function public.bw_pick(p_profile uuid, p_not text) returns text
language sql volatile security definer set search_path = '' as $$
  with st as (select coalesce(state->'done','{}'::jsonb) d from public.bw_profiles where id=p_profile),
  t as (select tp.id, tp.category_id, (st.d ? tp.id) as done from public.bw_topics tp, st where tp.live),
  c as (select category_id, count(*) filter (where done) n from t group by 1)
  select t.id from t join c using(category_id) where not t.done
  order by (t.id is not distinct from p_not), c.n, random() limit 1;
$$;

-- mark due phones as sent and return what to send (only the server calls this)
create function public.bw_claim_due() returns table(endpoint text,p256dh text,auth text,topic_id text,title text,hook text,category text,photo text)
language plpgsql security definer set search_path = '' as $$
#variable_conflict use_column
begin
  return query
  with due as (
    select s.endpoint ep, public.bw_pick(s.profile_id,s.last_topic) tid
    from public.bw_push_subs s
    where extract(hour from now() at time zone s.tz)*60+extract(minute from now() at time zone s.tz) between s.remind_min and s.remind_min+180
      and s.last_notified_on is distinct from (now() at time zone s.tz)::date
    for update of s skip locked),
  upd as (
    update public.bw_push_subs s set last_notified_on=(now() at time zone s.tz)::date, last_topic=coalesce(due.tid,s.last_topic)
    from due where s.endpoint=due.ep returning s.endpoint,s.p256dh,s.auth,due.tid)
  select u.endpoint,u.p256dh,u.auth,u.tid,t.title,t.hook,c.name,t.photo->>'url'
  from upd u left join public.bw_topics t on t.id=u.tid left join public.bw_categories c on c.id=t.category_id;
end $$;

-- keys for sending notifications live in the vault
create function public.bw_push_config() returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_object_agg(name,decrypted_secret),'{}'::jsonb) from vault.decrypted_secrets
  where name in ('bw_vapid_public','bw_vapid_private','bw_cron_secret');
$$;
create function public.bw_push_config_init(p_public text, p_private text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if exists(select 1 from vault.secrets where name='bw_vapid_private') then return; end if;
  perform vault.create_secret(p_public,'bw_vapid_public','Bytewise push public key');
  perform vault.create_secret(p_private,'bw_vapid_private','Bytewise push private key');
end $$;
select vault.create_secret(encode(extensions.gen_random_bytes(32),'hex'),'bw_cron_secret','Bytewise daily notification scheduler');

-- for the weekly refill task: how many unread topics each category still has
create function public.bw_refill_needs() returns table(category text,total bigint,unread bigint,to_add bigint)
language sql stable security definer set search_path = '' as $$
  with me as (select coalesce(state->'done','{}'::jsonb) d from public.bw_profiles order by (state->'done' is not null and state->'done'<>'{}'::jsonb) desc, last_seen desc limit 1)
  select c.id, count(t.id), count(t.id) filter (where not coalesce((select d from me),'{}'::jsonb) ? t.id),
    greatest(0,5-count(t.id) filter (where not coalesce((select d from me),'{}'::jsonb) ? t.id))
  from public.bw_categories c left join public.bw_topics t on t.category_id=c.id and t.live group by c.id,c.sort order by c.sort;
$$;

revoke all on function public.bw_profile(text,boolean), public.bw_any_due(), public.bw_pick(uuid,text), public.bw_claim_due(), public.bw_push_config(), public.bw_push_config_init(text,text), public.bw_refill_needs() from public, anon, authenticated;
grant execute on function public.bw_claim_due(), public.bw_push_config(), public.bw_push_config_init(text,text) to service_role;
revoke all on function public.bw_load(text), public.bw_save(text,jsonb), public.bw_push_on(text,text,text,text,text), public.bw_push_off(text,text) from public;
grant execute on function public.bw_load(text), public.bw_save(text,jsonb), public.bw_push_on(text,text,text,text,text), public.bw_push_off(text,text) to anon, authenticated;

-- Scheduler: every 15 minutes, but it only calls the function when a phone is due.
-- select cron.schedule('bytewise-daily-topic','*/15 * * * *', $$ select net.http_post(... '/functions/v1/bytewise-push' ...) where public.bw_any_due() $$);
