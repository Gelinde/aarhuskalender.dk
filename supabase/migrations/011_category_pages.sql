create table category_pages (
  category_id uuid not null references categories (id) on delete cascade,
  kind activity_kind not null,
  title text,
  description text,
  body text,
  seo_title text,
  seo_description text,
  primary key (category_id, kind)
);

alter table category_pages enable row level security;

drop policy if exists category_pages_public_read on category_pages;
create policy category_pages_public_read on category_pages
  for select using (true);
