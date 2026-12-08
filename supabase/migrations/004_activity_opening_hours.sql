create table activity_opening_hours (
  id uuid primary key default gen_random_uuid(),
  activity_id uuid not null references activities (id) on delete cascade,
  weekday int not null check (weekday between 0 and 6),
  opens time,
  closes time,
  is_closed boolean not null default false,
  unique (activity_id, weekday)
);

create index activity_opening_hours_activity_id_idx on activity_opening_hours (activity_id);

alter table activity_opening_hours enable row level security;
