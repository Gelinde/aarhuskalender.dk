import { WEEKDAYS, type WeeklySlot } from "@/lib/types";

function priceAmount(input: { is_free?: boolean; price_amount: number | null }) {
  if (input.is_free) return 0;
  return input.price_amount == null ? null : Number(input.price_amount);
}

function priceLabel(amount: number) {
  return amount === 0 ? "Gratis" : `${amount} kr.`;
}

export function formatPrice(input: {
  is_free?: boolean;
  price_amount: number | null;
}) {
  const amount = priceAmount(input);
  if (amount == null) return "";
  return priceLabel(amount);
}

export function formatListingPrice(
  places: { is_free?: boolean; price_amount: number | null }[],
) {
  const amounts = places
    .map((place) => priceAmount(place))
    .filter((amount): amount is number => amount != null);
  if (amounts.length === 0) return "";
  const min = Math.min(...amounts);
  const max = Math.max(...amounts);
  if (min === max) return priceLabel(min);
  return `fra ${priceLabel(min)}`;
}

export function cheapestPrice(input: {
  is_free?: boolean;
  price_amount: number | null;
  places?: { is_free?: boolean; price_amount: number | null }[];
}) {
  const sources = input.places && input.places.length > 0 ? input.places : [input];
  return formatListingPrice(sources) || "ukendt";
}

export function formatPlaceCount(count: number) {
  return `${count} ${count === 1 ? "sted" : "steder"}`;
}

export function formatEventWhen(iso: string) {
  return new Intl.DateTimeFormat("da-DK", {
    timeZone: "Europe/Copenhagen",
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  })
    .format(new Date(iso))
    .replace(",", " kl.");
}

export function formatHeroDate(iso: string) {
  return new Intl.DateTimeFormat("da-DK", {
    timeZone: "Europe/Copenhagen",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(new Date(iso));
}

function parseClockMinutes(value: string | null) {
  if (!value) return null;
  const match = value.trim().match(/^(\d{1,2}):(\d{2})/);
  if (!match) return null;
  return Number(match[1]) * 60 + Number(match[2]);
}

function copenhagenMinutes(date: Date) {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Europe/Copenhagen",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(date);
  const hour = Number(parts.find((part) => part.type === "hour")?.value ?? 0);
  const minute = Number(parts.find((part) => part.type === "minute")?.value ?? 0);
  return hour * 60 + minute;
}

export function nextOpeningAt(
  hours: { weekday: number; opens: string | null; closes: string | null; is_closed: boolean }[],
  now = Date.now(),
) {
  if (hours.length === 0) return null;

  const date = new Date(now);
  const weekday = weekdayInCopenhagen(date);
  const minutes = copenhagenMinutes(date);

  for (let offset = 0; offset < 7; offset += 1) {
    const row = hours.find((hour) => hour.weekday === (weekday + offset) % 7);
    if (!row || row.is_closed) continue;

    const opens = parseClockMinutes(row.opens) ?? 0;
    const closes = parseClockMinutes(row.closes);

    if (offset === 0) {
      if (minutes < opens) return now + (opens - minutes) * 60_000;
      if (closes == null || minutes < closes) return now;
      continue;
    }

    return now + (offset * 24 * 60 - minutes + opens) * 60_000;
  }

  return null;
}

export function nextWeeklyAt(
  slots: { weekday: number; starts: string | null; ends: string | null }[],
  now = Date.now(),
) {
  if (slots.length === 0) return null;

  const date = new Date(now);
  const weekday = weekdayInCopenhagen(date);
  const minutes = copenhagenMinutes(date);
  let best: number | null = null;

  for (const slot of slots) {
    let offset = (slot.weekday - weekday + 7) % 7;
    const starts = parseClockMinutes(slot.starts) ?? 0;
    const ends = parseClockMinutes(slot.ends);

    if (offset === 0) {
      if (slot.starts == null && slot.ends == null) {
        best = best == null ? now : Math.min(best, now);
        continue;
      }
      if (minutes < starts) {
        const t = now + (starts - minutes) * 60_000;
        best = best == null ? t : Math.min(best, t);
        continue;
      }
      if (ends == null || minutes < ends) {
        best = best == null ? now : Math.min(best, now);
        continue;
      }
      offset = 7;
    }

    const t = now + (offset * 24 * 60 - minutes + starts) * 60_000;
    best = best == null ? t : Math.min(best, t);
  }

  return best;
}

function joinDanish(parts: string[]) {
  if (parts.length === 0) return "";
  if (parts.length === 1) return parts[0];
  if (parts.length === 2) return `${parts[0]} og ${parts[1]}`;
  return `${parts.slice(0, -1).join(", ")} og ${parts[parts.length - 1]}`;
}

function weekdayName(weekday: number) {
  return WEEKDAYS.find((day) => day.weekday === weekday)?.label.toLowerCase() ?? "";
}

export function formatWeeklyWhen(slots: WeeklySlot[] | null | undefined) {
  if (!slots || slots.length === 0) return null;
  const sorted = [...slots].sort((a, b) => a.weekday - b.weekday);
  const names = sorted.map((slot) => weekdayName(slot.weekday));
  const sameStart = sorted.every((slot) => slot.starts === sorted[0].starts);
  const sameEnd = sorted.every((slot) => slot.ends === sorted[0].ends);

  if (sameStart && sorted[0].starts) {
    const clock = formatClock(sorted[0].starts);
    const end = sameEnd && sorted[0].ends ? `–${formatClock(sorted[0].ends)}` : "";
    return `Hver ${joinDanish(names)} kl. ${clock}${end}`;
  }

  const parts = sorted.map((slot) => {
    const name = weekdayName(slot.weekday);
    if (slot.starts && slot.ends) {
      return `${name} kl. ${formatClock(slot.starts)}–${formatClock(slot.ends)}`;
    }
    if (slot.starts) return `${name} kl. ${formatClock(slot.starts)}`;
    return name;
  });
  return `Hver ${joinDanish(parts)}`;
}

export function weekdayInCopenhagen(date = new Date()) {
  const name = new Intl.DateTimeFormat("en-US", {
    timeZone: "Europe/Copenhagen",
    weekday: "long",
  }).format(date);
  const days = [
    "Monday",
    "Tuesday",
    "Wednesday",
    "Thursday",
    "Friday",
    "Saturday",
    "Sunday",
  ];
  const index = days.indexOf(name);
  return index === -1 ? 0 : index;
}

export function formatClock(value: string) {
  const match = value.trim().match(/^(\d{1,2}):(\d{2})/);
  if (!match) return value;
  return `${match[1].padStart(2, "0")}.${match[2]}`;
}

export function formatTodayHours(
  hours: { weekday: number; opens: string | null; closes: string | null; is_closed: boolean }[],
) {
  if (hours.length === 0) return "Kræver booking";
  const today = hours.find((hour) => hour.weekday === weekdayInCopenhagen());
  if (!today) return "I dag";
  if (today.is_closed) return "I dag · Lukket";
  if (today.opens && today.closes) {
    return `I dag kl. ${formatClock(today.opens)}–${formatClock(today.closes)}`;
  }
  return "I dag";
}

export function dateKey(iso: string) {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Europe/Copenhagen",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date(iso));
}

export type WhenFilter = "today" | "week" | "month";

function shiftDateKey(key: string, days: number) {
  const [year, month, day] = key.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day + days));
  return date.toISOString().slice(0, 10);
}

function isOpenOnWeekday(
  hours: { weekday: number; is_closed: boolean }[],
  weekday: number,
) {
  const today = hours.find((hour) => hour.weekday === weekday);
  if (!today) return true;
  return !today.is_closed;
}

function matchesStandingHours(
  hours: { weekday: number; is_closed: boolean }[],
  when: WhenFilter,
) {
  if (hours.length === 0) return when !== "today";
  if (when === "today") return isOpenOnWeekday(hours, weekdayInCopenhagen());
  return hours.some((hour) => !hour.is_closed);
}

function matchesDate(iso: string, when: WhenFilter) {
  const occurrence = dateKey(iso);
  const today = dateKey(new Date().toISOString());
  if (when === "today") return occurrence === today;
  if (when === "month") return occurrence.startsWith(today.slice(0, 7));
  const weekday = weekdayInCopenhagen();
  const start = shiftDateKey(today, -weekday);
  const end = shiftDateKey(today, 6 - weekday);
  return occurrence >= start && occurrence <= end;
}

export function matchesWhenFilter(
  activity: {
    startsAt?: string;
    occurrenceStarts?: string[];
    hours?: { weekday: number; is_closed: boolean }[];
    weekdays?: { weekday: number }[];
  },
  when: WhenFilter,
) {
  const starts = activity.occurrenceStarts ?? (activity.startsAt ? [activity.startsAt] : []);
  if (starts.some((iso) => matchesDate(iso, when))) return true;

  if (activity.weekdays && activity.weekdays.length > 0) {
    if (when === "today") {
      return activity.weekdays.some((slot) => slot.weekday === weekdayInCopenhagen());
    }
    return true;
  }

  if (starts.length > 0) return false;
  return matchesStandingHours(activity.hours ?? [], when);
}

export function formatAddress(
  venue?: {
    address: string;
    postal_code: string | null;
    city: string;
  } | null,
  meetingPoint?: string | null,
) {
  if (venue) {
    const zipCity = [venue.postal_code, venue.city].filter(Boolean).join(" ");
    return [venue.address, zipCity].filter(Boolean).join(", ");
  }
  return meetingPoint?.trim() || "Aarhus";
}
