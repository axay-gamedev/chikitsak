-- Chikitsak Supabase schema
-- Enable RLS. All application access should use a verified Firebase UID.
create table if not exists public.user_profiles (
  id bigint generated always as identity primary key,
  firebase_uid text not null unique,
  email text,
  display_name text,
  avatar_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.medical_records (
  id uuid primary key default gen_random_uuid(),
  firebase_uid text not null,
  title text not null check (char_length(title) <= 160),
  record_type text not null default 'other' check (record_type in ('lab','prescription','discharge','other')),
  notes text,
  file_url text,
  summary jsonb,
  recorded_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists medical_records_owner_idx on public.medical_records(firebase_uid);

create table if not exists public.reminders (
  id uuid primary key default gen_random_uuid(),
  firebase_uid text not null,
  title text not null check (char_length(title) <= 160),
  kind text not null default 'Other' check (kind in ('Medication','Doctor appointment','Health check','Other')),
  scheduled_at timestamptz not null,
  notified_at timestamptz,
  status text not null default 'scheduled' check (status in ('scheduled','sent','cancelled')),
  created_at timestamptz not null default now()
);
create index if not exists reminders_owner_schedule_idx on public.reminders(firebase_uid, scheduled_at);

alter table public.user_profiles enable row level security;
alter table public.medical_records enable row level security;
alter table public.reminders enable row level security;

-- No anon/authenticated policies are created: the Express server uses the
-- Supabase service-role key only after verifying Firebase ID tokens.

-- Private Supabase Storage bucket for uploaded medical PDFs.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('medical-records', 'medical-records', false, 12582912, array['application/pdf'])
on conflict (id) do update set public = false, file_size_limit = 12582912, allowed_mime_types = array['application/pdf'];
alter table public.medical_records add column if not exists file_size bigint;

alter table public.medical_records add column if not exists summary jsonb;
