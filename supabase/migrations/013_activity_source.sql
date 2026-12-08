alter table activities
  add column if not exists source_id uuid references sources (id) on delete set null;

create index if not exists activities_source_id_idx on activities (source_id);
