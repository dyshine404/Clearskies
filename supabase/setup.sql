-- Roots Rising: family accounts
-- Paste this whole file into Supabase → SQL Editor → New query, then click Run.
-- It is safe to run more than once.
--
-- How accounts work
--   * A parent or teacher signs up with an email address and password (Supabase Auth).
--   * The parent creates each learner's account: a username and password. Learners never give an email address.
--   * Learners sign in with username + password through the functions below, which hand back a session token.
--   * Learners' progress is stored here so the parent can see it from any device.
--   * Passwords are stored only as bcrypt hashes. Session tokens are stored only as SHA-256 hashes.

create extension if not exists pgcrypto with schema extensions;

-- ------------------------------------------------------------------
-- Tables
-- ------------------------------------------------------------------
create table if not exists public.learners (
  id uuid primary key default gen_random_uuid(),
  parent_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  username text not null,
  display_name text not null,
  avatar text not null default '🦁',
  age int not null,
  level text not null,
  password_hash text not null,
  progress jsonb not null default '{}'::jsonb,
  progress_updated_at timestamptz,
  failed_logins int not null default 0,
  locked_until timestamptz,
  created_at timestamptz not null default now(),
  constraint learners_username_format check (username ~ '^[a-z0-9_]{3,20}$'),
  constraint learners_display_name_len check (char_length(display_name) between 1 and 20),
  constraint learners_avatar_len check (char_length(avatar) between 1 and 8),
  constraint learners_age_range check (age between 5 and 19),
  constraint learners_level_valid check (level in ('explorer', 'trailblazer', 'scholar', 'historian')),
  constraint learners_progress_size check (pg_column_size(progress) < 400000)
);
create unique index if not exists learners_username_key on public.learners (username);
create index if not exists learners_parent_idx on public.learners (parent_id);

create table if not exists public.learner_sessions (
  token_hash text primary key,
  learner_id uuid not null references public.learners (id) on delete cascade,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null
);
create index if not exists learner_sessions_learner_idx on public.learner_sessions (learner_id);

-- ------------------------------------------------------------------
-- Access rules
--   Parents can read, update and delete only their own learners, and never see password hashes.
--   Nobody reaches learner_sessions directly; only the functions below do.
-- ------------------------------------------------------------------
alter table public.learners enable row level security;
alter table public.learner_sessions enable row level security;

revoke all on public.learners from anon, authenticated;
revoke all on public.learner_sessions from anon, authenticated;
grant select (id, parent_id, username, display_name, avatar, age, level, progress, progress_updated_at, created_at)
  on public.learners to authenticated;
grant update (display_name, avatar, age, level) on public.learners to authenticated;
grant delete on public.learners to authenticated;

drop policy if exists "parents read own learners" on public.learners;
create policy "parents read own learners" on public.learners
  for select to authenticated using (parent_id = (select auth.uid()));
drop policy if exists "parents update own learners" on public.learners;
create policy "parents update own learners" on public.learners
  for update to authenticated using (parent_id = (select auth.uid())) with check (parent_id = (select auth.uid()));
drop policy if exists "parents delete own learners" on public.learners;
create policy "parents delete own learners" on public.learners
  for delete to authenticated using (parent_id = (select auth.uid()));

-- ------------------------------------------------------------------
-- Helpers
-- ------------------------------------------------------------------
create or replace function public._rr_hash_token(p_token text) returns text
language sql immutable set search_path = '' as $$
  select encode(extensions.digest(p_token, 'sha256'), 'hex');
$$;
revoke all on function public._rr_hash_token(text) from public, anon, authenticated;

create or replace function public._rr_learner_json(l public.learners) returns jsonb
language sql stable set search_path = '' as $$
  select jsonb_build_object(
    'id', l.id, 'username', l.username, 'display_name', l.display_name, 'avatar', l.avatar,
    'age', l.age, 'level', l.level, 'progress', l.progress, 'progress_updated_at', l.progress_updated_at);
$$;
revoke all on function public._rr_learner_json(public.learners) from public, anon, authenticated;

-- The learner for a valid, unexpired session token (or null).
create or replace function public._rr_session_learner(p_token text) returns public.learners
language sql stable security definer set search_path = '' as $$
  select l.* from public.learner_sessions s
  join public.learners l on l.id = s.learner_id
  where s.token_hash = public._rr_hash_token(p_token) and s.expires_at > now();
$$;
revoke all on function public._rr_session_learner(text) from public, anon, authenticated;

-- ------------------------------------------------------------------
-- Parent functions (must be signed in as the parent)
-- ------------------------------------------------------------------
create or replace function public.create_learner(
  p_username text, p_password text, p_display_name text, p_avatar text, p_age int, p_level text
) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_parent uuid := auth.uid();
  v_id uuid;
begin
  if v_parent is null then raise exception 'not_signed_in'; end if;
  if char_length(coalesce(p_password, '')) < 6 then raise exception 'password_too_short'; end if;
  if (select count(*) from public.learners where parent_id = v_parent) >= 12 then raise exception 'too_many_learners'; end if;
  if exists (select 1 from public.learners where username = lower(trim(p_username))) then raise exception 'username_taken'; end if;
  insert into public.learners (parent_id, username, display_name, avatar, age, level, password_hash)
  values (v_parent, lower(trim(p_username)), trim(p_display_name), p_avatar, p_age, p_level,
          extensions.crypt(p_password, extensions.gen_salt('bf', 10)))
  returning id into v_id;
  return v_id;
end;
$$;

create or replace function public.set_learner_password(p_learner_id uuid, p_password text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'not_signed_in'; end if;
  if char_length(coalesce(p_password, '')) < 6 then raise exception 'password_too_short'; end if;
  update public.learners
     set password_hash = extensions.crypt(p_password, extensions.gen_salt('bf', 10)), failed_logins = 0, locked_until = null
   where id = p_learner_id and parent_id = auth.uid();
  if not found then raise exception 'not_found'; end if;
  -- Sign the learner out everywhere after a password change.
  delete from public.learner_sessions where learner_id = p_learner_id;
end;
$$;

create or replace function public.username_available(p_username text) returns boolean
language sql stable security definer set search_path = '' as $$
  select auth.uid() is not null and not exists (select 1 from public.learners where username = lower(trim(p_username)));
$$;

-- ------------------------------------------------------------------
-- Learner functions (username + password, then a session token)
-- ------------------------------------------------------------------
create or replace function public.learner_sign_in(p_username text, p_password text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  l public.learners;
  v_token text;
begin
  select * into l from public.learners where username = lower(trim(p_username));
  if not found then
    perform extensions.crypt('timing', extensions.gen_salt('bf', 10)); -- similar timing for unknown usernames
    return jsonb_build_object('error', 'invalid_login');
  end if;
  if l.locked_until is not null and l.locked_until > now() then return jsonb_build_object('error', 'locked'); end if;
  if l.password_hash <> extensions.crypt(p_password, l.password_hash) then
    -- 5 wrong passwords in a row lock the account for 10 minutes.
    -- (Errors are returned rather than raised so that this update is kept.)
    update public.learners
       set failed_logins = case when failed_logins + 1 >= 5 then 0 else failed_logins + 1 end,
           locked_until = case when failed_logins + 1 >= 5 then now() + interval '10 minutes' else locked_until end
     where id = l.id;
    return jsonb_build_object('error', 'invalid_login');
  end if;
  update public.learners set failed_logins = 0, locked_until = null where id = l.id;
  delete from public.learner_sessions where learner_id = l.id and expires_at < now();
  v_token := encode(extensions.gen_random_bytes(32), 'hex');
  insert into public.learner_sessions (token_hash, learner_id, expires_at)
  values (public._rr_hash_token(v_token), l.id, now() + interval '60 days');
  return jsonb_build_object('token', v_token, 'learner', public._rr_learner_json(l));
end;
$$;

create or replace function public.learner_session(p_token text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare l public.learners;
begin
  l := public._rr_session_learner(p_token);
  if l.id is null then return null; end if;
  return public._rr_learner_json(l);
end;
$$;

create or replace function public.learner_save_progress(p_token text, p_progress jsonb) returns timestamptz
language plpgsql security definer set search_path = '' as $$
declare
  l public.learners;
  v_now timestamptz := now();
begin
  l := public._rr_session_learner(p_token);
  if l.id is null then raise exception 'invalid_session'; end if;
  if jsonb_typeof(p_progress) <> 'object' then raise exception 'bad_progress'; end if;
  update public.learners set progress = p_progress, progress_updated_at = v_now where id = l.id;
  return v_now;
end;
$$;

create or replace function public.learner_sign_out(p_token text) returns void
language sql security definer set search_path = '' as $$
  delete from public.learner_sessions where token_hash = public._rr_hash_token(p_token);
$$;

-- Who may call what
revoke all on function public.create_learner(text, text, text, text, int, text) from public, anon;
revoke all on function public.set_learner_password(uuid, text) from public, anon;
revoke all on function public.username_available(text) from public, anon;
grant execute on function public.create_learner(text, text, text, text, int, text) to authenticated;
grant execute on function public.set_learner_password(uuid, text) to authenticated;
grant execute on function public.username_available(text) to authenticated;

revoke all on function public.learner_sign_in(text, text) from public;
revoke all on function public.learner_session(text) from public;
revoke all on function public.learner_save_progress(text, jsonb) from public;
revoke all on function public.learner_sign_out(text) from public;
grant execute on function public.learner_sign_in(text, text) to anon, authenticated;
grant execute on function public.learner_session(text) to anon, authenticated;
grant execute on function public.learner_save_progress(text, jsonb) to anon, authenticated;
grant execute on function public.learner_sign_out(text) to anon, authenticated;
