-- Supabase Postgres Schema for Receipt Verification API Portal
create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key default gen_random_uuid(),
  email text unique not null,
  full_name text not null default '',
  phone text not null default '',
  password_hash text not null,
  is_verified boolean not null default false,
  verification_note text not null default 'Pending email/phone or admin verification',
  monthly_quota integer not null default 250,
  used_this_month integer not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.api_keys (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  label text not null default 'Default Key',
  key_prefix text not null,
  key_hash text unique not null,
  status text not null default 'active' check (status in ('active', 'revoked')),
  last_used_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.verification_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  api_key_id uuid references public.api_keys(id) on delete set null,
  provider text not null,
  reference text not null,
  receipt_url text,
  account_or_phone text,
  status text not null,
  payload jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_api_keys_user_id on public.api_keys(user_id);
create index if not exists idx_verification_logs_user_id on public.verification_logs(user_id);
