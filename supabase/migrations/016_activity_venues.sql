create table activity_venues (
  id uuid primary key default gen_random_uuid(),
  activity_id uuid not null references activities (id) on delete cascade,
  venue_id uuid not null references venues (id) on delete cascade,
  price_amount numeric,
  is_free boolean not null default false,
  price_from boolean not null default false,
  ticket_url text,
  website text,
  note text,
  sort_order int not null default 0,
  unique (activity_id, venue_id)
);

create index activity_venues_activity_id_idx on activity_venues (activity_id);
create index activity_venues_venue_id_idx on activity_venues (venue_id);

alter table activity_venues enable row level security;

drop policy if exists activity_venues_public_read on activity_venues;
create policy activity_venues_public_read on activity_venues
  for select using (
    exists (
      select 1 from activities
      where activities.id = activity_venues.activity_id
        and activities.status = 'published'
    )
  );
