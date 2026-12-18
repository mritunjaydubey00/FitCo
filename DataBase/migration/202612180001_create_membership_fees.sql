-- FitCo's manually recorded membership fees.
-- Existing members are not backfilled because their payment history is unknown.
create table if not exists public.membership_fees (
  id uuid primary key default gen_random_uuid(),
  member_id uuid not null references public.members(id),
  amount numeric(10, 2) not null check (amount > 0),
  due_date date not null,
  paid_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists membership_fees_member_due_idx
  on public.membership_fees (member_id, due_date);

create index if not exists membership_fees_unpaid_due_idx
  on public.membership_fees (due_date)
  where paid_at is null;

alter table public.membership_fees enable row level security;

-- Dashboard aggregates are available only to FitCo's server-side secret key.
create or replace function public.get_gym_dashboard_metrics(p_gym_id uuid)
returns table (
  total_members bigint,
  joined_this_month bigint,
  fees_due_soon bigint,
  overdue_fees bigint,
  month_start date,
  month_joins bigint
)
language sql
stable
security invoker
set search_path = ''
set timezone = 'UTC'
as $function$
  with date_bounds as (
    select
      date_trunc('month', now() at time zone 'UTC') at time zone 'UTC' as current_month_start,
      (date_trunc('month', now() at time zone 'UTC') - interval '11 months') at time zone 'UTC' as first_month_start,
      (now() at time zone 'UTC')::date as today
  ),
  month_series as (
    select generate_series(
      date_bounds.first_month_start,
      date_bounds.current_month_start,
      interval '1 month'
    ) as month_start
    from date_bounds
  ),
  member_metrics as (
    select
      count(*)::bigint as total_members,
      count(*) filter (
        where members.created_at >= date_bounds.current_month_start
          and members.created_at < date_bounds.current_month_start + interval '1 month'
      )::bigint as joined_this_month
    from public.members as members
    cross join date_bounds
    where members.gym_id = p_gym_id
  ),
  fee_metrics as (
    select
      count(*) filter (
        where fees.due_date >= date_bounds.today
          and fees.due_date <= date_bounds.today + 2
      )::bigint as fees_due_soon,
      count(*) filter (where fees.due_date < date_bounds.today)::bigint as overdue_fees
    from public.membership_fees as fees
    join public.members as members on members.id = fees.member_id
    cross join date_bounds
    where members.gym_id = p_gym_id
      and fees.paid_at is null
  ),
  monthly_members as (
    select
      date_trunc('month', members.created_at at time zone 'UTC') at time zone 'UTC' as month_start,
      count(*)::bigint as month_joins
    from public.members as members
    cross join date_bounds
    where members.gym_id = p_gym_id
      and members.created_at >= date_bounds.first_month_start
      and members.created_at < date_bounds.current_month_start + interval '1 month'
    group by 1
  )
  select
    member_metrics.total_members,
    member_metrics.joined_this_month,
    fee_metrics.fees_due_soon,
    fee_metrics.overdue_fees,
    (month_series.month_start at time zone 'UTC')::date,
    coalesce(monthly_members.month_joins, 0)::bigint
  from month_series
  cross join member_metrics
  cross join fee_metrics
  left join monthly_members on monthly_members.month_start = month_series.month_start
  order by month_series.month_start;
$function$;

revoke all on function public.get_gym_dashboard_metrics(uuid) from public, anon, authenticated;
grant execute on function public.get_gym_dashboard_metrics(uuid) to service_role;
