import { fromDatetimeLocal } from "@/lib/datetime";
import { hoursRowsFromValues, openingHourInputs } from "@/lib/admin/venue-json";
import type { ActivityKind, PublishStatus, WeeklySlot } from "@/lib/types";
import { WEEKDAYS } from "@/lib/types";

const KIND_ALIASES: Record<string, ActivityKind> = {
  event: "event",
  events: "event",
  begivenhed: "event",
  begivenheder: "event",
  aktivitet: "activity",
  activity: "activity",
  activities: "activity",
  oplevelse: "experience",
  oplevelser: "experience",
  experience: "experience",
  sight: "sight",
  sevaerdighed: "sight",
  seværdighed: "sight",
  sevaerdigheder: "sight",
  seværdigheder: "sight",
};

const STATUS_ALIASES: Record<string, PublishStatus> = {
  draft: "draft",
  kladde: "draft",
  published: "published",
  udgivet: "published",
  archived: "archived",
  arkiveret: "archived",
};

export const ACTIVITY_JSON_EXAMPLE = JSON.stringify(
  {
    _instructions:
      "Udfyld JSON til aarhuskalender.dk ud fra den eventtekst, flyer eller URL brugeren giver dig. Returnér KUN gyldig JSON — ingen markdown, ingen forklaring. Ét event = ét objekt. Flere forskellige events = et array af objekter. Behold nøglerne. Felter du ikke kender = null. Nøgler der starter med _ er hjælp til dig og skal IKKE med i svaret. Tid er altid Europe/Copenhagen som YYYY-MM-DDTHH:mm uden timezone, fx 2026-04-12T20:00. Én aktivitet med flere forestillinger/datoer = SAMME objekt og flere elementer i dates. Tom dates og tom weekdays hvis stedets åbningstider gælder. Flere steder = places med dates/weekdays pr. sted.",
    _fields: {
      name: "Titel, fx NorthSide eller Quizaften på Café Smagløs. Påkrævet.",
      slug: "Ignoreres. URL-slug laves automatisk fra name og låses ved udgivelse.",
      excerpt: "Kort teaser på 1-2 sætninger til kortet. Påkrævet.",
      body: "Længere brødtekst. null hvis ukendt.",
      cover_image_url: "Direkte https-URL til coverbillede. Påkrævet.",
      status: "draft | published | archived. Brug draft hvis usikker.",
      kinds:
        'Array med ét eller flere: event (dato/billet), activity (ting at lave), experience (oplevelse), sight (seværdighed). Typisk ["event"].',
      categories: "Array af kategorinavne, fx Musik, Sport, Teater, Familie. [] hvis usikker.",
      venue:
        "Stedets navn eller slug som det findes i kalenderen. Ét sted: sæt venue her. Flere steder: brug places. Opretter ikke et nyt sted.",
      meeting_point: "Mødested på stedet, fx indgang A. null hvis unødvendigt.",
      price_amount: "Pris i DKK som tal, uden kr. null hvis ukendt. 0 hvis gratis.",
      ticket_url: "Link til billet. null hvis ingen.",
      website: "Link til eventets side hvis det ikke er stedets website. null hvis ingen.",
      featured: "true kun hvis det skal fremhæves. Ellers false.",
      hero: "true kun hvis det skal på forsiden som hero. Ellers false.",
      seo_title: "Valgfri SEO-titel. null = brug name.",
      seo_description: "Valgfri SEO-beskrivelse. null = brug excerpt.",
      dates:
        "Konkrete forestillinger på venue (ét sted). [] hvis weekdays eller stedets åbningstider gælder. Ved flere steder: dates inde i places.",
      weekdays:
        "Hver uge på venue, fx quiz hver fredag. Ved flere steder: weekdays inde i places.",
      places:
        "Flere steder. Array af { venue, price_amount, ticket_url, website, note, meeting_point, dates, weekdays }. Tom dates+weekdays = stedets åbningstider. null hvis ét sted (brug venue).",
    },
    _dates_example: [
      {
        starts_at: "2026-04-12T20:00",
        ends_at: "2026-04-12T22:00",
        label: "Premiere",
      },
      {
        starts_at: "2026-04-13T20:00",
        ends_at: "2026-04-13T22:00",
        label: null,
      },
    ],
    _opening_hours_example: {
      monday: { opens: "10:00", closes: "17:00" },
      tuesday: { opens: "10:00", closes: "17:00" },
      wednesday: { opens: "10:00", closes: "17:00" },
      thursday: { opens: "10:00", closes: "17:00" },
      friday: { opens: "10:00", closes: "17:00" },
      saturday: { opens: "10:00", closes: "16:00" },
      sunday: { closed: true },
    },
    _weekdays_example: [
      { weekday: "friday", starts: "20:00", ends: null },
      { weekday: "sunday", starts: "15:00", ends: null },
    ],
    _places_example: [
      {
        venue: "Padel House",
        price_amount: 120,
        ticket_url: null,
        website: null,
        note: "4 baner",
        meeting_point: null,
        dates: [],
        weekdays: [],
      },
    ],
    name: null,
    slug: null,
    excerpt: null,
    body: null,
    cover_image_url: null,
    status: "draft",
    kinds: ["event"],
    categories: [],
    venue: null,
    meeting_point: null,
    price_amount: null,
    ticket_url: null,
    website: null,
    featured: false,
    hero: false,
    seo_title: null,
    seo_description: null,
    dates: [
      {
        starts_at: "2026-04-12T20:00",
        ends_at: "2026-04-12T22:00",
        label: null,
      },
    ],
    weekdays: null,
    places: null,
  },
  null,
  2,
);

function keyOf(value: string) {
  return value.toLowerCase().replace(/[^a-z0-9æøå]+/gi, "");
}

function asText(value: unknown): string | null {
  if (value == null) return null;
  if (typeof value === "boolean") return value ? "true" : "false";
  if (typeof value === "number" && Number.isFinite(value)) return String(value);
  if (typeof value === "string") {
    const trimmed = value.trim();
    return trimmed.length > 0 ? trimmed : null;
  }
  return null;
}

function asBool(value: unknown) {
  if (value === true || value === "true" || value === "on" || value === 1) return true;
  if (typeof value === "string") {
    const key = value.trim().toLowerCase();
    return key === "ja" || key === "yes";
  }
  return false;
}

function asStringList(value: unknown) {
  if (Array.isArray(value)) {
    return value.map((item) => asText(item)).filter((item): item is string => Boolean(item));
  }
  const text = asText(value);
  if (!text) return [];
  return text.split(/[,;]/).map((item) => item.trim()).filter(Boolean);
}

function parseKind(value: string): ActivityKind | null {
  return KIND_ALIASES[keyOf(value)] ?? null;
}

function parseWhen(value: unknown) {
  const text = asText(value);
  if (!text) return null;
  if (/^\d{4}-\d{2}-\d{2}$/.test(text)) {
    return fromDatetimeLocal(`${text}T00:00`);
  }
  if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(text)) {
    return fromDatetimeLocal(text.slice(0, 16));
  }
  if (/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}/.test(text)) {
    return fromDatetimeLocal(text.replace(" ", "T").slice(0, 16));
  }
  const date = new Date(text);
  if (Number.isNaN(date.getTime())) return null;
  return date.toISOString();
}

function parseVenue(value: unknown) {
  const text = asText(value);
  if (text) return text;
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const row = value as Record<string, unknown>;
  return asText(row.name) ?? asText(row.slug) ?? asText(row.title);
}

function parseDates(source: Record<string, unknown>) {
  const raw = source.dates ?? source.occurrences ?? source.showtimes ?? source.forestillinger;
  const fromList = Array.isArray(raw)
    ? raw.flatMap((item) => {
        if (typeof item === "string") {
          const starts = parseWhen(item);
          return starts
            ? [{ starts_at: starts, ends_at: null as string | null, label: null as string | null, sold_out: false }]
            : [];
        }
        if (!item || typeof item !== "object" || Array.isArray(item)) return [];
        const row = item as Record<string, unknown>;
        const starts = parseWhen(row.starts_at ?? row.startsAt ?? row.start ?? row.dato);
        if (!starts) return [];
        return [
          {
            starts_at: starts,
            ends_at: parseWhen(row.ends_at ?? row.endsAt ?? row.end),
            label: asText(row.label ?? row.title ?? row.navn),
            sold_out: false,
          },
        ];
      })
    : [];
  if (fromList.length > 0) return fromList;

  const starts = parseWhen(source.starts_at ?? source.startsAt ?? source.start);
  if (!starts) return [];
  return [
    {
      starts_at: starts,
      ends_at: parseWhen(source.ends_at ?? source.endsAt ?? source.end),
      label: asText(source.date_label ?? source.label),
      sold_out: false,
    },
  ];
}

function toClock(value: unknown) {
  if (typeof value !== "string" && typeof value !== "number") return null;
  const match = String(value).trim().match(/^(\d{1,2}):(\d{2})/);
  if (!match) return null;
  return `${match[1].padStart(2, "0")}:${match[2]}`;
}

function weekdayOf(value: unknown) {
  if (typeof value === "number" && Number.isInteger(value) && value >= 0 && value <= 6) {
    return value;
  }
  const text = asText(value);
  if (!text) return null;
  if (/^[0-6]$/.test(text)) return Number(text);
  const key = keyOf(text);
  return WEEKDAYS.find((day) => keyOf(day.key) === key || keyOf(day.label) === key)?.weekday ?? null;
}

function slotFromUnknown(value: unknown): WeeklySlot | null {
  if (typeof value === "number" || typeof value === "string") {
    const weekday = weekdayOf(value);
    return weekday == null ? null : { weekday, starts: null, ends: null };
  }
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const row = value as Record<string, unknown>;
  const weekday = weekdayOf(row.weekday ?? row.day ?? row.dag);
  if (weekday == null) return null;
  return {
    weekday,
    starts: toClock(row.starts ?? row.start ?? row.opens),
    ends: toClock(row.ends ?? row.end ?? row.closes),
  };
}

function parseWeekdays(source: Record<string, unknown>) {
  const raw = source.weekdays ?? source.weekly ?? source.hver_uge ?? source.ugedage;
  const byDay = new Map<number, WeeklySlot>();

  function add(slot: WeeklySlot | null) {
    if (!slot) return;
    byDay.set(slot.weekday, slot);
  }

  if (Array.isArray(raw)) {
    for (const item of raw) add(slotFromUnknown(item));
  } else if (typeof raw === "string" || typeof raw === "number") {
    add(slotFromUnknown(raw));
  } else if (raw && typeof raw === "object") {
    for (const [key, value] of Object.entries(raw as Record<string, unknown>)) {
      const weekday = weekdayOf(key);
      if (weekday == null) continue;
      if (value === false || value == null) continue;
      if (value === true) {
        add({ weekday, starts: null, ends: null });
        continue;
      }
      if (value && typeof value === "object" && !Array.isArray(value)) {
        const row = value as Record<string, unknown>;
        add({
          weekday,
          starts: toClock(row.starts ?? row.start ?? row.opens),
          ends: toClock(row.ends ?? row.end ?? row.closes),
        });
        continue;
      }
      add({ weekday, starts: toClock(value), ends: null });
    }
  }

  return [...byDay.values()].sort((a, b) => a.weekday - b.weekday);
}

function parseAmount(value: unknown) {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  const text = asText(value);
  if (text && Number.isFinite(Number(text))) return Number(text);
  return null;
}

export type ActivityPlaceImport = {
  venue: string;
  price_amount: number | null;
  is_free: boolean;
  price_from: boolean;
  ticket_url: string | null;
  website: string | null;
  note: string | null;
  meeting_point: string | null;
  dates: ReturnType<typeof parseDates>;
  weekdays: WeeklySlot[];
};

function parsePlaces(source: Record<string, unknown>): ActivityPlaceImport[] {
  const raw = source.places ?? source.steder;
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  return raw.flatMap((item) => {
    if (typeof item === "string") {
      const venue = asText(item);
      if (!venue || seen.has(keyOf(venue))) return [];
      seen.add(keyOf(venue));
      return [
        {
          venue,
          price_amount: null,
          is_free: false,
          price_from: false,
          ticket_url: null,
          website: null,
          note: null,
          meeting_point: null,
          dates: [],
          weekdays: [],
        },
      ];
    }
    if (!item || typeof item !== "object" || Array.isArray(item)) return [];
    const row = item as Record<string, unknown>;
    const venue = parseVenue(row.venue ?? row.sted ?? row.name) ?? asText(row.venue_name);
    if (!venue || seen.has(keyOf(venue))) return [];
    seen.add(keyOf(venue));
    const free = asBool(row.is_free ?? row.gratis ?? row.free);
    const amount = parseAmount(row.price_amount ?? row.price);
    return [
      {
        venue,
        price_amount: free ? 0 : amount,
        is_free: free,
        price_from: asBool(row.price_from ?? row.fra),
        ticket_url: asText(row.ticket_url ?? row.tickets ?? row.billet),
        website: asText(row.website ?? row.url ?? row.hjemmeside),
        note: asText(row.note ?? row.notes ?? row.bemærkning),
        meeting_point: asText(row.meeting_point ?? row.meetingPoint ?? row.modested),
        dates: parseDates(row),
        weekdays: parseWeekdays(row),
      },
    ];
  });
}

export function unwrapActivityItems(items: Record<string, unknown>[]) {
  if (items.length !== 1) return items;

  const first = items[0];
  for (const key of ["events", "activities", "items", "data"]) {
    const nested = first[key];
    if (!Array.isArray(nested) || nested.length === 0) continue;
    return nested.map((item, index) => {
      if (!item || typeof item !== "object" || Array.isArray(item)) {
        throw new Error(`Element ${index + 1} er ikke et objekt`);
      }
      return item as Record<string, unknown>;
    });
  }

  return items;
}

export type ActivityImport = {
  name: string;
  slug: string | null;
  excerpt: string;
  body: string | null;
  cover_image_url: string;
  status: PublishStatus;
  kinds: ActivityKind[];
  categories: string[];
  venue: string | null;
  meeting_point: string | null;
  price_amount: number | null;
  is_free: boolean;
  price_from: boolean;
  ticket_url: string | null;
  website: string | null;
  featured: boolean;
  hero: boolean;
  seo_title: string | null;
  seo_description: string | null;
  hours: ReturnType<typeof hoursRowsFromValues>;
  dates: ReturnType<typeof parseDates>;
  weekdays: WeeklySlot[];
  places: ActivityPlaceImport[];
};

export function activityImportFromObject(source: Record<string, unknown>): ActivityImport {
  const kinds = asStringList(source.kinds ?? source.kind ?? source.types)
    .map(parseKind)
    .filter((item): item is ActivityKind => Boolean(item));
  const uniqueKinds = [...new Set(kinds)];
  const statusKey = keyOf(asText(source.status) ?? "draft");
  const price = source.price_amount ?? source.price;
  const free = asBool(source.is_free ?? source.gratis ?? source.free);
  const priceAmount =
    typeof price === "number" && Number.isFinite(price)
      ? price
      : asText(price) && Number.isFinite(Number(asText(price)))
        ? Number(asText(price))
        : null;

  return {
    name: asText(source.name ?? source.title ?? source.titel ?? source.navn) ?? "",
    slug: asText(source.slug),
    excerpt: asText(source.excerpt ?? source.teaser ?? source.short) ?? "",
    body: asText(source.body ?? source.description ?? source.beskrivelse),
    cover_image_url: asText(source.cover_image_url ?? source.image ?? source.cover) ?? "",
    status: STATUS_ALIASES[statusKey] ?? "draft",
    kinds: uniqueKinds.length > 0 ? uniqueKinds : [],
    categories: asStringList(source.categories ?? source.category ?? source.kategorier),
    venue: parseVenue(source.venue ?? source.sted ?? source.venue_name),
    meeting_point: asText(source.meeting_point ?? source.meetingPoint ?? source.modested),
    price_amount: free ? 0 : priceAmount,
    is_free: free || priceAmount === 0,
    price_from: asBool(source.price_from ?? source.fra),
    ticket_url: asText(source.ticket_url ?? source.tickets ?? source.billet),
    website: asText(source.website ?? source.url ?? source.hjemmeside),
    featured: asBool(source.featured ?? source.fremhaevet),
    hero: asBool(source.hero),
    seo_title: asText(source.seo_title),
    seo_description: asText(source.seo_description),
    hours: hoursRowsFromValues(openingHourInputs(source)),
    dates: parseDates(source),
    weekdays: parseWeekdays(source),
    places: parsePlaces(source),
  };
}

export const DATES_JSON_EXAMPLE = JSON.stringify(
  {
    _instructions:
      "Udfyld JSON til datoer på en eksisterende aktivitet i aarhuskalender.dk. Returnér KUN gyldig JSON — ingen markdown, ingen forklaring. Ét array af forestillinger, eller ét objekt med dates. Tid er altid Europe/Copenhagen som YYYY-MM-DDTHH:mm uden timezone, fx 2026-04-12T20:00. starts_at påkrævet. ends_at og label er valgfrie. Nøgler der starter med _ skal IKKE med i svaret.",
    _fields: {
      starts_at: "Starttid, fx 2026-04-12T20:00. Påkrævet.",
      ends_at: "Sluttid, fx 2026-04-12T22:00. null hvis ukendt.",
      label: "Valgfri mærkat, fx Premiere eller Matiné. null hvis ingen.",
    },
    dates: [
      {
        starts_at: "2026-04-12T20:00",
        ends_at: "2026-04-12T22:00",
        label: null,
      },
    ],
  },
  null,
  2,
);

export function occurrenceRowsFromItems(items: Record<string, unknown>[]) {
  const rows = items.flatMap((item) => parseDates(item));
  if (rows.length === 0) {
    throw new Error("Ingen gyldige datoer i JSON. Hver dato skal have starts_at.");
  }
  return rows;
}

function onOff(value: boolean) {
  return value ? "on" : "";
}

export function activityValuesFromObject(source: Record<string, unknown>) {
  const item = unwrapActivityItems([source])[0];
  const parsed = activityImportFromObject(item);
  return {
    name: parsed.name,
    slug: parsed.slug ?? "",
    excerpt: parsed.excerpt,
    body: parsed.body ?? "",
    cover_image_url: parsed.cover_image_url,
    status: parsed.status,
    meeting_point: parsed.meeting_point ?? "",
    price_amount: parsed.price_amount == null ? "" : String(parsed.price_amount),
    ticket_url: parsed.ticket_url ?? "",
    website: parsed.website ?? "",
    seo_title: parsed.seo_title ?? "",
    seo_description: parsed.seo_description ?? "",
    is_free: onOff(parsed.is_free),
    price_from: onOff(parsed.price_from),
    featured: onOff(parsed.featured),
    hero: onOff(parsed.hero),
    ...openingHourInputs(item),
    ...Object.fromEntries(
      parsed.weekdays.flatMap((slot) => [
        [`weekly_${slot.weekday}`, "on"],
        [`weekly_${slot.weekday}_starts`, slot.starts ?? ""],
        [`weekly_${slot.weekday}_ends`, slot.ends ?? ""],
      ]),
    ),
  };
}
