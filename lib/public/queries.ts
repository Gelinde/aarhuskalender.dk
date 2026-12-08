import { cache } from "react";
import { createPublicClient } from "@/lib/db/client";
import {
  dateKey,
  formatAddress,
  formatEventWhen,
  formatHeroDate,
  formatListingPrice,
  formatPlaceCount,
  formatTodayHours,
  formatWeeklyWhen,
  nextOpeningAt,
  nextWeeklyAt,
} from "@/lib/public/format";
import type { Event, FeaturedEvent } from "@/lib/events";
import { finiteCoord } from "@/lib/coords";
import { heroOrigin, type HeroActivity } from "@/lib/hero";
import type { Place } from "@/lib/places";
import type {
  ActivityKind,
  ActivityOccurrence,
  CategoryPage,
  OpeningHour,
  Restaurant,
  Venue,
  WeeklySlot,
} from "@/lib/types";
import { ACTIVITY_KINDS, WEEKDAYS } from "@/lib/types";

type CategoryRef = { name: string; slug: string };

type VenueSnippet = Pick<
  Venue,
  "id" | "name" | "address" | "postal_code" | "city" | "lat" | "lng" | "website" | "phone"
> & {
  opening_hours?: OpeningHour[] | null;
};

type ActivityVenueRow = {
  venue_id: string;
  price_amount: number | null;
  is_free: boolean;
  price_from: boolean;
  ticket_url: string | null;
  website: string | null;
  note: string | null;
  meeting_point: string | null;
  sort_order: number;
  venues: VenueSnippet | VenueSnippet[] | null;
};

type ActivityRow = {
  id: string;
  slug: string;
  name: string;
  excerpt: string;
  body?: string | null;
  price_amount: number | null;
  is_free: boolean;
  price_from?: boolean;
  meeting_point: string | null;
  ticket_url?: string | null;
  website?: string | null;
  cover_image_url: string;
  featured: boolean;
  hero: boolean;
  published_at: string | null;
  seo_title?: string | null;
  seo_description?: string | null;
  venues: VenueSnippet | VenueSnippet[] | null;
  activity_kinds: { kind: ActivityKind }[] | null;
  activity_occurrences: ActivityOccurrence[] | null;
  activity_opening_hours: OpeningHour[] | null;
  activity_weekdays: WeeklySlot[] | null;
  activity_venues: ActivityVenueRow[] | null;
  activity_categories: { categories: CategoryRef | CategoryRef[] | null }[] | null;
};

export type PublicActivity = {
  id: string;
  slug: string;
  name: string;
  excerpt: string;
  cover_image_url: string;
  kinds: ActivityKind[];
  categories: CategoryRef[];
  venue: VenueSnippet | null;
  meeting_point: string | null;
  is_free: boolean;
  price_amount: number | null;
  featured: boolean;
  hero: boolean;
  published_at: string | null;
  occurrences: ActivityOccurrence[];
  nextOccurrence: ActivityOccurrence | null;
  hours: OpeningHour[];
  weekdays: WeeklySlot[];
  places: ActivityPlace[];
};

export type ActivityPlace = {
  venue_id: string;
  venue: VenueSnippet;
  price_amount: number | null;
  is_free: boolean;
  price_from: boolean;
  ticket_url: string | null;
  website: string | null;
  note: string | null;
  meeting_point: string | null;
  hours: OpeningHour[];
  weekdays: WeeklySlot[];
  occurrences: ActivityOccurrence[];
};

export type PublicActivityDetail = PublicActivity & {
  body: string | null;
  ticket_url: string | null;
  website: string | null;
  price_from: boolean;
  seo_title: string | null;
  seo_description: string | null;
};

function asVenue(value: ActivityRow["venues"]): VenueSnippet | null {
  if (!value) return null;
  return Array.isArray(value) ? (value[0] ?? null) : value;
}

function hoursFrom(row: ActivityRow, places: ActivityPlace[]) {
  const inherit = places.filter(
    (place) => place.weekdays.length === 0 && place.occurrences.length === 0,
  );
  if (inherit.length > 0) return mergeVenueHours(inherit.map((place) => place.hours));
  const own = row.activity_opening_hours ?? [];
  if (own.length > 0) return own;
  if ((row.activity_weekdays ?? []).length > 0) return [];
  return asVenue(row.venues)?.opening_hours ?? [];
}

function mergeVenueHours(sets: OpeningHour[][]) {
  if (sets.length === 0) return [];
  if (sets.length === 1) return sets[0];
  return WEEKDAYS.map((day) => {
    const rows = sets.flatMap((set) => set.filter((hour) => hour.weekday === day.weekday));
    if (rows.length === 0) {
      return { weekday: day.weekday, opens: null, closes: null, is_closed: false };
    }
    const open = rows.filter((hour) => !hour.is_closed);
    if (open.length === 0) {
      return { weekday: day.weekday, opens: null, closes: null, is_closed: true };
    }
    return {
      weekday: day.weekday,
      opens: open[0].opens,
      closes: open[0].closes,
      is_closed: false,
    };
  });
}

function placesFrom(row: ActivityRow): ActivityPlace[] {
  const offers = [...(row.activity_venues ?? [])].sort((a, b) => a.sort_order - b.sort_order);
  const weekdays = row.activity_weekdays ?? [];
  const occurrences = sortedOccurrences(row.activity_occurrences);
  const fromOffers = offers.flatMap((offer) => {
    const venue = asVenue(offer.venues);
    if (!venue) return [];
    const amount = offer.is_free ? 0 : offer.price_amount == null ? null : Number(offer.price_amount);
    return [
      {
        venue_id: offer.venue_id,
        venue,
        price_amount: amount,
        is_free: amount === 0,
        price_from: offer.price_from,
        ticket_url: offer.ticket_url,
        website: offer.website,
        note: offer.note,
        meeting_point: offer.meeting_point,
        hours: venue.opening_hours ?? [],
        weekdays: weekdays.filter(
          (slot) => slot.venue_id === offer.venue_id || (!slot.venue_id && offers.length === 1),
        ),
        occurrences: occurrences.filter(
          (occurrence) =>
            occurrence.venue_id === offer.venue_id || (!occurrence.venue_id && offers.length === 1),
        ),
      },
    ];
  });
  if (fromOffers.length > 0) return fromOffers;

  const venue = asVenue(row.venues);
  if (!venue?.id) return [];
  const amount = row.is_free ? 0 : row.price_amount == null ? null : Number(row.price_amount);
  return [
    {
      venue_id: venue.id,
      venue,
      price_amount: amount,
      is_free: amount === 0,
      price_from: row.price_from ?? false,
      ticket_url: row.ticket_url ?? null,
      website: row.website ?? null,
      note: null,
      meeting_point: row.meeting_point,
      hours: venue.opening_hours ?? [],
      weekdays,
      occurrences,
    },
  ];
}

function listingPrice(activity: PublicActivity) {
  return formatListingPrice(activity.places.length > 0 ? activity.places : [activity]);
}

function categoryRefs(row: ActivityRow): CategoryRef[] {
  return (row.activity_categories ?? []).flatMap((item) => {
    const category = item.categories;
    if (!category) return [];
    const rows = Array.isArray(category) ? category : [category];
    return rows.filter((entry): entry is CategoryRef => Boolean(entry?.name && entry?.slug));
  });
}

function sortedOccurrences(rows: ActivityOccurrence[] | null) {
  return [...(rows ?? [])].sort(
    (a, b) => new Date(a.starts_at).getTime() - new Date(b.starts_at).getTime(),
  );
}

function isUpcomingOccurrence(row: ActivityOccurrence, now: number) {
  const start = new Date(row.starts_at).getTime();
  if (Number.isNaN(start)) return false;
  if (row.ends_at) {
    const end = new Date(row.ends_at).getTime();
    return (Number.isNaN(end) ? start : end) >= now;
  }
  if (start >= now) return true;
  return dateKey(row.starts_at) === dateKey(new Date(now).toISOString());
}

export function upcomingOccurrences(activity: {
  occurrences: ActivityOccurrence[];
  nextOccurrence: ActivityOccurrence | null;
}) {
  const next = activity.nextOccurrence;
  if (!next) return [];
  const from = new Date(next.starts_at).getTime();
  return activity.occurrences.filter(
    (occurrence) => new Date(occurrence.starts_at).getTime() >= from,
  );
}

function mapActivity(row: ActivityRow): PublicActivity {
  const occurrences = sortedOccurrences(row.activity_occurrences);
  const now = Date.now();
  const places = placesFrom(row);
  const amounts = places
    .map((place) => place.price_amount)
    .filter((amount): amount is number => amount != null);
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    excerpt: row.excerpt,
    cover_image_url: row.cover_image_url,
    kinds: (row.activity_kinds ?? []).map((item) => item.kind),
    categories: categoryRefs(row),
    venue: places[0]?.venue ?? asVenue(row.venues),
    meeting_point: places[0]?.meeting_point ?? row.meeting_point,
    is_free: amounts.length > 0 && amounts.every((amount) => amount === 0),
    price_amount: amounts.length > 0 ? Math.min(...amounts) : null,
    featured: row.featured,
    hero: row.hero,
    published_at: row.published_at,
    occurrences,
    nextOccurrence: occurrences.find((item) => isUpcomingOccurrence(item, now)) ?? null,
    hours: hoursFrom(row, places),
    weekdays: [...(row.activity_weekdays ?? [])].sort((a, b) => a.weekday - b.weekday),
    places,
  };
}

function mapActivityDetail(row: ActivityRow): PublicActivityDetail {
  const activity = mapActivity(row);
  const primary = activity.places[0];
  return {
    ...activity,
    body: row.body ?? null,
    ticket_url: primary?.ticket_url ?? row.ticket_url ?? null,
    website: primary?.website ?? row.website ?? null,
    price_from: activity.places.some(
      (place) => place.price_amount != null && place.price_amount !== activity.price_amount,
    ),
    seo_title: row.seo_title ?? null,
    seo_description: row.seo_description ?? null,
  };
}

function categoryLabel(activity: PublicActivity) {
  return (
    activity.categories[0]?.name ??
    ACTIVITY_KINDS.find((kind) => activity.kinds.includes(kind.value))?.label ??
    "Aktivitet"
  );
}

function venueCoords(venue: PublicActivity["venue"]) {
  if (!venue) return null;
  const lat = finiteCoord(venue.lat);
  const lng = finiteCoord(venue.lng);
  if (lat == null || lng == null) return null;
  return { lat, lng };
}

export function toFeatured(activity: PublicActivity): FeaturedEvent {
  const mapPlaces = activity.places.flatMap((place) => {
    const coords = venueCoords(place.venue);
    if (!coords) return [];
    return [{ ...coords, name: place.venue.name }];
  });
  const coords = mapPlaces[0] ?? venueCoords(activity.venue);
  const weeklyAt = nextWeeklyAt(activity.weekdays);
  const manyPlaces = activity.places.length > 1;
  return {
    id: activity.id,
    slug: activity.slug,
    name: activity.name,
    description: activity.excerpt,
    price: listingPrice(activity),
    image: activity.cover_image_url,
    category: categoryLabel(activity),
    categorySlugs: activity.categories.map((category) => category.slug),
    kinds: activity.kinds,
    date: activity.nextOccurrence
      ? formatEventWhen(activity.nextOccurrence.starts_at)
      : formatWeeklyWhen(activity.weekdays) ??
        (manyPlaces ? formatPlaceCount(activity.places.length) : formatTodayHours(activity.hours)),
    startsAt: activity.nextOccurrence?.starts_at ?? (weeklyAt != null ? new Date(weeklyAt).toISOString() : undefined),
    occurrenceStarts: upcomingOccurrences(activity).map((item) => item.starts_at),
    hours: activity.hours,
    weekdays: activity.weekdays,
    sortAt: upcomingAt(activity, Date.now()),
    lat: coords?.lat,
    lng: coords?.lng,
    places: manyPlaces ? mapPlaces : undefined,
  };
}

export function toEvent(
  activity: PublicActivity,
  occurrence: ActivityOccurrence | null = activity.nextOccurrence,
): Event {
  const place =
    (occurrence?.venue_id
      ? activity.places.find((item) => item.venue_id === occurrence.venue_id)
      : null) ??
    activity.places[0] ??
    null;
  return {
    id: occurrence ? `${activity.id}-${occurrence.id}` : activity.id,
    slug: activity.slug,
    name: activity.name,
    date: occurrence ? formatEventWhen(occurrence.starts_at) : "Løbende",
    startsAt: occurrence ? dateKey(occurrence.starts_at) : "",
    address: formatAddress(place?.venue ?? activity.venue, place?.meeting_point ?? activity.meeting_point),
    price: listingPrice(activity),
    image: activity.cover_image_url,
  };
}

export function toHero(activity: PublicActivity): HeroActivity {
  const first = activity.places[0]?.venue ?? activity.venue;
  const coords = first ? venueCoords(first) : null;
  return {
    id: activity.id,
    title: activity.name,
    date: activity.nextOccurrence
      ? formatHeroDate(activity.nextOccurrence.starts_at)
      : formatWeeklyWhen(activity.weekdays) ??
        (activity.places.length > 1
          ? formatPlaceCount(activity.places.length)
          : activity.hours.length > 0
            ? "Åbent i ugen"
            : "Kræver booking"),
    lat: coords?.lat ?? heroOrigin.lat,
    lng: coords?.lng ?? heroOrigin.lng,
  };
}

type RestaurantRow = Restaurant & {
  restaurant_cuisines: { categories: { name: string } | { name: string }[] | null }[] | null;
};

function cuisineNames(row: RestaurantRow) {
  return (row.restaurant_cuisines ?? []).flatMap((item) => {
    const category = item.categories;
    if (!category) return [];
    return Array.isArray(category) ? category.map((entry) => entry.name) : [category.name];
  });
}

export function toPlace(restaurant: RestaurantRow): Place {
  return {
    id: restaurant.id,
    name: restaurant.name,
    description: restaurant.excerpt,
    image: restaurant.cover_image_url,
    rating: Number(restaurant.rating),
    price: restaurant.price_amount == null ? 0 : Number(restaurant.price_amount),
    priceLevel: restaurant.price_level,
    address: formatAddress(
      {
        address: restaurant.address,
        postal_code: restaurant.postal_code,
        city: restaurant.city,
      },
      null,
    ),
    categories: cuisineNames(restaurant),
    wolt: restaurant.wolt,
  };
}

const ACTIVITY_SELECT = `
  id, slug, name, excerpt, price_amount, is_free, meeting_point, cover_image_url,
  featured, hero, published_at,
  venues(id, name, address, postal_code, city, lat, lng, website, phone, opening_hours(weekday, opens, closes, is_closed)),
  activity_kinds(kind),
  activity_occurrences(id, starts_at, ends_at, sold_out, label, venue_id),
  activity_opening_hours(weekday, opens, closes, is_closed),
  activity_weekdays(weekday, starts, ends, venue_id),
  activity_venues(venue_id, price_amount, is_free, price_from, ticket_url, website, note, meeting_point, sort_order, venues(id, name, address, postal_code, city, lat, lng, website, phone, opening_hours(weekday, opens, closes, is_closed))),
  activity_categories(categories(name, slug))
`;

const ACTIVITY_DETAIL_SELECT = `
  id, slug, name, excerpt, body, price_amount, is_free, price_from, meeting_point,
  ticket_url, website, cover_image_url, featured, hero, published_at,
  seo_title, seo_description,
  venues(id, name, address, postal_code, city, lat, lng, website, phone, opening_hours(weekday, opens, closes, is_closed)),
  activity_kinds(kind),
  activity_occurrences(id, starts_at, ends_at, sold_out, label, venue_id),
  activity_opening_hours(weekday, opens, closes, is_closed),
  activity_weekdays(weekday, starts, ends, venue_id),
  activity_venues(venue_id, price_amount, is_free, price_from, ticket_url, website, note, meeting_point, sort_order, venues(id, name, address, postal_code, city, lat, lng, website, phone, opening_hours(weekday, opens, closes, is_closed))),
  activity_categories(categories(name, slug))
`;

function upcomingAt(activity: PublicActivity, now: number) {
  if (activity.nextOccurrence) {
    const start = new Date(activity.nextOccurrence.starts_at).getTime();
    if (!Number.isNaN(start)) return Math.max(start, now);
  }
  const weekly = nextWeeklyAt(activity.weekdays, now);
  if (weekly != null) return weekly;
  return nextOpeningAt(activity.hours, now) ?? Number.POSITIVE_INFINITY;
}

function weeklyCalendarStarts(activity: PublicActivity, now: number, weeks = 8) {
  if (activity.weekdays.length === 0) return [];
  const dated = new Set(
    activity.occurrences.map(
      (occurrence) => `${occurrence.venue_id ?? ""}:${dateKey(occurrence.starts_at)}`,
    ),
  );
  const starts: { at: string; venue_id: string | null }[] = [];
  for (const slot of activity.weekdays) {
    let at = nextWeeklyAt([slot], now);
    if (at == null) continue;
    for (let week = 0; week < weeks; week += 1) {
      const iso = new Date(at).toISOString();
      const stamp = `${slot.venue_id ?? ""}:${dateKey(iso)}`;
      if (!dated.has(stamp)) starts.push({ at: iso, venue_id: slot.venue_id ?? null });
      at += 7 * 24 * 60 * 60 * 1000;
    }
  }
  return starts.sort((a, b) => a.at.localeCompare(b.at));
}

function sortByUpcoming(activities: PublicActivity[]) {
  const now = Date.now();
  return [...activities].sort((a, b) => {
    const diff = upcomingAt(a, now) - upcomingAt(b, now);
    if (diff !== 0) return diff;
    return a.name.localeCompare(b.name, "da");
  });
}

async function loadPublished(kind?: ActivityKind) {
  const supabase = createPublicClient();
  const { data, error } = await supabase
    .from("activities")
    .select(ACTIVITY_SELECT)
    .eq("status", "published")
    .order("published_at", { ascending: false, nullsFirst: false });
  if (error) throw new Error(error.message);

  const activities = (data as unknown as ActivityRow[]).map(mapActivity);
  if (!kind) return activities;
  return activities.filter((activity) => activity.kinds.includes(kind));
}

async function listPublished(kind?: ActivityKind) {
  return sortByUpcoming(await loadPublished(kind));
}

export async function listKindCards(kind?: ActivityKind, categorySlug?: string) {
  let activities = await listPublished(kind);
  if (categorySlug) {
    activities = activities.filter((activity) =>
      activity.categories.some((category) => category.slug === categorySlug),
    );
  }
  return sortByUpcoming(activities).map(toFeatured);
}

export async function listKindCategories(kind?: ActivityKind) {
  const seen = new Map<string, string>();
  for (const activity of await listPublished(kind)) {
    for (const category of activity.categories) {
      seen.set(category.slug, category.name);
    }
  }
  return [...seen.entries()]
    .map(([slug, name]) => ({ slug, name }))
    .sort((a, b) => a.name.localeCompare(b.name, "da"));
}

export async function getActivityCategory(slug: string) {
  const supabase = createPublicClient();
  const { data, error } = await supabase
    .from("categories")
    .select("id, name, slug")
    .eq("scope", "activity")
    .eq("slug", slug)
    .maybeSingle();
  if (error) throw new Error(error.message);
  return data as { id: string; name: string; slug: string } | null;
}

export async function getKindCategory(kind: ActivityKind, slug: string) {
  const category = await getActivityCategory(slug);
  if (!category) return null;

  const supabase = createPublicClient();
  const { data, error } = await supabase
    .from("category_pages")
    .select("title, description, body, seo_title, seo_description")
    .eq("category_id", category.id)
    .eq("kind", kind)
    .maybeSingle();
  if (error) throw new Error(error.message);

  const page = (data as Pick<
    CategoryPage,
    "title" | "description" | "body" | "seo_title" | "seo_description"
  > | null) ?? {
    title: null,
    description: null,
    body: null,
    seo_title: null,
    seo_description: null,
  };

  return { ...category, ...page };
}

export const getPublishedBySlug = cache(async (slug: string) => {
  const supabase = createPublicClient();
  const { data, error } = await supabase
    .from("activities")
    .select(ACTIVITY_DETAIL_SELECT)
    .eq("slug", slug)
    .eq("status", "published")
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (!data) return null;
  return mapActivityDetail(data as unknown as ActivityRow);
});

export async function listFeaturedCards() {
  return sortByUpcoming((await listPublished()).filter((activity) => activity.featured)).map(
    toFeatured,
  );
}

export async function listHeroActivities() {
  return (await listPublished()).filter((activity) => activity.hero).map(toHero);
}

export async function listLatestTickets() {
  return [...(await loadPublished())]
    .sort((a, b) => {
      const at = a.published_at ? new Date(a.published_at).getTime() : 0;
      const bt = b.published_at ? new Date(b.published_at).getTime() : 0;
      return bt - at;
    })
    .slice(0, 12)
    .map(toFeatured);
}

export async function listCalendarEvents() {
  const now = Date.now() - 12 * 60 * 60 * 1000;
  return (await listPublished())
    .flatMap((activity) => {
      const dated = activity.occurrences
        .filter((occurrence) => new Date(occurrence.starts_at).getTime() >= now)
        .map((occurrence) => ({
          event: toEvent(activity, occurrence),
          at: new Date(occurrence.starts_at).getTime(),
        }));
      const weekly = weeklyCalendarStarts(activity, now).map((slot) => ({
        event: toEvent(activity, {
          id: `${activity.id}-${dateKey(slot.at)}`,
          activity_id: activity.id,
          venue_id: slot.venue_id,
          starts_at: slot.at,
          ends_at: null,
          sold_out: false,
          label: null,
        }),
        at: new Date(slot.at).getTime(),
      }));
      return [...dated, ...weekly];
    })
    .sort((a, b) => a.at - b.at)
    .map((row) => row.event);
}

export const listNewsletterCategories = cache(async () => {
  const supabase = createPublicClient();
  const { data, error } = await supabase
    .from("categories")
    .select("slug, name")
    .eq("scope", "activity")
    .order("sort_order")
    .order("name");
  if (error) throw new Error(error.message);
  return (data ?? []) as { slug: string; name: string }[];
});

export async function listPublishedPlaces() {
  const supabase = createPublicClient();
  const { data, error } = await supabase
    .from("restaurants")
    .select("*, restaurant_cuisines(categories(name))")
    .eq("status", "published")
    .order("rating", { ascending: false });
  if (error) throw new Error(error.message);
  return (data as unknown as RestaurantRow[]).map(toPlace);
}
