const FIELDS = ["name", "url", "notes"] as const;

type SourceField = (typeof FIELDS)[number];

const ALIASES: Record<string, SourceField> = {
  name: "name",
  title: "name",
  titel: "name",
  navn: "name",
  url: "url",
  link: "url",
  href: "url",
  website: "url",
  hjemmeside: "url",
  notes: "notes",
  note: "notes",
  beskrivelse: "notes",
  description: "notes",
  comment: "notes",
  kommentar: "notes",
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

function pick(record: Record<string, unknown>, field: SourceField) {
  for (const [key, value] of Object.entries(record)) {
    if (ALIASES[keyOf(key)] === field) {
      const text = asText(value);
      if (text) return text;
    }
  }
  return null;
}

export const SOURCE_JSON_EXAMPLE = `[
  {
    "name": "Kalender",
    "url": "https://musikhusetaarhus.dk/kalender",
    "notes": "Koncerter og forestillinger"
  }
]`;

export function sourceValuesFromObject(source: Record<string, unknown>) {
  const fields: Record<string, string> = {};

  for (const field of FIELDS) {
    const value = pick(source, field);
    if (value) fields[field] = value;
  }

  return fields;
}
