-- Align the existing newsletter tables with the application and Edge Functions.
-- The live project currently has newsletters.content_html; keep it for existing data
-- while adding the fields used by the current application.

alter table public.subscribers
  add column if not exists confirmation_token_hash text;

alter table public.newsletters
  add column if not exists preview_text text,
  add column if not exists body_markdown text,
  add column if not exists image_urls text[] not null default '{}',
  add column if not exists scheduled_for timestamptz,
  add column if not exists sent_at timestamptz;

do $$
begin
  if exists (
    select 1 from information_schema.columns
    where table_schema = 'public'
      and table_name = 'newsletters'
      and column_name = 'content_html'
  ) then
    execute $migration$
      update public.newsletters
      set body_markdown = coalesce(body_markdown, content_html, '')
      where body_markdown is null
    $migration$;
  else
    update public.newsletters
    set body_markdown = ''
    where body_markdown is null;
  end if;
end
$$;

alter table public.newsletters
  alter column body_markdown set not null;

create table if not exists public.newsletter_deliveries (
  id uuid primary key default gen_random_uuid(),
  newsletter_id uuid not null references public.newsletters(id) on delete cascade,
  subscriber_id uuid not null references public.subscribers(id) on delete cascade,
  resend_id text,
  status text not null default 'queued',
  delivered_at timestamptz,
  created_at timestamptz not null default now(),
  unique(newsletter_id, subscriber_id)
);

alter table public.newsletter_deliveries enable row level security;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce((auth.jwt()->'app_metadata'->>'role') = 'admin', false)
$$;

do $$
begin
  if not exists (
    select 1 from pg_policies
    where schemaname = 'public'
      and tablename = 'newsletter_deliveries'
      and policyname = 'admins manage deliveries'
  ) then
    create policy "admins manage deliveries"
      on public.newsletter_deliveries
      for all to authenticated
      using (public.is_admin())
      with check (public.is_admin());
  end if;
end
$$;

create index if not exists newsletter_deliveries_newsletter_idx
  on public.newsletter_deliveries(newsletter_id);
