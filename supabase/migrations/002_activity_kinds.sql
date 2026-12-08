create table activity_kinds (
  activity_id uuid not null references activities (id) on delete cascade,
  kind activity_kind not null,
  primary key (activity_id, kind)
);

insert into activity_kinds (activity_id, kind)
select id, kind from activities;

drop index if exists activities_kind_status_idx;
alter table activities drop column kind;

create index activity_kinds_kind_idx on activity_kinds (kind);

alter table activity_kinds enable row level security;
