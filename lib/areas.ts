import { slugify } from "@/lib/slug";
import type { Area } from "@/lib/types";

export function areaOptions(areas: Pick<Area, "id" | "name">[]) {
  return [
    { value: "", label: "Vælg område" },
    ...areas.map((area) => ({ value: area.id, label: area.name })),
  ];
}

export function matchAreaId(
  value: string | null | undefined,
  areas: Pick<Area, "id" | "name" | "slug">[],
) {
  if (!value) return null;
  const key = slugify(value);
  return (
    areas.find((area) => area.slug === key)?.id ??
    areas.find((area) => slugify(area.name) === key)?.id ??
    areas.find((area) => area.name.toLowerCase() === value.trim().toLowerCase())?.id ??
    null
  );
}

const AREA_ALIASES: Record<string, string> = {
  "aarhus c": "Midtbyen",
  "århus c": "Midtbyen",
};

function areaLabelCandidates(labels: string[]) {
  const seen = new Set<string>();
  const candidates = [];
  for (const label of labels) {
    const trimmed = label.trim();
    if (!trimmed) continue;
    const alias = AREA_ALIASES[trimmed.toLowerCase()];
    const stripped = trimmed.replace(/\s+[a-zæøå]$/i, "").trim();
    for (const value of [trimmed, alias, stripped === trimmed ? null : stripped]) {
      if (!value || seen.has(value)) continue;
      seen.add(value);
      candidates.push(value);
    }
  }
  return candidates;
}

export function matchAreaFromLabels(
  labels: string[],
  areas: Pick<Area, "id" | "name" | "slug">[],
) {
  for (const label of areaLabelCandidates(labels)) {
    const id = matchAreaId(label, areas);
    if (id) return id;
  }
  return null;
}
