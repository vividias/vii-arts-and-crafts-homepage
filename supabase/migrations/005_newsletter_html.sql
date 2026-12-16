alter table public.newsletters
  add column if not exists body_html text,
  add column if not exists image_replacements jsonb not null default '{}'::jsonb,
  add column if not exists body_html_source text;
