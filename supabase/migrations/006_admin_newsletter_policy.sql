alter table public.newsletters enable row level security;

do $$
begin
  if not exists (
    select 1 from pg_policies
    where schemaname = 'public'
      and tablename = 'newsletters'
      and policyname = 'admins manage newsletters'
  ) then
    create policy "admins manage newsletters"
      on public.newsletters
      for all to authenticated
      using (public.is_admin())
      with check (public.is_admin());
  end if;
end
$$;
