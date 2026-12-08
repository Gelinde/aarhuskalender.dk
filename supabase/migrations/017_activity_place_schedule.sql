alter table activity_venues
  add column if not exists meeting_point text,
  add column if not exists source_id uuid references sources (id) on delete set null;

create index if not exists activity_venues_source_id_idx on activity_venues (source_id);

alter table activity_occurrences
  add column if not exists venue_id uuid references venues (id) on delete cascade;

create index if not exists activity_occurrences_venue_id_idx on activity_occurrences (venue_id);

alter table activity_weekdays
  add column if not exists venue_id uuid references venues (id) on delete cascade;

create index if not exists activity_weekdays_venue_id_idx on activity_weekdays (venue_id);

alter table activity_weekdays
  drop constraint if exists activity_weekdays_activity_id_weekday_key;

create unique index if not exists activity_weekdays_activity_venue_weekday_idx
  on activity_weekdays (activity_id, venue_id, weekday)
  where venue_id is not null;

update activities
set price_amount = 0
where is_free
  and price_amount is null;

update activity_venues
set price_amount = 0
where is_free
  and price_amount is null;

insert into activity_venues (
  activity_id,
  venue_id,
  price_amount,
  is_free,
  price_from,
  ticket_url,
  website,
  note,
  sort_order,
  meeting_point,
  source_id
)
select
  a.id,
  a.venue_id,
  a.price_amount,
  false,
  a.price_from,
  a.ticket_url,
  a.website,
  null,
  0,
  a.meeting_point,
  a.source_id
from activities a
where a.venue_id is not null
on conflict (activity_id, venue_id) do update
set
  meeting_point = coalesce(activity_venues.meeting_point, excluded.meeting_point),
  source_id = coalesce(activity_venues.source_id, excluded.source_id),
  price_amount = coalesce(activity_venues.price_amount, excluded.price_amount),
  ticket_url = coalesce(activity_venues.ticket_url, excluded.ticket_url),
  website = coalesce(activity_venues.website, excluded.website);

update activity_occurrences o
set venue_id = a.venue_id
from activities a
where o.activity_id = a.id
  and o.venue_id is null
  and a.venue_id is not null;

update activity_occurrences o
set venue_id = v.venue_id
from (
  select activity_id, (array_agg(venue_id))[1] as venue_id
  from activity_venues
  group by activity_id
  having count(*) = 1
) v
where o.activity_id = v.activity_id
  and o.venue_id is null;

update activity_weekdays w
set venue_id = a.venue_id
from activities a
where w.activity_id = a.id
  and w.venue_id is null
  and a.venue_id is not null;

update activity_weekdays w
set venue_id = v.venue_id
from (
  select activity_id, (array_agg(venue_id))[1] as venue_id
  from activity_venues
  group by activity_id
  having count(*) = 1
) v
where w.activity_id = v.activity_id
  and w.venue_id is null;
