-- Castaway Builder (Shelter + Raft) multiplayer room state.
-- Writes are made through Games311 server routes using the service role.

create table if not exists public.build_a_shelter_rooms (
  code text primary key check (char_length(code) = 6),
  state jsonb not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  expires_at timestamptz not null
);

create index if not exists build_a_shelter_rooms_expires_at_idx
  on public.build_a_shelter_rooms (expires_at);

alter table public.build_a_shelter_rooms enable row level security;
revoke all on public.build_a_shelter_rooms from anon, authenticated;
grant all on public.build_a_shelter_rooms to service_role;

comment on table public.build_a_shelter_rooms is
  'Ephemeral Castaway Builder room state for Shelter and Raft modes; server API only.';
