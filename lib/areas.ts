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
