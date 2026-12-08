alter table subscribers
  add column if not exists interests text[] not null default '{}';

grant update on subscribers to anon, authenticated;

drop policy if exists subscribers_public_update on subscribers;
create policy subscribers_public_update on subscribers
  for update
  to anon, authenticated
  using (true)
  with check (true);
