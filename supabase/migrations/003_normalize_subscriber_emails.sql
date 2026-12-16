-- Keep subscriber email values canonical even when written outside the website.
create or replace function public.normalize_subscriber_email()
returns trigger
language plpgsql
as $$
begin
  if new.email is null then
    raise exception 'Subscriber email is required';
  end if;

  new.email := lower(btrim(new.email));

  if length(new.email) > 254
     or new.email !~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$'
  then
    raise exception 'Subscriber email is invalid';
  end if;

  return new;
end;
$$;

drop trigger if exists normalize_subscriber_email on public.subscribers;
create trigger normalize_subscriber_email
before insert or update of email on public.subscribers
for each row execute function public.normalize_subscriber_email();

update public.subscribers
set email = lower(btrim(email));

create unique index if not exists subscribers_email_unique
  on public.subscribers (email);
