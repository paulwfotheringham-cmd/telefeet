-- Position the Body Parts / Organs multiplayer room state.
-- Writes are made through Games311 server routes using the service role.

create table if not exists public.position_body_parts_rooms (
  code text primary key check (char_length(code) = 6),
  state jsonb not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  expires_at timestamptz not null
);

create index if not exists position_body_parts_rooms_expires_at_idx
  on public.position_body_parts_rooms (expires_at);

alter table public.position_body_parts_rooms enable row level security;
revoke all on public.position_body_parts_rooms from anon, authenticated;
grant all on public.position_body_parts_rooms to service_role;

comment on table public.position_body_parts_rooms is
  'Ephemeral Position the Body Parts multiplayer room state; server API only.';
