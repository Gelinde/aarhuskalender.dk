import { matchAreaFromLabels } from "@/lib/areas";
import type { Area } from "@/lib/types";

const DAWA = "https://api.dataforsyningen.dk";

type MiniAddress = {
  x?: unknown;
  y?: unknown;
  supplerendebynavn?: unknown;
  postnrnavn?: unknown;
};

export type GeocodeResult = {
  lat: number;
  lng: number;
  labels: string[];
};

function queryOf(input: { address: string; postal_code?: string | null; city?: string | null }) {
  const place = [input.postal_code?.trim(), input.city?.trim()].filter(Boolean).join(" ");
  return [input.address.trim(), place].filter(Boolean).join(", ");
}

function textOf(value: unknown) {
  return typeof value === "string" && value.trim() ? value.trim() : null;
}

function labelsFromMini(row: MiniAddress | null | undefined) {
  const labels = [];
  const extra = textOf(row?.supplerendebynavn);
  const postal = textOf(row?.postnrnavn);
  if (extra) labels.push(extra);
  if (postal) labels.push(postal);
  return labels;
}

function resultFromMini(row: MiniAddress | null | undefined): GeocodeResult | null {
  if (!row) return null;
  const lng = Number(row.x);
  const lat = Number(row.y);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
  return { lat, lng, labels: labelsFromMini(row) };
}

async function dawaJson(path: string) {
  const response = await fetch(`${DAWA}${path}`, {
    headers: { Accept: "application/json" },
    cache: "no-store",
  });
  if (!response.ok) {
    throw new Error("DAWA svarede ikke. Prøv igen om lidt.");
  }
  return response.json() as Promise<unknown>;
}

async function searchAdgangsadresse(query: string) {
  const params = new URLSearchParams({
    q: query,
    struktur: "mini",
    per_side: "1",
  });
  const data = await dawaJson(`/adgangsadresser?${params}`);
  return Array.isArray(data) ? resultFromMini(data[0] as MiniAddress) : null;
}

async function washAdgangsadresse(query: string) {
  const params = new URLSearchParams({ betegnelse: query });
  const data = await dawaJson(`/datavask/adgangsadresser?${params}`);
  if (!data || typeof data !== "object") return null;
  const results = (data as { resultater?: unknown }).resultater;
  if (!Array.isArray(results) || results.length === 0) return null;
  const first = results[0];
  if (!first || typeof first !== "object") return null;
  const washed = first as {
    aktueladresse?: { id?: string };
    adresse?: { id?: string };
  };
  const id = washed.aktueladresse?.id ?? washed.adresse?.id;
  if (!id) return null;
  const row = await dawaJson(`/adgangsadresser/${id}?struktur=mini`);
  return resultFromMini(row as MiniAddress);
}

export async function geocodeLabelsAt(lat: number, lng: number) {
  const params = new URLSearchParams({
    x: String(lng),
    y: String(lat),
    struktur: "mini",
  });
  const row = await dawaJson(`/adgangsadresser/reverse?${params}`);
  return labelsFromMini(row as MiniAddress);
}

export async function geocodeAddress(input: {
  address: string;
  postal_code?: string | null;
  city?: string | null;
}): Promise<GeocodeResult> {
  const query = queryOf(input);
  if (!query) throw new Error("Adressen mangler");

  const coords = (await searchAdgangsadresse(query)) ?? (await washAdgangsadresse(query));
  if (!coords) {
    throw new Error(`Kunne ikke finde koordinater for “${query}”. Tjek adressen.`);
  }
  return coords;
}

export async function geocodeAddressIfChanged(
  input: { address: string; postal_code?: string | null; city?: string | null },
  existing?: {
    address: string;
    postal_code: string | null;
    city: string;
    lat: number;
    lng: number;
  } | null,
): Promise<GeocodeResult> {
  if (
    existing &&
    existing.address === input.address &&
    (existing.postal_code ?? null) === (input.postal_code ?? null) &&
    existing.city === (input.city || "Aarhus") &&
    Number.isFinite(Number(existing.lat)) &&
    Number.isFinite(Number(existing.lng))
  ) {
    return { lat: Number(existing.lat), lng: Number(existing.lng), labels: [] };
  }
  return geocodeAddress(input);
}

export async function resolveAreaId(
  chosen: string | null,
  geo: GeocodeResult,
  areas: Pick<Area, "id" | "name" | "slug">[],
) {
  if (chosen) return chosen;
  const labels = geo.labels.length > 0 ? geo.labels : await geocodeLabelsAt(geo.lat, geo.lng);
  return matchAreaFromLabels(labels, areas);
}
