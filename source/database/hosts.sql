-- Who may host games. A host is a device: it holds a secret key, and only the key's fingerprint is stored here.
-- Nothing in the keep schema can be read or written over the web except through the functions below.
-- After running this, run owner.sql to make the owner's login, which is the admin.
create schema if not exists keep;
revoke all on schema keep from public, anon, authenticated;

create table keep.admins (user_id uuid primary key references auth.users(id) on delete cascade);
create table keep.settings (one boolean primary key default true check (one), owner text not null default '', wins boolean not null default true);
insert into keep.settings default values;
create table keep.hosts (
  id uuid primary key default gen_random_uuid(),
  key_hash bytea not null unique,
  name text not null check (length(name) between 1 and 30),
  sent_by text not null default '' check (length(sent_by) <= 60),
  device text not null default '' check (length(device) <= 20),
  state text not null default 'waiting' check (state in ('waiting', 'yes', 'no')),
  asked_at timestamptz not null default now(),
  decided_at timestamptz,
  seen_on date not null default current_date
);
create index on keep.hosts (state, asked_at);
create table keep.invites (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  name text not null check (length(name) between 1 and 30),
  made_at timestamptz not null default now(),
  used_by uuid references keep.hosts(id) on delete set null,
  used_at timestamptz
);
create index on keep.invites (used_by);
alter table keep.admins enable row level security;
alter table keep.settings enable row level security;
alter table keep.hosts enable row level security;
alter table keep.invites enable row level security;
revoke all on all tables in schema keep from public, anon, authenticated;

-- ---------- for any device, no sign-in ----------
create function public.keep_check(p_key text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare h keep.hosts; s keep.settings;
begin
  select * into s from keep.settings;
  select * into h from keep.hosts where key_hash = sha256(convert_to(coalesce(p_key, ''), 'UTF8'));
  if h.seen_on < current_date then update keep.hosts set seen_on = current_date where id = h.id; end if;
  return jsonb_build_object('state', coalesce(h.state, 'none'), 'name', h.name, 'owner', s.owner, 'wins', s.wins);
end $$;

create function public.keep_ask(p_key text, p_name text, p_by text default '', p_device text default '') returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_hash bytea := sha256(convert_to(p_key, 'UTF8')); v_name text := left(btrim(regexp_replace(p_name, '\s+', ' ', 'g')), 30);
begin
  if p_key is null or p_key !~ '^[a-z2-9]{32}$' or coalesce(v_name, '') = '' then raise exception 'bad request'; end if;
  perform pg_advisory_xact_lock(7261); -- one at a time, so the limit below holds
  delete from keep.hosts where state = 'waiting' and asked_at < now() - interval '60 days';
  if not exists (select 1 from keep.hosts where key_hash = v_hash) then
    -- a stranger can only ever leave this many requests lying about. Invites still work when it is full
    if (select count(*) from keep.hosts where state = 'waiting') >= 100 then return '{"state":"full"}'; end if;
    insert into keep.hosts (key_hash, name, sent_by, device)
    values (v_hash, v_name, left(btrim(regexp_replace(coalesce(p_by, ''), '\s+', ' ', 'g')), 60), left(coalesce(p_device, ''), 20));
  end if;
  return public.keep_check(p_key);
end $$;

create function public.keep_use_invite(p_key text, p_code text, p_device text default '') returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_hash bytea := sha256(convert_to(p_key, 'UTF8')); v keep.invites; v_id uuid;
begin
  if p_key is null or p_key !~ '^[a-z2-9]{32}$' then raise exception 'bad request'; end if;
  if exists (select 1 from keep.hosts where key_hash = v_hash and state = 'yes') then return public.keep_check(p_key); end if;
  select * into v from keep.invites where code = upper(regexp_replace(p_code, '[^A-Za-z0-9]', '', 'g')) for update;
  if v.id is null or v.made_at < now() - interval '14 days' then return '{"state":"badcode"}'; end if;
  if v.used_at is not null then return '{"state":"usedcode"}'; end if;
  insert into keep.hosts (key_hash, name, device, state, decided_at) values (v_hash, v.name, left(coalesce(p_device, ''), 20), 'yes', now())
  on conflict (key_hash) do update set state = 'yes', name = excluded.name, decided_at = now() returning id into v_id;
  update keep.invites set used_by = v_id, used_at = now() where id = v.id;
  return public.keep_check(p_key);
end $$;

-- ---------- for the admin's login only ----------
create function public.keep_is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from keep.admins where user_id = (select auth.uid()))
$$;

create function public.keep_admin() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.keep_is_admin() then return '{"admin":false}'; end if;
  return jsonb_build_object('admin', true, 'wins', (select wins from keep.settings), 'owner', (select owner from keep.settings),
    'hosts', (select coalesce(jsonb_agg(jsonb_build_object('id', id, 'name', name, 'by', sent_by, 'device', device, 'state', state, 'asked', asked_at, 'seen', seen_on) order by asked_at desc), '[]') from keep.hosts),
    'invites', (select coalesce(jsonb_agg(jsonb_build_object('id', id, 'name', name, 'code', code, 'made', made_at) order by made_at desc), '[]') from keep.invites where used_at is null and made_at > now() - interval '14 days'));
end $$;

create function public.keep_decide(p_ids uuid[], p_yes boolean) returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  if not public.keep_is_admin() then raise insufficient_privilege; end if;
  update keep.hosts set state = case when p_yes then 'yes' else 'no' end, decided_at = now() where id = any (p_ids);
  -- the refused are remembered, but not without end
  delete from keep.hosts where id in (select id from keep.hosts where state = 'no' order by decided_at desc offset 300);
  return public.keep_admin();
end $$;

create function public.keep_invite(p_name text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_code text := ''; v_name text := left(btrim(regexp_replace(p_name, '\s+', ' ', 'g')), 30); b bytea := sha256(uuid_send(gen_random_uuid()) || uuid_send(gen_random_uuid()));
begin
  if not public.keep_is_admin() then raise insufficient_privilege; end if;
  if coalesce(v_name, '') = '' then raise exception 'bad request'; end if;
  -- 32 letters and numbers, without those easily mixed up
  for i in 0..7 loop v_code := v_code || substr('ABCDEFGHJKLMNPQRSTUVWXYZ23456789', 1 + get_byte(b, i) % 32, 1); end loop;
  delete from keep.invites where made_at < now() - interval '60 days';
  insert into keep.invites (code, name) values (v_code, v_name);
  return public.keep_admin() || jsonb_build_object('code', v_code);
end $$;

create function public.keep_uninvite(p_id uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  if not public.keep_is_admin() then raise insufficient_privilege; end if;
  delete from keep.invites where id = p_id and used_at is null;
  return public.keep_admin();
end $$;

create function public.keep_set_wins(p_on boolean) returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  if not public.keep_is_admin() then raise insufficient_privilege; end if;
  update keep.settings set wins = p_on;
  return public.keep_admin();
end $$;

revoke execute on function public.keep_check(text), public.keep_ask(text, text, text, text), public.keep_use_invite(text, text, text),
  public.keep_is_admin(), public.keep_admin(), public.keep_decide(uuid[], boolean), public.keep_invite(text), public.keep_uninvite(uuid), public.keep_set_wins(boolean)
  from public, anon, authenticated;
grant execute on function public.keep_check(text), public.keep_ask(text, text, text, text), public.keep_use_invite(text, text, text) to anon, authenticated;
grant execute on function public.keep_is_admin(), public.keep_admin(), public.keep_decide(uuid[], boolean), public.keep_invite(text), public.keep_uninvite(uuid), public.keep_set_wins(boolean) to authenticated;

-- ---------- the online backup is the admin's alone, so a stranger who signs up can save nothing ----------
alter policy "Read own games" on public.games using ((select auth.uid()) = user_id and (select public.keep_is_admin()));
alter policy "Add own games" on public.games with check ((select auth.uid()) = user_id and (select public.keep_is_admin()));
alter policy "Update own games" on public.games using ((select auth.uid()) = user_id and (select public.keep_is_admin())) with check ((select auth.uid()) = user_id and (select public.keep_is_admin()));

-- nobody can sign up. Only the database's own administrator can add a login
create function keep.no_signups() returns trigger language plpgsql set search_path = '' as $$
begin if current_user <> 'postgres' then raise exception 'Sign-ups are closed'; end if; return new; end $$;
create trigger keep_no_signups before insert on auth.users for each row execute function keep.no_signups();
