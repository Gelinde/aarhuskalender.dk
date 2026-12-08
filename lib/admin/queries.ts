import { createAdminClient } from "@/lib/supabase/admin";
import {
  ACTIVITY_KINDS,
  type Activity,
  type ActivityKind,
  type ActivityOccurrence,
  type Area,
  type Category,
  type CategoryPage,
  type OpeningHour,
  type Restaurant,
  type Source,
  type Submission,
  type Venue,
  type WeeklySlot,
  type ActivityVenueOffer,
  type VenueTag,
} from "@/lib/types";

type ActivityRow = Omit<Activity, "kinds"> & {
  venues?: { name: string } | null;
  activity_kinds?: { kind: ActivityKind }[] | null;
  activity_categories?: { categories: { name: string } | { name: string }[] | null }[] | null;
  activity_occurrences?: { starts_at: string; ends_at?: string | null }[] | null;
  activity_opening_hours?: { weekday: number }[] | null;
  activity_weekdays?: { weekday: number }[] | null;
};

function categoryNames(row: ActivityRow) {
  return (row.activity_categories ?? []).flatMap((item) => {
    const category = item.categories;
    if (!category) return [];
    const rows = Array.isArray(category) ? category : [category];
    return rows.map((entry) => entry.name).filter(Boolean);
  });
}

function venueTagRefs(links: { venue_tags: VenueTag | VenueTag[] | null }[] | null | undefined) {
  return (links ?? [])
    .flatMap((link) => {
      const tag = link.venue_tags;
      if (!tag) return [];
      return Array.isArray(tag) ? tag : [tag];
    })
    .sort((a, b) => a.name.localeCompare(b.name, "da"));
}

type ListedActivity = Activity & {
  venues?: { name: string } | null;
  categories: string[];
  hasSchedule: boolean;
};

function mapActivity(row: ActivityRow): ListedActivity {
  const {
    activity_kinds,
    activity_categories: _categories,
    activity_occurrences,
    activity_opening_hours,
    activity_weekdays,
    ...activity
  } = row;
  return {
    ...activity,
    kinds: (activity_kinds ?? []).map((item) => item.kind),
    categories: categoryNames(row),
    hasSchedule:
      (activity_occurrences?.length ?? 0) > 0 ||
      (activity_opening_hours?.length ?? 0) > 0 ||
      (activity_weekdays?.length ?? 0) > 0 ||
      Boolean(activity.venue_id),
  };
}

export type ActivityListView = "published" | "draft" | "expired";

function isExpiredActivity(
  hours: unknown[] | null | undefined,
  occurrences: { starts_at: string; ends_at?: string | null }[] | null | undefined,
  weekdays: unknown[] | null | undefined,
) {
  if ((hours ?? []).length > 0) return false;
  if ((weekdays ?? []).length > 0) return false;
  const dates = occurrences ?? [];
  if (dates.length === 0) return false;
  const now = Date.now();
  return dates.every((row) => new Date(row.ends_at ?? row.starts_at).getTime() < now);
}

export async function getDashboardCounts() {
  const supabase = await createAdminClient();
  const kindQueries = ACTIVITY_KINDS.map((kind) =>
    supabase
      .from("activity_kinds")
      .select("activity_id", { count: "exact", head: true })
      .eq("kind", kind.value),
  );
  const [kindRows, restaurants, venues, submissions] = await Promise.all([
    Promise.all(kindQueries),
    supabase.from("restaurants").select("id", { count: "exact", head: true }),
    supabase.from("venues").select("id", { count: "exact", head: true }),
    supabase.from("submissions").select("id", { count: "exact", head: true }).eq("status", "new"),
  ]);

  const kinds = Object.fromEntries(
    ACTIVITY_KINDS.map((kind, index) => [kind.value, kindRows[index].count ?? 0]),
  ) as Record<ActivityKind, number>;

  return {
    kinds,
    restaurants: restaurants.count ?? 0,
    venues: venues.count ?? 0,
    submissions: submissions.count ?? 0,
  };
}

export async function listVenues() {
  const supabase = await createAdminClient();
  const { data, error } = await supabase
    .from("venues")
    .select("*, areas!area_id(name, slug), sources(id), venue_tag_links(venue_tags(id, name, slug))")
    .order("name");
  if (error) throw new Error(error.message);
  return (
    data as (Venue & {
      areas: Venue["area"];
      sources: { id: string }[] | null;
      venue_tag_links: { venue_tags: VenueTag | VenueTag[] | null }[] | null;
    })[]
  ).map(({ areas, sources, venue_tag_links, ...venue }) => ({
    ...venue,
    area: areas ?? null,
    sourceCount: sources?.length ?? 0,
    tags: venueTagRefs(venue_tag_links),
  }));
}

export async function getVenue(id: string) {
  const supabase = await createAdminClient();
  const { data, error } = await supabase
    .from("venues")
    .select("*, venue_tag_links(venue_tags(id, name, slug))")
    .eq("id", id)
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (!data) return null;
  const { venue_tag_links, ...venue } = data as Venue & {
    venue_tag_links: { venue_tags: VenueTag | VenueTag[] | null }[] | null;
  };
  return { ...venue, tags: venueTagRefs(venue_tag_links) };
}

export async function listVenueTags() {
  const supabase = await createAdminClient();
  const { data, error } = await supabase.from("venue_tags").select("id, name, slug").order("name");
  if (error) throw new Error(error.message);
  return (data ?? []) as VenueTag[];
}

export async function listVenueHours(venueId: string) {
  const supabase = await createAdminClient();
  const { data, error } = await supabase
    .from("opening_hours")
    .select("weekday, opens, closes, is_closed")
    .eq("venue_id", venueId)
    .order("weekday");
  if (error) throw new Error(error.message);
  return data as OpeningHour[];
}

export async function listAllVenueHours() {
  const supabase = await createAdminClient();
  const { data, error } = await supabase
    .from("opening_hours")
    .select("venue_id, weekday, opens, closes, is_closed")
    .order("weekday");
  if (error) throw new Error(error.message);

  const hours: Record<string, OpeningHour[]> = {};
  for (const row of data as (OpeningHour & { venue_id: string })[]) {
    (hours[row.venue_id] ??= []).push({
      weekday: row.weekday,
      opens: row.opens,
      closes: row.closes,
      is_closed: row.is_closed,
    });
  }
  return hours;
}

const LIST_SELECT =
  "*, venues(name), activity_kinds(kind), activity_categories(categories(name)), activity_occurrences(starts_at, ends_at), activity_opening_hours(weekday), activity_weekdays(weekday)";

export async function listActivities(view: ActivityListView = "published") {
  const supabase = await createAdminClient();

  if (view === "draft") {
    const { data, error } = await supabase
      .from("activities")
      .select(LIST_SELECT)
      .eq("status", "draft")
      .order("updated_at", { ascending: false });
    if (error) throw new Error(error.message);
    return (data as ActivityRow[]).map(mapActivity);
  }

  const { data, error } = await supabase
    .from("activities")
    .select(LIST_SELECT)
    .eq("status", "published")
    .order("updated_at", { ascending: false });
  if (error) throw new Error(error.message);

  return (data as ActivityRow[])
    .filter((row) => {
      const expired = isExpiredActivity(
        row.activity_opening_hours,
        row.activity_occurrences,
        row.activity_weekdays,
      );
      return view === "expired" ? expired : !expired;
    })
    .map(mapActivity);
}

export async function getActivity(id: string) {
  const supabase = await createAdminClient();
  const { data, error } = await supabase
    .from("activities")
    .select("*, activity_kinds(kind)")
    .eq("id", id)
    .maybeSingle();
  if (error) throw new Error(error.message);
  return data ? mapActivity(data as ActivityRow) : null;
}

export async function listOccurrences(activityId: string) {
  const supabase = await createAdminClient();
  const { data, error } = await supabase
    .from("activity_occurrences")
    .select("*")
    .eq("activity_id", activityId)
    .order("starts_at");
  if (error) throw new Error(error.message);
  return data as ActivityOccurrence[];
}

export async function listActivityHours(activityId: string) {
  const supabase = await createAdminClient();
  const { data, error } = await supabase
    .from("activity_opening_hours")
    .select("weekday, opens, closes, is_closed")
    .eq("activity_id", activityId)
    .order("weekday");
  if (error) throw new Error(error.message);
  return data as OpeningHour[];
}

export async function listActivityWeekdays(activityId: string) {
  const supabase = await createAdminClient();
  const { data, error } = await supabase
    .from("activity_weekdays")
    .select("weekday, starts, ends, venue_id")
    .eq("activity_id", activityId)
    .order("weekday");
  if (error) throw new Error(error.message);
  return data as WeeklySlot[];
}

export async function listActivityVenues(activityId: string) {
  const supabase = await createAdminClient();
  const { data, error } = await supabase
    .from("activity_venues")
    .select(
      "venue_id, price_amount, is_free, price_from, ticket_url, website, note, meeting_point, source_id, sort_order",
    )
    .eq("activity_id", activityId)
    .order("sort_order")
    .order("venue_id");
  if (error) throw new Error(error.message);
  return (data as ActivityVenueOffer[]).map((row) => ({
    ...row,
    meeting_point: row.meeting_point ?? null,
    source_id: row.source_id ?? null,
    price_amount: row.price_amount == null ? null : Number(row.price_amount),
  }));
}

export async function listActivityCategoryIds(activityId: string) {
  const supabase = await createAdminClient();
  const { data, error } = await supabase
    .from("activity_categories")
    .select("category_id")
    .eq("activity_id", activityId);
  if (error) throw new Error(error.message);
  return data.map((row) => row.category_id as string);
}

export async function listRestaurants() {
  const supabase = await createAdminClient();
  const { data, error } = await supabase
    .from("restaurants")
    .select("*")
    .order("rating", { ascending: false });
  if (error) throw new Error(error.message);
  return data as Restaurant[];
}

export async function getRestaurant(id: string) {
  const supabase = await createAdminClient();
  const { data, error } = await supabase.from("restaurants").select("*").eq("id", id).maybeSingle();
  if (error) throw new Error(error.message);
  return data as Restaurant | null;
}

export async function listRestaurantCuisineIds(restaurantId: string) {
  const supabase = await createAdminClient();
  const { data, error } = await supabase
    .from("restaurant_cuisines")
    .select("category_id")
    .eq("restaurant_id", restaurantId);
  if (error) throw new Error(error.message);
  return data.map((row) => row.category_id as string);
}

export async function listCategories(scope?: Category["scope"]) {
  const supabase = await createAdminClient();
  let query = supabase.from("categories").select("*").order("sort_order").order("name");
  if (scope) query = query.eq("scope", scope);
  const { data, error } = await query;
  if (error) throw new Error(error.message);
  return data as Category[];
}

export type CategoryListRow = Category & { pages: CategoryPage[] };

export async function listCategoriesWithPages(scope?: Category["scope"]) {
  const supabase = await createAdminClient();
  let query = supabase
    .from("categories")
    .select("*, category_pages(*)")
    .order("sort_order")
    .order("name");
  if (scope) query = query.eq("scope", scope);
  const { data, error } = await query;
  if (error) throw new Error(error.message);
  return (data as (Category & { category_pages?: CategoryPage[] | null })[]).map((row) => {
    const { category_pages, ...category } = row;
    return { ...category, pages: category_pages ?? [] };
  });
}

export async function getCategory(id: string) {
  const supabase = await createAdminClient();
  const [{ data, error }, pages] = await Promise.all([
    supabase.from("categories").select("*").eq("id", id).maybeSingle(),
    supabase.from("category_pages").select("*").eq("category_id", id),
  ]);
  if (error) throw new Error(error.message);
  if (pages.error) throw new Error(pages.error.message);
  if (!data) return null;
  return { ...(data as Category), pages: (pages.data ?? []) as CategoryPage[] };
}

export async function listAreas() {
  const supabase = await createAdminClient();
  const { data, error } = await supabase
    .from("areas")
    .select("*")
    .order("sort_order")
    .order("name");
  if (error) throw new Error(error.message);
  return data as Area[];
}

export async function getArea(id: string) {
  const supabase = await createAdminClient();
  const { data, error } = await supabase.from("areas").select("*").eq("id", id).maybeSingle();
  if (error) throw new Error(error.message);
  return data as Area | null;
}

export async function listAllVenueSources() {
  const supabase = await createAdminClient();
  const { data, error } = await supabase
    .from("sources")
    .select("*")
    .not("venue_id", "is", null)
    .order("name");
  if (error) throw new Error(error.message);

  const sources: Record<string, Source[]> = {};
  for (const row of data as Source[]) {
    if (!row.venue_id) continue;
    (sources[row.venue_id] ??= []).push(row);
  }
  return sources;
}

export async function getSource(id: string) {
  const supabase = await createAdminClient();
  const { data, error } = await supabase.from("sources").select("*").eq("id", id).maybeSingle();
  if (error) throw new Error(error.message);
  return data as Source | null;
}

export async function listVenueActivitySummaries(venueId: string) {
  const supabase = await createAdminClient();
  const { data, error } = await supabase
    .from("activity_venues")
    .select(
      "source_id, activities(id, name, status, activity_occurrences(starts_at, label, venue_id))",
    )
    .eq("venue_id", venueId);
  if (error) throw new Error(error.message);

  return (data ?? []).flatMap((row) => {
    const activity = row.activities as
      | {
          id: string;
          name: string;
          status: string;
          activity_occurrences?: { starts_at: string; label: string | null; venue_id: string | null }[] | null;
        }
      | {
          id: string;
          name: string;
          status: string;
          activity_occurrences?: { starts_at: string; label: string | null; venue_id: string | null }[] | null;
        }[]
      | null;
    const item = Array.isArray(activity) ? activity[0] : activity;
    if (!item) return [];
    return [
      {
        id: item.id,
        name: item.name,
        status: item.status,
        source_id: (row.source_id as string | null) ?? null,
        dates: (item.activity_occurrences ?? [])
          .filter((occurrence) => !occurrence.venue_id || occurrence.venue_id === venueId)
          .map((occurrence) => ({
            starts_at: occurrence.starts_at,
            label: occurrence.label,
          })),
      },
    ];
  }).sort((a, b) => a.name.localeCompare(b.name, "da"));
}

export async function listVenueSources(venueId: string) {
  const supabase = await createAdminClient();
  const { data, error } = await supabase
    .from("sources")
    .select("*")
    .eq("venue_id", venueId)
    .order("last_checked_at", { ascending: true, nullsFirst: true })
    .order("name");
  if (error) throw new Error(error.message);
  return data as Source[];
}

export async function listSubmissions() {
  const supabase = await createAdminClient();
  const { data, error } = await supabase
    .from("submissions")
    .select("*")
    .order("created_at", { ascending: false });
  if (error) throw new Error(error.message);
  return data as Submission[];
}

export async function listSources() {
  const supabase = await createAdminClient();
  const { data, error } = await supabase
    .from("sources")
    .select("*")
    .is("venue_id", null)
    .order("name");
  if (error) throw new Error(error.message);
  return data as Source[];
}
