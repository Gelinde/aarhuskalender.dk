drop policy if exists activities_public_read on activities;
create policy activities_public_read on activities
  for select using (status = 'published');

drop policy if exists restaurants_public_read on restaurants;
create policy restaurants_public_read on restaurants
  for select using (status = 'published');

drop policy if exists activity_kinds_public_read on activity_kinds;
create policy activity_kinds_public_read on activity_kinds
  for select using (
    exists (
      select 1 from activities
      where activities.id = activity_kinds.activity_id
        and activities.status = 'published'
    )
  );

drop policy if exists activity_occurrences_public_read on activity_occurrences;
create policy activity_occurrences_public_read on activity_occurrences
  for select using (
    exists (
      select 1 from activities
      where activities.id = activity_occurrences.activity_id
        and activities.status = 'published'
    )
  );

drop policy if exists activity_opening_hours_public_read on activity_opening_hours;
create policy activity_opening_hours_public_read on activity_opening_hours
  for select using (
    exists (
      select 1 from activities
      where activities.id = activity_opening_hours.activity_id
        and activities.status = 'published'
    )
  );

drop policy if exists activity_categories_public_read on activity_categories;
create policy activity_categories_public_read on activity_categories
  for select using (
    exists (
      select 1 from activities
      where activities.id = activity_categories.activity_id
        and activities.status = 'published'
    )
  );

drop policy if exists restaurant_cuisines_public_read on restaurant_cuisines;
create policy restaurant_cuisines_public_read on restaurant_cuisines
  for select using (
    exists (
      select 1 from restaurants
      where restaurants.id = restaurant_cuisines.restaurant_id
        and restaurants.status = 'published'
    )
  );

drop policy if exists venues_public_read on venues;
create policy venues_public_read on venues
  for select using (true);

drop policy if exists opening_hours_public_read on opening_hours;
create policy opening_hours_public_read on opening_hours
  for select using (true);

drop policy if exists categories_public_read on categories;
create policy categories_public_read on categories
  for select using (true);
