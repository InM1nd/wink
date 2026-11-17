-- Wink: short invite links (wink.app/i/K7QX9PZM) + replies.
-- Run once in Supabase → SQL Editor (the project from VITE_SUPABASE_URL). Safe to re-run.
-- Expected result: "Success. No rows returned".
--
-- Security model:
--   * The table has RLS enabled and NO policies, and anon/authenticated have no
--     table privileges → nobody can list or read rows via the REST API.
--   * Access only through three SECURITY DEFINER functions that work on one
--     code at a time. Codes are 8 chars from a 32-letter alphabet (~40 bits).
--   * Anyone holding a code can read that invite and set/overwrite its reply
--     (same trust as a link in a chat). No rate limit on create_invite.

create table if not exists public.invites (
  code       text primary key check (code ~ '^[A-HJ-NP-Z2-9]{8}$'),
  payload    jsonb not null check (jsonb_typeof(payload) = 'object' and octet_length(payload::text) <= 4096),
  reply      jsonb check (reply is null or (jsonb_typeof(reply) = 'object' and octet_length(reply::text) <= 2048)),
  created_at timestamptz not null default now(),
  replied_at timestamptz
);

alter table public.invites enable row level security;
revoke all on table public.invites from anon, authenticated;

-- create_invite(payload) → new code
create or replace function public.create_invite(payload jsonb)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  alphabet constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  -- fully random bytes of a v4 UUID (bytes 6 and 8 carry version/variant bits, so skip them)
  pick constant int[] := array[0, 1, 2, 3, 4, 5, 10, 11];
  new_code text;
  bytes bytea;
  attempt int;
  i int;
begin
  if payload is null or jsonb_typeof(payload) <> 'object' or octet_length(payload::text) > 4096 then
    raise exception 'invalid payload';
  end if;
  for attempt in 1..5 loop
    bytes := pg_catalog.uuid_send(pg_catalog.gen_random_uuid());
    new_code := '';
    for i in 1..8 loop
      new_code := new_code || substr(alphabet, (get_byte(bytes, pick[i]) % 32) + 1, 1);
    end loop;
    begin
      insert into public.invites (code, payload) values (new_code, payload);
      return new_code;
    exception when unique_violation then
      null; -- extremely unlikely; try another code
    end;
  end loop;
  raise exception 'could not allocate code';
end;
$$;

-- get_invite(code) → { payload, reply } or null
create or replace function public.get_invite(code text)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object('payload', i.payload, 'reply', i.reply)
  from public.invites i
  where i.code = upper(get_invite.code)
$$;

-- reply_invite(code, reply) → true if the invite exists. Overwriting is allowed
-- on purpose: the invitee can change their mind ("yes" → "another day").
create or replace function public.reply_invite(code text, reply jsonb)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
begin
  if reply is null or jsonb_typeof(reply) <> 'object' or octet_length(reply::text) > 2048 then
    raise exception 'invalid reply';
  end if;
  update public.invites i
     set reply = reply_invite.reply, replied_at = now()
   where i.code = upper(reply_invite.code);
  return found;
end;
$$;

revoke execute on function public.create_invite(jsonb) from public;
revoke execute on function public.get_invite(text) from public;
revoke execute on function public.reply_invite(text, jsonb) from public;
grant execute on function public.create_invite(jsonb) to anon, authenticated;
grant execute on function public.get_invite(text) to anon, authenticated;
grant execute on function public.reply_invite(text, jsonb) to anon, authenticated;

-- Make the API see the new table/functions right away.
notify pgrst, 'reload schema';
