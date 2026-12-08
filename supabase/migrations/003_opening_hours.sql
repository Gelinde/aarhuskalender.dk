create table opening_hours (
  id uuid primary key default gen_random_uuid(),
  venue_id uuid not null references venues (id) on delete cascade,
  weekday int not null check (weekday between 0 and 6),
  opens time,
  closes time,
  is_closed boolean not null default false,
  unique (venue_id, weekday)
);

create index opening_hours_venue_id_idx on opening_hours (venue_id);

alter table opening_hours enable row level security;
