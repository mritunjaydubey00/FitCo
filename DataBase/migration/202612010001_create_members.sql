-- FitCo gym members and membership plans.
-- Apply after 202611290001_create_gym_registrations.sql.
create table if not exists public.members (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(btrim(name)) between 1 and 120),
  phone_number text not null check (char_length(btrim(phone_number)) between 7 and 30),
  email text not null check (char_length(btrim(email)) between 3 and 254),
  gym_name text not null check (char_length(btrim(gym_name)) between 1 and 120),
  gym_id uuid not null references public.gym_registrations(id),
  age smallint not null check (age between 1 and 120),
  gender text not null check (gender in ('Female', 'Male', 'Non-binary', 'Other', 'Prefer not to say')),
  plan_amount numeric(10, 2) not null check (plan_amount >= 0),
  plan_duration_months integer not null check (plan_duration_months between 1 and 120),
  plan_start_date date not null,
  plan_end_date date not null,
  notifications_access boolean not null default false,
  notification_type text check (notification_type in ('Phone', 'Email', 'WhatsApp')),
  aadhar_number text check (aadhar_number is null or aadhar_number ~ '^[0-9]{12}$'),
  display_pic text,
  home_address text,
  created_at timestamptz not null default now(),
  check (plan_end_date >= plan_start_date)
);

create index if not exists members_gym_id_idx on public.members (gym_id);

alter table public.members enable row level security;

-- No anon/authenticated policies are defined. The Express API uses the
-- server-only Supabase secret key. Add gym-scoped authorization before launch.
