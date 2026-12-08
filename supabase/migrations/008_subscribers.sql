create table if not exists subscribers (
  id uuid primary key default gen_random_uuid(),
  email text not null unique,
  created_at timestamptz not null default now()
);

alter table subscribers enable row level security;

grant insert on subscribers to anon, authenticated;

drop policy if exists subscribers_public_insert on subscribers;
create policy subscribers_public_insert on subscribers
  for insert
  to anon, authenticated
  with check (true);
