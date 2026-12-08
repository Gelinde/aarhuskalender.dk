create extension if not exists pgcrypto;

create type activity_kind as enum ('event', 'activity', 'experience', 'sight');
create type publish_status as enum ('draft', 'published', 'archived');
create type category_scope as enum ('activity', 'cuisine');
create type submission_status as enum ('new', 'reviewed', 'added', 'dismissed');

create table venues (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  name text not null,
  address text not null,
  postal_code text,
  city text not null default 'Aarhus',
  lat numeric not null,
  lng numeric not null,
  district text,
  website text,
  phone text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table activities (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  kind activity_kind not null,
  status publish_status not null default 'draft',
  name text not null,
  excerpt text not null,
  body text,
  venue_id uuid references venues (id) on delete set null,
  meeting_point text,
  price_amount numeric,
  is_free boolean not null default false,
  price_from boolean not null default false,
  ticket_url text,
  website text,
  cover_image_url text not null,
  featured boolean not null default false,
  featured_order int,
  hero boolean not null default false,
  hero_order int,
  published_at timestamptz,
  seo_title text,
  seo_description text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table activity_occurrences (
  id uuid primary key default gen_random_uuid(),
  activity_id uuid not null references activities (id) on delete cascade,
  starts_at timestamptz not null,
  ends_at timestamptz,
  sold_out boolean not null default false,
  label text
);

create table categories (
  id uuid primary key default gen_random_uuid(),
  scope category_scope not null,
  slug text not null,
  name text not null,
  sort_order int not null default 0,
  unique (scope, slug)
);

create table activity_categories (
  activity_id uuid not null references activities (id) on delete cascade,
  category_id uuid not null references categories (id) on delete cascade,
  primary key (activity_id, category_id)
);

create table restaurants (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  status publish_status not null default 'draft',
  name text not null,
  excerpt text not null,
  body text not null,
  address text not null,
  postal_code text,
  city text not null default 'Aarhus',
  lat numeric not null,
  lng numeric not null,
  district text,
  venue_id uuid references venues (id) on delete set null,
  rating numeric(3, 1) not null check (rating >= 0 and rating <= 10),
  price_amount numeric,
  price_level int check (price_level is null or (price_level between 1 and 4)),
  wolt boolean not null default false,
  wolt_url text,
  visited_on date,
  cover_image_url text not null,
  published_at timestamptz,
  seo_title text,
  seo_description text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table restaurant_cuisines (
  restaurant_id uuid not null references restaurants (id) on delete cascade,
  category_id uuid not null references categories (id) on delete cascade,
  primary key (restaurant_id, category_id)
);

create table submissions (
  id uuid primary key default gen_random_uuid(),
  email text not null,
  message text not null,
  status submission_status not null default 'new',
  created_at timestamptz not null default now()
);

create index activities_kind_status_idx on activities (kind, status);
create index activities_published_at_idx on activities (published_at desc);
create index activity_occurrences_starts_at_idx on activity_occurrences (starts_at);
create index restaurants_rating_idx on restaurants (rating desc);
create index restaurants_status_idx on restaurants (status);

create or replace function set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger venues_updated_at
  before update on venues
  for each row execute procedure set_updated_at();

create trigger activities_updated_at
  before update on activities
  for each row execute procedure set_updated_at();

create trigger restaurants_updated_at
  before update on restaurants
  for each row execute procedure set_updated_at();

alter table venues enable row level security;
alter table activities enable row level security;
alter table activity_occurrences enable row level security;
alter table categories enable row level security;
alter table activity_categories enable row level security;
alter table restaurants enable row level security;
alter table restaurant_cuisines enable row level security;
alter table submissions enable row level security;

insert into categories (scope, slug, name, sort_order) values
  ('activity', 'kunst', 'Kunst', 1),
  ('activity', 'udeliv', 'Udeliv', 2),
  ('activity', 'musik', 'Musik', 3),
  ('activity', 'sport', 'Sport', 4),
  ('activity', 'teater', 'Teater', 5),
  ('activity', 'familie', 'Familie', 6),
  ('activity', 'festival', 'Festival', 7),
  ('cuisine', 'asiatisk', 'Asiatisk', 1),
  ('cuisine', 'fransk', 'Fransk', 2),
  ('cuisine', 'italiensk', 'Italiensk', 3),
  ('cuisine', 'street-food', 'Street food', 4),
  ('cuisine', 'nordisk', 'Nordisk', 5),
  ('cuisine', 'cafe', 'Café', 6),
  ('cuisine', 'burger', 'Burger', 7),
  ('cuisine', 'vinbar', 'Vinbar', 8),
  ('cuisine', 'brunch', 'Brunch', 9),
  ('cuisine', 'japansk', 'Japansk', 10),
  ('cuisine', 'mexicansk', 'Mexicansk', 11),
  ('cuisine', 'vegetar', 'Vegetar', 12);
