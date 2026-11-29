-- FitCo gym registration submissions.
-- Apply once to the new Supabase project using the SQL Editor, or migrate this
-- file into supabase/migrations if adopting the Supabase CLI workflow.
create table if not exists public.gym_registrations (
  id uuid primary key default gen_random_uuid(),
  gym_name text not null check (char_length(btrim(gym_name)) between 1 and 120),
  owner_name text not null check (char_length(btrim(owner_name)) between 1 and 120),
  address text not null check (char_length(btrim(address)) between 1 and 500),
  phone text not null check (char_length(btrim(phone)) between 1 and 30),
  email text not null check (char_length(btrim(email)) between 1 and 254),
  created_at timestamptz not null default now()
);

alter table public.gym_registrations enable row level security;

-- No anon/authenticated policies are intentionally defined. The Express API
-- writes with the Supabase secret key, which must remain server-side.
