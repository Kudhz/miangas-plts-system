-- Miangas PLTS System — Supabase PostgreSQL Schema
-- Jalankan di Supabase SQL Editor (atau via `supabase db push`)

create table if not exists public.plts_users (
  id uuid primary key default gen_random_uuid(),
  username text unique not null,
  display_name text not null default 'Operator PLTS',
  role text not null default 'operator' check (role in ('admin', 'operator', 'viewer')),
  email text not null default '',
  phone text not null default '',
  job_title text not null default '',
  department text not null default '',
  bio text not null default '',
  avatar_url text not null default '',
  is_active boolean not null default true,
  password_hash text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.plts_tickets (
  id text primary key,
  title text not null,
  category text not null default 'Preventive',
  priority text not null default 'Medium',
  status text not null default 'Open',
  assignee text not null default 'Tim Teknisi PLTS',
  notes text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.plts_contacts (
  id text primary key,
  name text not null,
  role text not null default 'Teknisi',
  phone text not null default '-',
  email text not null default '-',
  organization text not null default 'Miangas PLTS System',
  created_at timestamptz not null default now()
);

create table if not exists public.plts_audit_logs (
  id text primary key,
  timestamp timestamptz not null default now(),
  device_sn text not null,
  action text not null,
  endpoint text not null,
  payload jsonb not null default '{}'::jsonb,
  operator text not null default 'admin',
  success boolean not null default false,
  response_code text,
  response_message text
);

create table if not exists public.plts_grid_maps (
  id text primary key,
  name text not null,
  subtitle text not null default '',
  category text not null default 'Electrical',
  is_default boolean not null default false,
  data jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Aktifkan RLS (akses dilakukan lewat Backend menggunakan Service Role Key)
alter table public.plts_users enable row level security;
alter table public.plts_tickets enable row level security;
alter table public.plts_contacts enable row level security;
alter table public.plts_audit_logs enable row level security;
alter table public.plts_grid_maps enable row level security;

grant usage on schema public to service_role;
grant all privileges on table public.plts_users, public.plts_tickets, public.plts_contacts, public.plts_audit_logs, public.plts_grid_maps to service_role;

