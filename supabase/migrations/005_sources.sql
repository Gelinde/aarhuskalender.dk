create table sources (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  url text not null,
  notes text,
  last_checked_at timestamptz,
  created_at timestamptz not null default now()
);

create index sources_last_checked_at_idx on sources (last_checked_at);

alter table sources enable row level security;
