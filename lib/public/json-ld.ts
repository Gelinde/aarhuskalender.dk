import { finiteCoord } from "@/lib/coords";
import { parseHttpUrl } from "@/lib/http-url";
import { KIND_HUBS } from "@/lib/public/hubs";
import { absoluteUrl, mediaUrl, siteUrl } from "@/lib/public/site";
import { upcomingOccurrences, type PublicActivityDetail } from "@/lib/public/queries";
import type { OpeningHour, WeeklySlot } from "@/lib/types";

type JsonLd = Record<string, unknown>;

const SCHEMA_DAYS = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
] as const;

function compact<T extends JsonLd>(value: T): T {
  return Object.fromEntries(
    Object.entries(value).filter(([, item]) => item != null && item !== ""),
  ) as T;
}

function venueLocation(
  venue: PublicActivityDetail["venue"] | PublicActivityDetail["places"][number]["venue"] | null,
  meetingPoint?: string | null,
) {
  const lat = finiteCoord(venue?.lat);
  const lng = finiteCoord(venue?.lng);
  const hasGeo = lat != null && lng != null;

  return compact({
    "@type": "Place",
    name: venue?.name ?? meetingPoint ?? "Aarhus",
    address: compact({
      "@type": "PostalAddress",
      streetAddress: venue?.address ?? meetingPoint ?? undefined,
      postalCode: venue?.postal_code ?? undefined,
      addressLocality: venue?.city ?? "Aarhus",
      addressCountry: "DK",
    }),
    geo: hasGeo
      ? { "@type": "GeoCoordinates", latitude: lat, longitude: lng }
      : undefined,
    telephone: venue?.phone ?? undefined,
  });
}

function locationJson(activity: PublicActivityDetail) {
  if (activity.places.length > 1) {
    return activity.places.map((place) => venueLocation(place.venue, place.meeting_point));
  }
  const primary = activity.places[0];
  return venueLocation(primary?.venue ?? activity.venue, primary?.meeting_point ?? activity.meeting_point);
}

function offerJson(activity: PublicActivityDetail) {
  const amount = activity.price_amount;
  if (amount == null) return undefined;
  return compact({
    "@type": "Offer",
    price: Number(amount),
    priceCurrency: "DKK",
    availability: "https://schema.org/InStock",
    url: parseHttpUrl(activity.ticket_url) ?? undefined,
  });
}

function openingHoursJson(hours: OpeningHour[]) {
  return hours
    .filter((hour) => !hour.is_closed && hour.opens && hour.closes)
    .map((hour) =>
      compact({
        "@type": "OpeningHoursSpecification",
        dayOfWeek: `https://schema.org/${SCHEMA_DAYS[hour.weekday] ?? "Monday"}`,
        opens: hour.opens,
        closes: hour.closes,
      }),
    );
}

function weeklyScheduleJson(slots: WeeklySlot[]) {
  if (slots.length === 0) return undefined;
  const sorted = [...slots].sort((a, b) => a.weekday - b.weekday);
  const sameStart = sorted.every((slot) => slot.starts === sorted[0].starts);
  const sameEnd = sorted.every((slot) => slot.ends === sorted[0].ends);
  const byDay = sorted.map(
    (slot) => `https://schema.org/${SCHEMA_DAYS[slot.weekday] ?? "Monday"}`,
  );
  return compact({
    "@type": "Schedule",
    repeatFrequency: "P1W",
    byDay: byDay.length === 1 ? byDay[0] : byDay,
    startTime: sameStart && sorted[0].starts ? `${sorted[0].starts.slice(0, 5)}:00` : undefined,
    endTime: sameEnd && sorted[0].ends ? `${sorted[0].ends.slice(0, 5)}:00` : undefined,
    scheduleTimezone: "Europe/Copenhagen",
  });
}

function hubOf(activity: PublicActivityDetail) {
  const kind = activity.kinds[0] ?? "activity";
  return KIND_HUBS[kind];
}

function breadcrumbJson(activity: PublicActivityDetail, url: string) {
  const hub = hubOf(activity);
  return {
    "@type": "BreadcrumbList",
    itemListElement: [
      compact({
        "@type": "ListItem",
        position: 1,
        name: "Aarhus Kalender",
        item: siteUrl(),
      }),
      compact({
        "@type": "ListItem",
        position: 2,
        name: hub.label,
        item: absoluteUrl(hub.path),
      }),
      compact({
        "@type": "ListItem",
        position: 3,
        name: activity.name,
        item: url,
      }),
    ],
  };
}

function eventJson(
  activity: PublicActivityDetail,
  occurrence: PublicActivityDetail["occurrences"][number],
  url: string,
  location: JsonLd | JsonLd[],
) {
  return compact({
    "@type": "Event",
    "@id": `${url}#${occurrence.id}`,
    name: occurrence.label ? `${activity.name} — ${occurrence.label}` : activity.name,
    description: activity.excerpt,
    image: mediaUrl(activity.cover_image_url),
    url,
    inLanguage: "da",
    eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
    eventStatus: "https://schema.org/EventScheduled",
    startDate: occurrence.starts_at,
    endDate: occurrence.ends_at ?? undefined,
    isAccessibleForFree: activity.price_amount == null ? undefined : activity.price_amount === 0,
    location,
    offers: offerJson(activity),
  });
}

function weeklyEventJson(
  activity: PublicActivityDetail,
  url: string,
  location: JsonLd | JsonLd[],
) {
  return compact({
    "@type": "Event",
    "@id": url,
    name: activity.name,
    description: activity.excerpt,
    image: mediaUrl(activity.cover_image_url),
    url,
    inLanguage: "da",
    eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
    eventStatus: "https://schema.org/EventScheduled",
    eventSchedule: weeklyScheduleJson(activity.weekdays),
    isAccessibleForFree: activity.price_amount == null ? undefined : activity.price_amount === 0,
    location,
    offers: offerJson(activity),
  });
}

function attractionJson(
  activity: PublicActivityDetail,
  url: string,
  location: JsonLd | JsonLd[],
) {
  const hours = openingHoursJson(activity.hours);
  const single = Array.isArray(location) ? null : location;
  return compact({
    "@type": "TouristAttraction",
    "@id": url,
    name: activity.name,
    description: activity.excerpt,
    image: mediaUrl(activity.cover_image_url),
    url,
    inLanguage: "da",
    isAccessibleForFree: activity.price_amount == null ? undefined : activity.price_amount === 0,
    location: Array.isArray(location) ? location : undefined,
    address: single?.address,
    geo: single?.geo,
    telephone: activity.venue?.phone ?? undefined,
    openingHoursSpecification: hours.length > 0 ? hours : undefined,
  });
}

export function activityJsonLd(activity: PublicActivityDetail) {
  const url = absoluteUrl(`/${activity.slug}`);
  const location = locationJson(activity);
  const upcoming = upcomingOccurrences(activity);
  const main =
    upcoming.length > 0
      ? upcoming.map((occurrence) => eventJson(activity, occurrence, url, location))
      : activity.weekdays.length > 0
        ? [weeklyEventJson(activity, url, location)]
        : [attractionJson(activity, url, location)];

  return {
    "@context": "https://schema.org",
    "@graph": [breadcrumbJson(activity, url), ...main],
  };
}
