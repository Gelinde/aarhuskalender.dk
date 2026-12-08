export function parseJsonItems(raw: string) {
  const trimmed = raw.trim();
  const fenced = trimmed.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  const parsed = JSON.parse(fenced ? fenced[1] : trimmed) as unknown;
  const items = Array.isArray(parsed) ? parsed : [parsed];
  if (items.length === 0) throw new Error("JSON-arrayet er tomt");

  return items.map((item, index) => {
    if (!item || typeof item !== "object" || Array.isArray(item)) {
      throw new Error(`Element ${index + 1} er ikke et objekt`);
    }
    return item as Record<string, unknown>;
  });
}

export function parseJsonObject(raw: string) {
  return parseJsonItems(raw)[0];
}

export function fillFormFields(form: HTMLFormElement, values: Record<string, string>) {
  let count = 0;

  for (const [name, value] of Object.entries(values)) {
    const field = form.elements.namedItem(name);
    if (field instanceof RadioNodeList || field == null) continue;

    if (field instanceof HTMLInputElement) {
      if (field.type === "checkbox" || field.type === "radio") {
        field.checked = value === "on";
      } else {
        field.value = value;
      }
      count += 1;
      continue;
    }

    if (field instanceof HTMLTextAreaElement || field instanceof HTMLSelectElement) {
      field.value = value;
      count += 1;
    }
  }

  return count;
}
