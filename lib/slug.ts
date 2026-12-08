export const RESERVED_PUBLIC_SLUGS = new Set([
  "admin",
  "spisebordet",
  "login",
  "kalender",
  "udforsk",
  "events",
  "aktiviteter",
  "oplevelser",
  "sevaerdigheder",
  "mad-og-drikke",
  "om-os",
]);

export function slugify(value: string) {
  return value
    .toLowerCase()
    .replace(/æ/g, "ae")
    .replace(/ø/g, "oe")
    .replace(/å/g, "aa")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}
