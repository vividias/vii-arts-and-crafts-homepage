create extension if not exists pgcrypto;

create type public.subscriber_status as enum ('pending', 'active', 'unsubscribed');
create type public.newsletter_status as enum ('draft', 'sending', 'sent');

create table public.subscribers (
  id uuid primary key default gen_random_uuid(),
  email text not null unique check (length(email) <= 320),
  status public.subscriber_status not null default 'pending',
  confirmation_token_hash text,
  unsubscribe_token_hash text not null default encode(gen_random_bytes(32), 'hex'),
  confirmed_at timestamptz,
  unsubscribed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.newsletters (
  id uuid primary key default gen_random_uuid(),
  subject text not null,
  preview_text text,
  body_markdown text not null,
  image_urls text[] not null default '{}',
  status public.newsletter_status not null default 'draft',
  scheduled_for timestamptz,
  sent_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.newsletter_deliveries (
  id uuid primary key default gen_random_uuid(),
  newsletter_id uuid not null references public.newsletters(id) on delete cascade,
  subscriber_id uuid not null references public.subscribers(id) on delete cascade,
  resend_id text,
  status text not null default 'queued',
  delivered_at timestamptz,
  created_at timestamptz not null default now(),
  unique(newsletter_id, subscriber_id)
);

create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = public
as $$ select coalesce((auth.jwt()->'app_metadata'->>'role') = 'admin', false) $$;

alter table public.subscribers enable row level security;
alter table public.newsletters enable row level security;
alter table public.newsletter_deliveries enable row level security;

create policy "admins manage subscribers" on public.subscribers for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "admins manage newsletters" on public.newsletters for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "admins manage deliveries" on public.newsletter_deliveries for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "anyone can read published newsletters" on public.newsletters for select to anon, authenticated using (status = 'sent');

create index subscribers_status_idx on public.subscribers(status);
create index newsletter_deliveries_newsletter_idx on public.newsletter_deliveries(newsletter_id);
