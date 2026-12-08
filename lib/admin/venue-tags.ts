import { slugify } from "@/lib/slug";
import type { Venue, VenueTag } from "@/lib/types";

export function normalizeTagName(value: string) {
  return value.trim().replace(/\s+/g, " ");
}

export function uniqueTagNames(names: string[]) {
  const seen = new Set<string>();
  const result: string[] = [];
  for (const raw of names) {
    const name = normalizeTagName(raw);
    const slug = slugify(name);
    if (!name || !slug || seen.has(slug)) continue;
    seen.add(slug);
    result.push(name);
  }
  return result;
}

function namesFromUnknown(value: unknown): string[] {
  if (value == null) return [];
  if (typeof value === "string") return value.split(/[,;]/);
  if (Array.isArray(value)) {
    return value.flatMap((item) => {
      if (typeof item === "string" || typeof item === "number") return [String(item)];
      if (!item || typeof item !== "object" || Array.isArray(item)) return [];
      const row = item as Record<string, unknown>;
      if (typeof row.name === "string") return [row.name];
      if (typeof row.tag === "string") return [row.tag];
      return [];
    });
  }
  return [];
}

export function parseVenueTags(source: unknown) {
  if (source && typeof source === "object" && !Array.isArray(source)) {
    const row = source as Record<string, unknown>;
    return uniqueTagNames(namesFromUnknown(row.tags ?? row.tag ?? row.mærkater ?? row.maerkater));
  }
  return uniqueTagNames(namesFromUnknown(source));
}

type SearchableVenue = Pick<Venue, "name" | "address"> & {
  area?: { name: string } | null;
  tags?: VenueTag[];
};

export function venueSearchTokens(query: string) {
  return query.trim().toLowerCase().split(/\s+/).filter(Boolean);
}

function venueSearchText(venue: SearchableVenue) {
  return [venue.name, venue.address, venue.area?.name, ...(venue.tags ?? []).map((tag) => tag.name)]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();
}

export function venueMatchesQuery(venue: SearchableVenue, query: string) {
  const tokens = venueSearchTokens(query);
  if (tokens.length === 0) return true;
  const haystack = venueSearchText(venue);
  return tokens.every((token) => haystack.includes(token));
}

export function rankVenueMatches<T extends SearchableVenue>(venues: T[], query: string) {
  const tokens = venueSearchTokens(query);
  if (tokens.length === 0) return [];
  const raw = tokens.join(" ");
  return venues
    .filter((venue) => venueMatchesQuery(venue, query))
    .map((venue) => {
      const name = venue.name.toLowerCase();
      const tags = (venue.tags ?? []).map((tag) => tag.name.toLowerCase());
      let score = 0;
      if (name === raw) score += 400;
      if (name.startsWith(raw) || name.startsWith(tokens[0])) score += 200;
      if (tokens.every((token) => name.includes(token))) score += 100;
      if (tags.some((tag) => tokens.some((token) => tag === token))) score += 80;
      if (tags.some((tag) => tokens.some((token) => tag.startsWith(token)))) score += 40;
      return { venue, score };
    })
    .sort((a, b) => b.score - a.score || a.venue.name.localeCompare(b.venue.name, "da"))
    .map((item) => item.venue);
}
