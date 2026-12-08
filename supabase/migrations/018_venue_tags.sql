create table venue_tags (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  name text not null
);

create table venue_tag_links (
  venue_id uuid not null references venues (id) on delete cascade,
  tag_id uuid not null references venue_tags (id) on delete cascade,
  primary key (venue_id, tag_id)
);

create index venue_tag_links_tag_id_idx on venue_tag_links (tag_id);

alter table venue_tags enable row level security;
alter table venue_tag_links enable row level security;
