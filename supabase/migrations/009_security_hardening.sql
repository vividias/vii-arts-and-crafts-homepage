alter table public.subscribers
  add column if not exists confirmation_token_expires_at timestamptz,
  add column if not exists unsubscribe_token_expires_at timestamptz;

create table if not exists public.subscription_rate_limits (
  rate_key text primary key,
  window_started_at timestamptz not null default now(),
  request_count integer not null default 0,
  updated_at timestamptz not null default now()
);

alter table public.subscription_rate_limits enable row level security;

create or replace function public.consume_subscription_rate_limit(
  requested_key text,
  max_requests integer,
  window_seconds integer
)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  current_window timestamptz;
  current_count integer;
begin
  if requested_key is null or length(requested_key) = 0 or max_requests < 1 or window_seconds < 1 then
    return false;
  end if;

  insert into public.subscription_rate_limits (rate_key, request_count)
  values (requested_key, 1)
  on conflict (rate_key) do update
    set request_count = case
      when now() - subscription_rate_limits.window_started_at >= make_interval(secs => window_seconds) then 1
      else subscription_rate_limits.request_count + 1
    end,
    window_started_at = case
      when now() - subscription_rate_limits.window_started_at >= make_interval(secs => window_seconds) then now()
      else subscription_rate_limits.window_started_at
    end,
    updated_at = now();

  select window_started_at, request_count
    into current_window, current_count
    from public.subscription_rate_limits
    where rate_key = requested_key;

  return current_count <= max_requests;
end;
$$;

revoke all on function public.consume_subscription_rate_limit(text, integer, integer) from public;
grant execute on function public.consume_subscription_rate_limit(text, integer, integer) to service_role;
