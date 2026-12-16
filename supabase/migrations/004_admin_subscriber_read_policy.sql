alter table public.subscribers enable row level security;

do $$
begin
  if not exists (
    select 1 from pg_policies
    where schemaname = 'public'
      and tablename = 'subscribers'
      and policyname = 'admins read subscribers'
  ) then
    create policy "admins read subscribers"
      on public.subscribers
      for select to authenticated
      using (public.is_admin());
  end if;
end
$$;
