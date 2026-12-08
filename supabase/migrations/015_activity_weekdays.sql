create table activity_weekdays (
  id uuid primary key default gen_random_uuid(),
  activity_id uuid not null references activities (id) on delete cascade,
  weekday int not null check (weekday between 0 and 6),
  starts time,
  ends time,
  unique (activity_id, weekday)
);

create index activity_weekdays_activity_id_idx on activity_weekdays (activity_id);

alter table activity_weekdays enable row level security;

drop policy if exists activity_weekdays_public_read on activity_weekdays;
create policy activity_weekdays_public_read on activity_weekdays
  for select using (
    exists (
      select 1 from activities
      where activities.id = activity_weekdays.activity_id
        and activities.status = 'published'
    )
  );
