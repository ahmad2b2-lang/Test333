-- Bytewise admin: sign-in, private review notes, star ratings, archive and delete.
-- Nothing here is readable by the public. Every action goes through bw_admin_* functions,
-- which check the admin's session first.

create table public.bw_admin(
  id int primary key default 1 check (id=1),
  pass_hash text,
  setup_hash text,
  setup_expires timestamptz,
  fails int not null default 0,
  locked_until timestamptz
);
comment on table public.bw_admin is 'Bytewise: the one admin account (user name "admin"). Only hashes are stored. No policies.';
insert into public.bw_admin(id) values(1);

create table public.bw_admin_sessions(
  token_hash text primary key,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null
);
comment on table public.bw_admin_sessions is 'Bytewise: devices signed in as admin (hash only). No policies.';

-- No foreign key on purpose: the row stays after an article is deleted, so the idea is not written again.
create table public.bw_reviews(
  topic_id text primary key,
  title text not null,
  category_id text not null,
  reviewed_at timestamptz,
  stars smallint check (stars between 1 and 5),
  reason text check (reason in ('great-idea','not-useful','badly-written')),
  archived_at timestamptz,
  deleted_at timestamptz,
  updated_at timestamptz not null default now()
);
comment on table public.bw_reviews is 'Bytewise: private admin notes per article. reviewed_at null = not reviewed. deleted_at set = article deleted, title kept so it is not written again. No policies.';

alter table public.bw_admin enable row level security;
alter table public.bw_admin_sessions enable row level security;
alter table public.bw_reviews enable row level security;
revoke all on public.bw_admin, public.bw_admin_sessions, public.bw_reviews from public, anon, authenticated;

create function public.bw_admin_hash(p text) returns text
language sql immutable set search_path = '' as $$ select encode(sha256(convert_to(p,'UTF8')),'hex') $$;

create function public.bw_admin_session() returns text
language plpgsql security definer set search_path = '' as $$
declare t text := encode(extensions.gen_random_bytes(32),'hex');
begin
  delete from public.bw_admin_sessions where expires_at < now();
  insert into public.bw_admin_sessions values(public.bw_admin_hash(t), now(), now()+interval '60 days');
  return t;
end $$;

create function public.bw_admin_ok(p_token text) returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  if p_token is null or p_token !~ '^[0-9a-f]{64}$' then return false; end if;
  -- each use keeps the session alive for another 60 days
  update public.bw_admin_sessions set expires_at=now()+interval '60 days'
    where token_hash=public.bw_admin_hash(p_token) and expires_at>now();
  return found;
end $$;

-- One-time code for choosing (or resetting) the password. Run only from the Supabase side.
create function public.bw_admin_new_code() returns text
language plpgsql security definer set search_path = '' as $$
declare a text := 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; b bytea := extensions.gen_random_bytes(12); c text := '';
begin
  for i in 0..11 loop c := c || substr(a, 1 + get_byte(b,i) % length(a), 1); end loop;
  update public.bw_admin set setup_hash=public.bw_admin_hash(c), setup_expires=now()+interval '7 days', fails=0, locked_until=null where id=1;
  return substr(c,1,4)||'-'||substr(c,5,4)||'-'||substr(c,9,4);
end $$;

-- Wrong tries are counted here and never raised as errors, because an error would undo the count.
create function public.bw_admin_fail() returns void
language sql security definer set search_path = '' as $$
  update public.bw_admin set
    locked_until = case when fails+1>=5 then now()+interval '15 minutes' else locked_until end,
    fails = case when fails+1>=5 then 0 else fails+1 end
  where id=1;
$$;

create function public.bw_admin_setup(p_code text, p_pass text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare r public.bw_admin; c text := upper(regexp_replace(coalesce(p_code,''),'[^A-Za-z0-9]','','g'));
begin
  if length(coalesce(p_pass,'')) not between 12 and 200 then return '{"ok":false,"error":"short"}'; end if;
  select * into r from public.bw_admin where id=1 for update;
  if r.locked_until > now() then return '{"ok":false,"error":"locked"}'; end if;
  if r.setup_hash is null or r.setup_expires < now() or r.setup_hash <> public.bw_admin_hash(c) then
    perform public.bw_admin_fail();
    return '{"ok":false,"error":"code"}';
  end if;
  update public.bw_admin set pass_hash=extensions.crypt(public.bw_admin_hash(p_pass),extensions.gen_salt('bf',10)),
    setup_hash=null, setup_expires=null, fails=0, locked_until=null where id=1;
  delete from public.bw_admin_sessions where true;
  return jsonb_build_object('ok',true,'token',public.bw_admin_session());
end $$;

create function public.bw_admin_login(p_user text, p_pass text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare r public.bw_admin;
begin
  select * into r from public.bw_admin where id=1 for update;
  if r.locked_until > now() then return '{"ok":false,"error":"locked"}'; end if;
  if r.pass_hash is null then return '{"ok":false,"error":"nopass"}'; end if;
  if lower(trim(coalesce(p_user,''))) <> 'admin' or length(coalesce(p_pass,'')) > 200
     or extensions.crypt(public.bw_admin_hash(coalesce(p_pass,'')),r.pass_hash) <> r.pass_hash then
    perform public.bw_admin_fail();
    return '{"ok":false,"error":"wrong"}';
  end if;
  update public.bw_admin set fails=0, locked_until=null where id=1;
  return jsonb_build_object('ok',true,'token',public.bw_admin_session());
end $$;

create function public.bw_admin_logout(p_token text) returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  delete from public.bw_admin_sessions where token_hash=public.bw_admin_hash(coalesce(p_token,''));
  return true;
end $$;

-- the private notes, plus the archived articles that the public list leaves out
create function public.bw_admin_data(p_token text) returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  if not public.bw_admin_ok(p_token) then return '{"ok":false,"error":"session"}'; end if;
  return jsonb_build_object('ok',true,
    'reviews',(select coalesce(jsonb_object_agg(topic_id,jsonb_build_object('reviewed',reviewed_at is not null,'stars',stars,'reason',reason)),'{}') from public.bw_reviews where deleted_at is null),
    'archived',(select coalesce(jsonb_agg(jsonb_build_object('id',t.id,'category_id',t.category_id,'title',t.title,'hook',t.hook,'motif',t.motif,'cards',t.cards,'try_it',t.try_it,'source',t.source,'photo',t.photo) order by r.archived_at desc nulls last, t.title),'[]')
      from public.bw_topics t left join public.bw_reviews r on r.topic_id=t.id where not t.live));
end $$;

create function public.bw_admin_act(p_token text, p_topic text, p_action text, p_value jsonb default '{}') returns jsonb
language plpgsql security definer set search_path = '' as $$
declare t public.bw_topics; s smallint; why text;
begin
  if not public.bw_admin_ok(p_token) then return '{"ok":false,"error":"session"}'; end if;
  select * into t from public.bw_topics where id=p_topic for update;
  if not found then return '{"ok":false,"error":"gone"}'; end if;
  insert into public.bw_reviews(topic_id,title,category_id) values(t.id,t.title,t.category_id)
    on conflict(topic_id) do update set title=excluded.title, category_id=excluded.category_id, deleted_at=null, updated_at=now();
  if p_action='rate' then
    s := (p_value->>'stars')::smallint; why := p_value->>'reason';
    -- giving stars also counts as reviewing it
    update public.bw_reviews set stars=s, reason=why, reviewed_at=case when s is null then reviewed_at else coalesce(reviewed_at,now()) end where topic_id=t.id;
  elsif p_action='reviewed' then
    update public.bw_reviews set reviewed_at=case when (p_value->>'on')::boolean then coalesce(reviewed_at,now()) end where topic_id=t.id;
  elsif p_action='archive' then
    update public.bw_topics set live=false where id=t.id;
    update public.bw_reviews set archived_at=now(), reviewed_at=coalesce(reviewed_at,now()) where topic_id=t.id;
  elsif p_action='restore' then
    update public.bw_topics set live=true where id=t.id;
    update public.bw_reviews set archived_at=null where topic_id=t.id;
  elsif p_action='delete' then
    if t.live then return '{"ok":false,"error":"live"}'; end if;
    delete from public.bw_topics where id=t.id;
    update public.bw_reviews set deleted_at=now() where topic_id=t.id;
  else return '{"ok":false,"error":"action"}';
  end if;
  return '{"ok":true}';
end $$;

-- for the weekly task: what was liked, what was not, and every title already used (deleted ones too)
create function public.bw_feedback() returns table(topic_id text,category text,title text,status text,reviewed boolean,stars smallint,reason text,thumbs_up bigint,thumbs_down bigint)
language sql stable security definer set search_path = '' as $$
  with v as (select e.key k, count(*) filter (where e.value='1'::jsonb) up, count(*) filter (where e.value='-1'::jsonb) down
    from public.bw_profiles p, jsonb_each(case when jsonb_typeof(p.state->'votes')='object' then p.state->'votes' else '{}'::jsonb end) e group by 1)
  select coalesce(t.id,r.topic_id), coalesce(t.category_id,r.category_id), coalesce(t.title,r.title),
    case when t.id is null then 'deleted' when t.live then 'live' else 'archived' end,
    r.reviewed_at is not null, r.stars, r.reason, coalesce(v.up,0), coalesce(v.down,0)
  from public.bw_topics t full join public.bw_reviews r on r.topic_id=t.id left join v on v.k=coalesce(t.id,r.topic_id)
  order by r.stars desc nulls last, coalesce(v.up,0)-coalesce(v.down,0) desc;
$$;

revoke all on function public.bw_admin_hash(text), public.bw_admin_session(), public.bw_admin_ok(text), public.bw_admin_new_code(), public.bw_admin_fail(), public.bw_feedback() from public, anon, authenticated;
revoke all on function public.bw_admin_setup(text,text), public.bw_admin_login(text,text), public.bw_admin_logout(text), public.bw_admin_data(text), public.bw_admin_act(text,text,text,jsonb) from public;
grant execute on function public.bw_admin_setup(text,text), public.bw_admin_login(text,text), public.bw_admin_logout(text), public.bw_admin_data(text), public.bw_admin_act(text,text,text,jsonb) to anon, authenticated;
