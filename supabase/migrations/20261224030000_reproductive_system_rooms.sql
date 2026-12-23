-- Reproductive Systems multiplayer room state.
-- Writes are made through Games311 server routes using the service role.

create table if not exists public.reproductive_system_rooms (
  code text primary key check (char_length(code) = 6),
  state jsonb not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  expires_at timestamptz not null
);

create index if not exists reproductive_system_rooms_expires_at_idx
  on public.reproductive_system_rooms (expires_at);

alter table public.reproductive_system_rooms enable row level security;
revoke all on public.reproductive_system_rooms from anon, authenticated;
grant all on public.reproductive_system_rooms to service_role;

comment on table public.reproductive_system_rooms is
  'Ephemeral Reproductive Systems multiplayer room state; server API only.';
