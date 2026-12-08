alter table sources
  add column if not exists venue_id uuid references venues (id) on delete cascade;

create index if not exists sources_venue_id_idx on sources (venue_id);

update sources s
set venue_id = v.id
from venues v
where s.venue_id is null
  and lower(trim(s.name)) = lower(trim(v.name));

update sources s
set venue_id = v.id
from venues v
where s.venue_id is null
  and v.website is not null
  and regexp_replace(
    substring(lower(v.website) from '://([^/?#]+)'),
    '^www\.',
    ''
  ) = regexp_replace(
    substring(lower(s.url) from '://([^/?#]+)'),
    '^www\.',
    ''
  );
