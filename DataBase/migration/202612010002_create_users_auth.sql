-- FitCo user profiles linked to Supabase Auth.
-- Apply after 202612010001_create_members.sql.
create table if not exists public.users (
  id uuid primary key references auth.users(id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 120),
  phone_number text not null check (char_length(btrim(phone_number)) between 7 and 30),
  email text not null check (char_length(btrim(email)) between 3 and 254),
  role text not null check (role in ('member', 'gym_owner', 'manager', 'staff')),
  gym_name text,
  gym_id uuid references public.gym_registrations(id),
  preferred_gym_id uuid references public.gym_registrations(id),
  member_id uuid unique references public.members(id),
  platform_joining_date timestamptz not null default now(),
  check ((gym_id is null) = (gym_name is null)),
  check (role = 'member' or gym_id is not null)
);

create unique index if not exists members_gym_email_lower_idx on public.members (gym_id, lower(email));
create unique index if not exists users_email_lower_idx on public.users (lower(email));
create index if not exists users_gym_id_idx on public.users (gym_id);
create index if not exists users_preferred_gym_id_idx on public.users (preferred_gym_id);

alter table public.users enable row level security;
grant select on public.users to authenticated;

drop policy if exists users_select_self on public.users;
create policy users_select_self
  on public.users
  for select
  to authenticated
  using (id = (select auth.uid()));

create or replace function public.handle_new_auth_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_name text;
  v_phone text;
  v_role text;
  v_gym_id uuid;
  v_gym_name text;
  v_preferred_gym_id uuid;
  v_member_id uuid;
begin
  v_name := nullif(btrim(coalesce(new.raw_user_meta_data ->> 'full_name', '')), '');
  v_phone := nullif(btrim(coalesce(new.raw_user_meta_data ->> 'phone_number', '')), '');
  v_role := coalesce(new.raw_user_meta_data ->> 'signup_role', 'member');

  if v_name is null or char_length(v_name) > 120 then
    raise exception 'A valid full name is required to create a FitCo profile.';
  end if;

  if v_phone is null or char_length(v_phone) < 7 or char_length(v_phone) > 30 then
    raise exception 'A valid phone number is required to create a FitCo profile.';
  end if;

  if new.email is null or char_length(new.email) > 254 then
    raise exception 'A valid email is required to create a FitCo profile.';
  end if;

  if v_role = 'gym_owner' then
    select registration.id, registration.gym_name
      into v_gym_id, v_gym_name
      from public.gym_registrations as registration
      where lower(registration.email) = lower(new.email)
      order by registration.created_at desc
      limit 1;

    if v_gym_id is null then
      raise exception 'Gym owner sign-up must use the email registered for the gym.';
    end if;
  elsif v_role = 'member' then
    select gym_member.id, gym_member.gym_id, gym_member.gym_name
      into v_member_id, v_gym_id, v_gym_name
      from public.members as gym_member
      where lower(gym_member.email) = lower(new.email)
      order by gym_member.created_at desc
      limit 1;

    if v_member_id is null and nullif(new.raw_user_meta_data ->> 'preferred_gym_id', '') is not null then
      begin
        v_preferred_gym_id := (new.raw_user_meta_data ->> 'preferred_gym_id')::uuid;
      exception when invalid_text_representation then
        raise exception 'Please select a valid preferred gym.';
      end;

      if not exists (
        select 1
          from public.gym_registrations as registration
          where registration.id = v_preferred_gym_id
      ) then
        raise exception 'The selected preferred gym was not found.';
      end if;
    end if;
  else
    raise exception 'Only Member or Gym Owner accounts can self-sign up.';
  end if;

  insert into public.users (
    id,
    name,
    phone_number,
    email,
    role,
    gym_name,
    gym_id,
    preferred_gym_id,
    member_id
  )
  values (
    new.id,
    v_name,
    v_phone,
    lower(new.email),
    v_role,
    v_gym_name,
    v_gym_id,
    v_preferred_gym_id,
    v_member_id
  );

  return new;
end;
$$;

revoke all on function public.handle_new_auth_user() from public, anon, authenticated;

drop trigger if exists on_auth_user_created_fitco_profile on auth.users;
create trigger on_auth_user_created_fitco_profile
  after insert on auth.users
  for each row execute procedure public.handle_new_auth_user();
