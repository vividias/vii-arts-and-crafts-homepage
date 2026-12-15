alter table public.newsletter_deliveries
  add column if not exists opened_at timestamptz;
