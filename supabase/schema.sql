-- Brightside prototype storage. Run once in the Supabase SQL Editor.
-- The app accesses these tables only from its server using the service role key.

create table if not exists public.issuer_accounts (
  id text primary key,
  email text not null unique,
  payload jsonb not null
);

create table if not exists public.issuer_sessions (
  token_hash text primary key,
  user_id text not null references public.issuer_accounts(id) on delete cascade,
  expires_at timestamptz not null,
  payload jsonb not null
);

create table if not exists public.certificates (
  id text primary key,
  issuer_id text,
  status text not null default 'valid',
  created_at timestamptz not null default now(),
  payload jsonb not null
);

create index if not exists issuer_sessions_user_id_idx on public.issuer_sessions(user_id);
create index if not exists issuer_sessions_expires_at_idx on public.issuer_sessions(expires_at);
create index if not exists certificates_issuer_created_idx on public.certificates(issuer_id, created_at desc);
create index if not exists certificates_status_idx on public.certificates(status);

alter table public.issuer_accounts enable row level security;
alter table public.issuer_sessions enable row level security;
alter table public.certificates enable row level security;

revoke all on public.issuer_accounts, public.issuer_sessions, public.certificates from anon, authenticated;
grant all on public.issuer_accounts, public.issuer_sessions, public.certificates to service_role;
