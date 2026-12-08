const TIME_ZONE = "Europe/Copenhagen";

function tzParts(utc: number) {
  const formatter = new Intl.DateTimeFormat("en-US", {
    timeZone: TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  });

  const values: Record<string, string> = {};
  for (const part of formatter.formatToParts(new Date(utc))) {
    if (part.type !== "literal") values[part.type] = part.value;
  }

  return {
    year: Number(values.year),
    month: Number(values.month),
    day: Number(values.day),
    hour: Number(values.hour),
    minute: Number(values.minute),
  };
}

export function fromDatetimeLocal(value: string) {
  const [date, time] = value.split("T");
  if (!date || !time) return null;

  const [year, month, day] = date.split("-").map(Number);
  const [hour, minute] = time.split(":").map(Number);
  const wanted = Date.UTC(year, month - 1, day, hour, minute);

  let utc = wanted;
  for (let i = 0; i < 3; i += 1) {
    const parts = tzParts(utc);
    const asLocal = Date.UTC(parts.year, parts.month - 1, parts.day, parts.hour, parts.minute);
    const diff = wanted - asLocal;
    utc += diff;
    if (diff === 0) break;
  }

  return new Date(utc).toISOString();
}

export function toDatetimeLocal(iso: string) {
  const parts = tzParts(new Date(iso).getTime());
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${parts.year}-${pad(parts.month)}-${pad(parts.day)}T${pad(parts.hour)}:${pad(parts.minute)}`;
}
