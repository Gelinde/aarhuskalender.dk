import { parseJsonItems } from "@/lib/admin/json-import";
import { matchAreaId } from "@/lib/areas";
import { WEEKDAYS, type Area } from "@/lib/types";

const FIELDS = [
  "name",
  "slug",
  "address",
  "postal_code",
  "city",
  "district",
  "website",
  "phone",
] as const;

type VenueField = (typeof FIELDS)[number];

const ALIASES: Record<string, VenueField> = {
  name: "name",
  title: "name",
  titel: "name",
  navn: "name",
  slug: "slug",
  address: "address",
  adresse: "address",
  postal_code: "postal_code",
  postalcode: "postal_code",
  postcode: "postal_code",
  postnr: "postal_code",
  postnummer: "postal_code",
  zip: "postal_code",
  city: "city",
  by: "city",
  district: "district",
  kvarter: "district",
  neighborhood: "district",
  area: "district",
  website: "website",
  url: "website",
  hjemmeside: "website",
  phone: "phone",
  telefon: "phone",
  tel: "phone",
};

function keyOf(value: string) {
  return value.toLowerCase().replace(/[^a-z0-9æøå]+/gi, "");
}

function asText(value: unknown): string | null {
  if (value == null) return null;
  if (typeof value === "number" && Number.isFinite(value)) return String(value);
  if (typeof value === "string") {
    const trimmed = value.trim();
    return trimmed.length > 0 ? trimmed : null;
  }
  return null;
}

function pick(record: Record<string, unknown>, field: VenueField, aliases: string[]) {
  for (const alias of aliases) {
    const value = asText(record[alias]);
    if (value) return value;
  }
  for (const [key, value] of Object.entries(record)) {
    if (ALIASES[keyOf(key)] === field) {
      const text = asText(value);
      if (text) return text;
    }
  }
  return null;
}

function flatten(input: unknown): Record<string, unknown> {
  if (!input || typeof input !== "object" || Array.isArray(input)) return {};

  const root = input as Record<string, unknown>;
  const nested = [root.address].filter(
    (value) => value && typeof value === "object" && !Array.isArray(value),
  ) as Record<string, unknown>[];

  const merged: Record<string, unknown> = { ...root };
  for (const item of nested) Object.assign(merged, item);

  if (typeof root.address === "object" && root.address && "street" in root.address) {
    const parts = root.address as Record<string, unknown>;
    merged.address = [parts.street, parts.number].filter(Boolean).join(" ");
  }

  return merged;
}

function toTime(value: unknown) {
  if (typeof value !== "string" && typeof value !== "number") return null;
  const match = String(value).trim().match(/^(\d{1,2}):(\d{2})/);
  if (!match) return null;
  return `${match[1].padStart(2, "0")}:${match[2]}`;
}

function isClosedValue(value: unknown) {
  if (value === true) return true;
  if (typeof value !== "string") return false;
  const normalized = value.trim().toLowerCase();
  return normalized === "closed" || normalized === "lukket";
}

function weekdayFromKey(value: unknown) {
  if (typeof value === "number" && value >= 0 && value <= 6) return value;
  if (typeof value !== "string") return null;
  const key = keyOf(value);
  const match = WEEKDAYS.find(
    (day) => keyOf(day.key) === key || keyOf(day.label) === key,
  );
  return match?.weekday ?? null;
}

function applyHour(
  inputs: Record<string, string>,
  weekday: number,
  value: unknown,
) {
  if (isClosedValue(value)) {
    inputs[`hours_${weekday}_closed`] = "on";
    inputs[`hours_${weekday}_opens`] = "";
    inputs[`hours_${weekday}_closes`] = "";
    return;
  }

  if (typeof value === "string") {
    const [opens, closes] = value.split(/[-–—]/).map((part) => toTime(part.trim()));
    if (opens && closes) {
      inputs[`hours_${weekday}_closed`] = "off";
      inputs[`hours_${weekday}_opens`] = opens;
      inputs[`hours_${weekday}_closes`] = closes;
    }
    return;
  }

  if (!value || typeof value !== "object" || Array.isArray(value)) return;
  const row = value as Record<string, unknown>;
  if (row.closed === true || row.is_closed === true || isClosedValue(row.status)) {
    inputs[`hours_${weekday}_closed`] = "on";
    inputs[`hours_${weekday}_opens`] = "";
    inputs[`hours_${weekday}_closes`] = "";
    return;
  }

  const opens = toTime(row.opens ?? row.open ?? row.from);
  const closes = toTime(row.closes ?? row.close ?? row.to);
  if (opens && closes) {
    inputs[`hours_${weekday}_closed`] = "off";
    inputs[`hours_${weekday}_opens`] = opens;
    inputs[`hours_${weekday}_closes`] = closes;
  }
}

export function openingHourInputs(source: Record<string, unknown>) {
  const hours =
    source.opening_hours ??
    source.openingHours ??
    source.hours ??
    source.åbningstider ??
    source.aabningstider;
  const inputs: Record<string, string> = {};

  if (Array.isArray(hours)) {
    for (const row of hours) {
      if (!row || typeof row !== "object") continue;
      const item = row as Record<string, unknown>;
      const weekday = weekdayFromKey(item.weekday ?? item.day ?? item.dag);
      if (weekday == null) continue;
      applyHour(inputs, weekday, item);
    }
    return inputs;
  }

  if (hours && typeof hours === "object") {
    for (const [key, value] of Object.entries(hours as Record<string, unknown>)) {
      const weekday = weekdayFromKey(key);
      if (weekday == null) continue;
      applyHour(inputs, weekday, value);
    }
  }

  return inputs;
}

export const VENUE_JSON_EXAMPLE = `[
  {
    "name": "DGI Huset",
    "address": "Værkmestergade 17",
    "postal_code": "8000",
    "city": "Aarhus",
    "website": "https://dgi-huset.dk",
    "tags": ["sport", "padel"],
    "opening_hours": {
      "monday": { "opens": "08:00", "closes": "22:00" },
      "tuesday": { "opens": "08:00", "closes": "22:00" },
      "wednesday": { "opens": "08:00", "closes": "22:00" },
      "thursday": { "opens": "08:00", "closes": "22:00" },
      "friday": { "opens": "08:00", "closes": "23:00" },
      "saturday": { "opens": "09:00", "closes": "18:00" },
      "sunday": { "closed": true }
    }
  }
]`;

export function venueValuesFromObject(
  source: Record<string, unknown>,
  areas: Pick<Area, "id" | "name" | "slug">[] = [],
) {
  const record = flatten(source);
  const fields: Partial<Record<VenueField, string>> = {};

  for (const field of FIELDS) {
    const value = pick(record, field, [field]);
    if (value) fields[field] = value;
  }

  const areaId = matchAreaId(fields.district, areas);

  return {
    ...openingHourInputs(source),
    ...fields,
    ...(areaId ? { area_id: areaId } : {}),
  };
}

export function venueFormValuesFromJson(raw: string) {
  return venueValuesFromObject(parseJsonItems(raw)[0]);
}

export function hoursRowsFromValues(values: Record<string, string>): {
  weekday: number;
  opens: string | null;
  closes: string | null;
  is_closed: boolean;
}[] {
  const rows: {
    weekday: number;
    opens: string | null;
    closes: string | null;
    is_closed: boolean;
  }[] = [];
  for (const day of WEEKDAYS) {
    const closed = values[`hours_${day.weekday}_closed`] === "on";
    const opens = values[`hours_${day.weekday}_opens`]?.trim() || null;
    const closes = values[`hours_${day.weekday}_closes`]?.trim() || null;
    if (closed) {
      rows.push({ weekday: day.weekday, opens: null, closes: null, is_closed: true });
    } else if (opens && closes) {
      rows.push({ weekday: day.weekday, opens, closes, is_closed: false });
    }
  }
  return rows;
}
