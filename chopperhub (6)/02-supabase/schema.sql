-- ChopperHub Supabase schema
create extension if not exists pgcrypto;

create table if not exists public.users (
  id uuid primary key default gen_random_uuid(),
  discord_id text not null unique,
  username text not null,
  avatar text,
  hit_count bigint not null default 0 check (hit_count >= 0),
  webhook_token text not null unique default encode(gen_random_bytes(32), 'hex'),
  discord_channel_id text unique,
  discord_webhook_id text unique,
  provisioned_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists users_hit_count_idx on public.users (hit_count desc, username asc);
create index if not exists users_provisioning_idx on public.users (discord_channel_id) where discord_channel_id is null;

create or replace function public.increment_hit(p_token text)
returns bigint
language plpgsql
security definer
set search_path = public
as $$
declare new_count bigint;
begin
  update public.users set hit_count = hit_count + 1, updated_at = now()
  where webhook_token = p_token
  returning hit_count into new_count;
  return coalesce(new_count, 0);
end;
$$;

create or replace function public.claim_unprovisioned_users(p_limit integer default 25)
returns setof public.users
language sql
security definer
set search_path = public
as $$
  select * from public.users where discord_channel_id is null order by created_at asc limit greatest(1, least(p_limit, 100));
$$;

alter table public.users enable row level security;
revoke all on public.users from anon, authenticated;
revoke all on function public.increment_hit(text) from public;
revoke all on function public.claim_unprovisioned_users(integer) from public;

-- The Vercel service role and bot use the service-role key server-side.
-- Never place the service-role key in browser code or a public repository.
