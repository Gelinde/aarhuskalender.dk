export type SeoSection = {
  title: string;
  text: string;
};

export function displayItemCount(count: number) {
  if (count < 10) return 10;
  if (count > 100) return 100;
  return count;
}

export function fillCount(value: string, count: number) {
  return value.replace(/\[COUNT\]/gi, String(count));
}

export function replaceCount(value: string, count: number) {
  return fillCount(value, displayItemCount(count));
}

export function parseSeoSections(raw: string | null | undefined): SeoSection[] {
  if (!raw?.trim()) return [];

  try {
    const parsed = JSON.parse(raw) as unknown;
    if (Array.isArray(parsed)) {
      return parsed.flatMap((item) => {
        if (!item || typeof item !== "object") return [];
        const title = "title" in item && typeof item.title === "string" ? item.title.trim() : "";
        const text = "text" in item && typeof item.text === "string" ? item.text.trim() : "";
        if (!title && !text) return [];
        return [{ title, text }];
      });
    }
  } catch {
    // Older category pages stored a single block of text.
  }

  return [{ title: "", text: raw.trim() }];
}

export function stringifySeoSections(raw: string | null | undefined) {
  const sections = parseSeoSections(raw);
  return sections.length > 0 ? JSON.stringify(sections) : null;
}

export function completeSeoSections(raw: string | null | undefined) {
  return parseSeoSections(raw).filter((section) => section.title && section.text);
}

export function takeSeoSections(sections: unknown, count = 3) {
  const parsed = Array.isArray(sections)
    ? parseSeoSections(JSON.stringify(sections))
    : parseSeoSections(typeof sections === "string" ? sections : null);
  const clean = parsed.filter((section) => section.title && section.text).slice(0, count);
  return clean.length > 0 ? JSON.stringify(clean) : null;
}

export function categoryPageGaps(page?: {
  title?: string | null;
  description?: string | null;
  seo_title?: string | null;
  seo_description?: string | null;
  body?: string | null;
} | null) {
  return {
    title: !page?.title?.trim(),
    description: !page?.description?.trim(),
    seo: !page?.seo_title?.trim() || !page?.seo_description?.trim(),
    sections: completeSeoSections(page?.body).length < 3,
  };
}
