import { google } from "@ai-sdk/google";
import { createGateway, generateText, isStepCount } from "ai";
import { z } from "zod";
import type { ActivityKind } from "@/lib/types";

const MODEL = "google/gemini-3.8-flash";

function gatewayModel() {
  const apiKey = process.env.VERCEL_AI_GATEWAY || process.env.AI_GATEWAY_API_KEY;
  if (!apiKey) {
    throw new Error("VERCEL_AI_GATEWAY mangler");
  }
  return createGateway({ apiKey })(MODEL);
}
const MAX_ACTIVITIES = 3;
const MAX_DATES = 40;

const jsonObjectSchema = z.record(z.string(), z.unknown());

const discoverSchema = z.object({
  summary: z.string().catch(""),
  activities: z.array(jsonObjectSchema).catch([]),
});

const refreshSchema = z.object({
  summary: z.string().catch(""),
  updates: z
    .array(
      z.object({
        id: z.string(),
        dates: z.array(jsonObjectSchema).catch([]),
      }),
    )
    .catch([]),
});

export type VenueScanResult = z.infer<typeof discoverSchema>;
export type CalendarRefreshResult = z.infer<typeof refreshSchema>;

type VenueInfo = { name: string; address: string; website: string | null };
type SourceInfo = { name: string; url: string; notes: string | null };
type ExistingActivity = {
  id: string;
  name: string;
  status: string;
  dates: { starts_at: string; label: string | null }[];
};

function parseJsonObject(text: string) {
  const fenced = text.trim().match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  const raw = fenced ? fenced[1] : text.trim();
  const start = raw.indexOf("{");
  const end = raw.lastIndexOf("}");
  if (start === -1 || end === -1) {
    throw new Error("Kalender-tjekket gav ikke et gyldigt svar. Prøv igen.");
  }
  return JSON.parse(raw.slice(start, end + 1)) as unknown;
}

function copenhagenToday() {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Europe/Copenhagen",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

function dateRows(item: Record<string, unknown>) {
  return Array.isArray(item.dates) ? item.dates : [];
}

function groupKey(item: Record<string, unknown>) {
  const kinds = Array.isArray(item.kinds) ? item.kinds.join(",") : "";
  const categories = Array.isArray(item.categories) ? item.categories.join(",") : "";
  return `${kinds}|${categories}`;
}

function collapseSeries(activities: Record<string, unknown>[], venueName: string) {
  if (activities.length <= 1) return activities;

  const groups = new Map<string, Record<string, unknown>[]>();
  for (const item of activities) {
    const key = groupKey(item);
    const list = groups.get(key) ?? [];
    list.push(item);
    groups.set(key, list);
  }

  const collapsed: Record<string, unknown>[] = [];
  for (const group of groups.values()) {
    const singleDates = group.every((item) => dateRows(item).length <= 1);
    if (!singleDates || group.length < 3) {
      collapsed.push(
        ...group.slice(0, MAX_ACTIVITIES).map((item) => ({
          ...item,
          dates: dateRows(item).slice(0, MAX_DATES),
        })),
      );
      continue;
    }

    const first = group[0];
    const categories = Array.isArray(first.categories) ? first.categories : [];
    const category = typeof categories[0] === "string" ? categories[0] : null;
    const dates = group
      .flatMap((item) => {
        const name = typeof item.name === "string" ? item.name : null;
        return dateRows(item).map((row) => {
          if (row && typeof row === "object" && !Array.isArray(row)) {
            const date = row as Record<string, unknown>;
            return { ...date, label: date.label ?? name };
          }
          if (typeof row === "string") return { starts_at: row, label: name };
          return row;
        });
      })
      .slice(0, MAX_DATES);

    collapsed.push({
      ...first,
      name: category ? `${category} på ${venueName}` : `Det sker på ${venueName}`,
      dates,
    });
  }

  return collapsed.slice(0, MAX_ACTIVITIES);
}

function existingLines(existing: ExistingActivity[]) {
  if (existing.length === 0) return "(ingen aktiviteter)";
  return existing
    .map((activity) => {
      const dates =
        activity.dates.length > 0
          ? ` — ${activity.dates
              .slice(0, 12)
              .map((date) => (date.label ? `${date.starts_at} (${date.label})` : date.starts_at))
              .join(", ")}`
          : "";
      return `- ${activity.id} | ${activity.name} [${activity.status}]${dates}`;
    })
    .join("\n");
}

async function runGemini(instructions: string, prompt: string) {
  const { text } = await generateText({
    model: gatewayModel(),
    tools: {
      google_search: google.tools.googleSearch({}),
      url_context: google.tools.urlContext({}),
    },
    stopWhen: isStepCount(8),
    instructions,
    prompt,
  });
  return parseJsonObject(text);
}

const TONE = `Skriv dansk i vores tone: venlig, konkret, uden reklamesprog. Du-form.
Excerpt er 1-2 sætninger. Body er kort brødtekst hvis kilden giver nok, ellers null.
seo_title: ca. 50–60 tegn, konkret, med Aarhus og stedets navn hvis det passer. Ikke bare en kopi af name.
seo_description: ca. 140–160 tegn, 1–2 sætninger, du-form.
Tid er Europe/Copenhagen som YYYY-MM-DDTHH:mm uden timezone, fx 2026-04-12T21:00.
kinds er typisk ["event"]. categories er danske navne som Musik, Teater, Quiz, Familie — [] hvis usikker.
Medtag ikke cover_image, featured eller hero. status er altid draft.
Hop over afsluttede dates.`;

export async function discoverProgramsWithAi(input: {
  venue: VenueInfo;
  source: SourceInfo;
}): Promise<VenueScanResult> {
  const today = copenhagenToday();
  const parsed = discoverSchema.parse(
    await runGemini(
      `Du hjælper redaktørerne på aarhuskalender.dk.

Brug url_context på kildens URL. Brug google_search hvis siden er ufuldstændig.

Læs kalenderen og gruppér i FÅ faste tilbud — ikke én aktivitet pr. aften.
Forskellige tilbud = forskellige aktiviteter: quiz og livemusik er 2 aktiviteter.
Samme tilbud med mange aftener = 1 aktivitet med mange dates. Band/aften-titel i dates[].label.

Eksempel Café Smagløs: "Hør livemusik på Café Smagløs" med 8 dates, og "Tag til quizaften på Café Smagløs" med quiz-datoerne. Aldrig 8 koncert-aktiviteter.

Maks ${MAX_ACTIVITIES} aktiviteter og ${MAX_DATES} dates pr. aktivitet. I dag er ${today}.
${TONE}

Svar KUN med JSON:
{"summary":"...","activities":[{"name":"...","excerpt":"...","body":null,"seo_title":"...","seo_description":"...","kinds":["event"],"categories":["Musik"],"price_amount":null,"is_free":false,"price_from":false,"ticket_url":null,"website":null,"dates":[{"starts_at":"2026-04-12T21:00","ends_at":null,"label":"Anna Brøndsted"}]}]}`,
      `Sted: ${input.venue.name}
Adresse: ${input.venue.address}
Website: ${input.venue.website ?? "ukendt"}

Kilde: ${input.source.name}
URL: ${input.source.url}
${input.source.notes ? `Note: ${input.source.notes}` : ""}

Find kommende program på URL'en. Svar kun med JSON.`,
    ),
  );

  return {
    summary: parsed.summary,
    activities: collapseSeries(parsed.activities, input.venue.name),
  };
}

export async function refreshProgramDatesWithAi(input: {
  venue: VenueInfo;
  source: SourceInfo;
  programs: ExistingActivity[];
}): Promise<CalendarRefreshResult> {
  const today = copenhagenToday();
  const parsed = refreshSchema.parse(
    await runGemini(
      `Du hjælper redaktørerne på aarhuskalender.dk med at opdatere datoer.

Brug url_context på kildens URL.

Vi HAR allerede aktiviteterne. Du skal KUN finde nye, kommende datoer og lægge dem på den rigtige aktivitet via id.
Quiz-aftener på quiz-aktiviteten. Koncerter på livemusik-aktiviteten. Ignorér ting der ikke passer til nogen af programmerne.
Opret IKKE nye aktiviteter. Ændr ikke navn eller tekst.

I dag er ${today}. Maks ${MAX_DATES} dates pr. aktivitet.
Tid er Europe/Copenhagen som YYYY-MM-DDTHH:mm. Aftenens titel/band i dates[].label.

Svar KUN med JSON:
{"summary":"...","updates":[{"id":"uuid-fra-listen","dates":[{"starts_at":"2026-04-12T21:00","ends_at":null,"label":"Anna Brøndsted"}]}]}`,
      `Sted: ${input.venue.name}

Kilde: ${input.source.name}
URL: ${input.source.url}
${input.source.notes ? `Note: ${input.source.notes}` : ""}

Eksisterende programmer:
${existingLines(input.programs)}

Returnér kun nye dates pr. id. Svar kun med JSON.`,
    ),
  );

  const allowed = new Set(input.programs.map((program) => program.id));
  return {
    summary: parsed.summary,
    updates: parsed.updates
      .filter((update) => allowed.has(update.id))
      .map((update) => ({
        ...update,
        dates: update.dates.slice(0, MAX_DATES),
      })),
  };
}

export async function fillActivityWithAi(input: {
  venue: VenueInfo;
  source: SourceInfo;
  activity: { name: string; excerpt: string };
}): Promise<Record<string, unknown>> {
  const today = copenhagenToday();
  const parsed = jsonObjectSchema.parse(
    await runGemini(
      `Du hjælper redaktørerne på aarhuskalender.dk med at udfylde ÉN aktivitet ud fra en kalender-URL.

Brug url_context på URL'en.

Aktiviteten findes allerede: "${input.activity.name}". Behold det navn.
Hent kun det der hører til DETTE tilbud. Hvis URL'en også har quiz, og dette er livemusik, så kun koncerterne.

Mange aftener = dates-array. Band/aften-titel i dates[].label.
I dag er ${today}. Maks ${MAX_DATES} dates.
${TONE}

Svar KUN med ét JSON-objekt:
{"name":"${input.activity.name}","excerpt":"...","body":null,"seo_title":"...","seo_description":"...","kinds":["event"],"categories":[],"price_amount":null,"is_free":false,"price_from":false,"ticket_url":null,"website":null,"dates":[{"starts_at":"2026-04-12T21:00","ends_at":null,"label":null}]}`,
      `Sted: ${input.venue.name}
Adresse: ${input.venue.address}
Website: ${input.venue.website ?? "ukendt"}

Aktivitet: ${input.activity.name}
Nuværende uddrag: ${input.activity.excerpt || "(tom)"}

Kilde: ${input.source.name}
URL: ${input.source.url}
${input.source.notes ? `Note: ${input.source.notes}` : ""}

Udfyld aktiviteten. Svar kun med JSON.`,
    ),
  );

  return {
    ...parsed,
    name: input.activity.name,
    dates: dateRows(parsed).slice(0, MAX_DATES),
  };
}

export type EnrichMissing = "description" | "seo" | "category" | "kind";

export async function enrichActivityWithAi(input: {
  activity: { name: string; excerpt: string; website: string | null };
  venue: VenueInfo | null;
  source: SourceInfo | null;
  missing: EnrichMissing[];
}): Promise<Record<string, unknown>> {
  const wants = input.missing.join(", ");
  const parsed = jsonObjectSchema.parse(
    await runGemini(
      `Du hjælper redaktørerne på aarhuskalender.dk med at BERIGE en eksisterende aktivitet.

Udfyld KUN det der mangler: ${wants}. Alt andet skal være null eller [].
Behold navnet "${input.activity.name}". Opdigt ikke.
Aldrig cover_image, featured, hero, dates, opening_hours eller venue.

Brug google_search. Hvis der er en URL, brug url_context på den.
${TONE}

excerpt er 1–2 sætninger. body er kort brødtekst. kinds er en eller flere af event, activity, experience, sight.
categories er danske navne som Musik, Teater, Quiz, Familie.

Svar KUN med JSON:
{"excerpt":null,"body":null,"seo_title":null,"seo_description":null,"categories":[],"kinds":[]}`,
      `Aktivitet: ${input.activity.name}
Uddrag: ${input.activity.excerpt || "(tom)"}
Website: ${input.activity.website ?? "ukendt"}
${input.venue ? `Sted: ${input.venue.name}\nAdresse: ${input.venue.address}\nSted-website: ${input.venue.website ?? "ukendt"}` : "Sted: ukendt"}
${input.source ? `Kalender: ${input.source.name}\nURL: ${input.source.url}${input.source.notes ? `\nNote: ${input.source.notes}` : ""}` : ""}

Mangler: ${wants}. Svar kun med JSON.`,
    ),
  );

  return parsed;
}

const categoryPageSchema = z.object({
  title: z.string().nullable().catch(null),
  description: z.string().nullable().catch(null),
  seo_title: z.string().nullable().catch(null),
  seo_description: z.string().nullable().catch(null),
  sections: z
    .array(
      z.object({
        title: z.string().catch(""),
        text: z.string().catch(""),
      }),
    )
    .catch([]),
});

const enrichCategorySchema = z.object({
  pages: z
    .object({
      event: categoryPageSchema.optional(),
      activity: categoryPageSchema.optional(),
      experience: categoryPageSchema.optional(),
      sight: categoryPageSchema.optional(),
    })
    .catch({}),
});

export type CategoryHubGap = "title" | "description" | "seo" | "sections";

export async function enrichCategoryWithAi(input: {
  name: string;
  slug: string;
  hubs: { kind: ActivityKind; label: string; path: string; missing: CategoryHubGap[] }[];
}) {
  const hubs = input.hubs.filter((hub) => hub.missing.length > 0);
  if (hubs.length === 0) return { pages: {} };

  const parsed = enrichCategorySchema.parse(
    await runGemini(
      `Du hjælper redaktørerne på aarhuskalender.dk med at BERIGE en kategori-side.

Returnér et objekt under pages med nøglerne event, activity, experience og sight — én for HVER hub der mangler noget.
Hver hub SKAL have sit eget title, forskelligt fra de andre, med både kategorinavnet, hub-typen og Aarhus.
Udfyld KUN de felter der mangler. Opdigt ikke konkrete events eller steder.
${TONE}

title: konkret sidetitel, ca. 40–60 tegn, fx "Koncerter og live musik i Aarhus" til Events og "Musikaktiviteter i Aarhus" til Aktiviteter.
description: 1–2 sætninger til introen. Brug [COUNT] dér, hvor antallet af aktiviteter skal stå — skriv ALDRIG et konkret tal.
seo_title: ca. 50–60 tegn. seo_description: ca. 140–160 tegn, du-form. [COUNT] er tilladt.
sections: PRÆCIS 3 afsnit. Hvert afsnit SKAL have title (h2) og text (2–4 sætninger). Brug [COUNT] hvis det passer. Ingen markdown. Ikke 1, ikke 2, ikke 4.

Svar KUN med JSON:
{"pages":{"event":{"title":"...","description":"...","seo_title":"...","seo_description":"...","sections":[{"title":"...","text":"..."},{"title":"...","text":"..."},{"title":"...","text":"..."}]},"activity":{"title":"...","description":"...","seo_title":"...","seo_description":"...","sections":[{"title":"...","text":"..."},{"title":"...","text":"..."},{"title":"...","text":"..."}]},"experience":{"title":"...","description":"...","seo_title":"...","seo_description":"...","sections":[{"title":"...","text":"..."},{"title":"...","text":"..."},{"title":"...","text":"..."}]},"sight":{"title":"...","description":"...","seo_title":"...","seo_description":"...","sections":[{"title":"...","text":"..."},{"title":"...","text":"..."},{"title":"...","text":"..."}]}}}`,
      `Kategori: ${input.name}
Slug: ${input.slug}

Hubs der mangler indhold:
${hubs
  .map((hub) => `- ${hub.kind} (${hub.label}, ${hub.path}): mangler ${hub.missing.join(", ")}`)
  .join("\n")}

Returnér pages.${hubs.map((hub) => hub.kind).join(", pages.")} med title og præcis 3 sections på hver. Svar kun med JSON.`,
    ),
  );

  return parsed;
}

const venueFromUrlSchema = z.object({
  name: z.string(),
  address: z.string(),
  postal_code: z.string().nullable().catch(null),
  city: z.string().catch("Aarhus"),
  district: z.string().nullable().catch(null),
  website: z.string().nullable().catch(null),
  phone: z.string().nullable().catch(null),
  opening_hours: z.unknown().optional(),
});

export type VenueFromUrl = z.infer<typeof venueFromUrlSchema>;

const fromUrlSchema = z.object({
  summary: z.string().catch(""),
  source_name: z.string().catch(""),
  venue: venueFromUrlSchema,
  activities: z.array(jsonObjectSchema).catch([]),
});

const HOURS_JSON = `"opening_hours":{"monday":{"opens":"11:00","closes":"23:00"},"tuesday":{"opens":"11:00","closes":"23:00"},"wednesday":{"opens":"11:00","closes":"23:00"},"thursday":{"opens":"11:00","closes":"23:00"},"friday":{"opens":"11:00","closes":"00:00"},"saturday":{"opens":"11:00","closes":"00:00"},"sunday":{"closed":true}}`;

function unwrapVenue(raw: unknown) {
  if (raw && typeof raw === "object" && "venue" in raw) {
    return (raw as { venue: unknown }).venue;
  }
  return raw;
}

export async function createVenueFromUrlWithAi(url: string): Promise<VenueFromUrl> {
  const parsed = venueFromUrlSchema.parse(
    unwrapVenue(
      await runGemini(
        `Du hjælper redaktørerne på aarhuskalender.dk med at oprette et sted ud fra ét link.

Brug url_context på URL'en. Brug google_search til at finde officielt navn, adresse i Aarhus og telefon.

Stedet SKAL have name og address. city er Aarhus medmindre det tydeligt er en forstad.
website er stedets forside. Hvis URL'en er forsiden, brug den.
district er kvarteret i Aarhus hvis du kender det, ellers null.
Hent åbningstider hvis de står på siden eller i søgning. Lukket dag = {"closed":true}. Ukendte tider = null.
Opret IKKE aktiviteter, program eller events. Kun stedets stamdata.

Svar KUN med JSON:
{"name":"Café Smagløs","address":"Klostergade 32","postal_code":"8000","city":"Aarhus","district":"Latinerkvarteret","website":"https://smaglos.com","phone":null,${HOURS_JSON}}`,
        `URL: ${url}

Find stedet. Svar kun med JSON.`,
      ),
    ),
  );

  return parsed;
}

export async function createFromUrlWithAi(url: string, extra?: string | null) {
  const today = copenhagenToday();
  const note = extra?.trim() ? extra.trim().slice(0, 2000) : "";
  const parsed = fromUrlSchema.parse(
    await runGemini(
      `Du hjælper redaktørerne på aarhuskalender.dk med at OPRETTE en aktivitetskladde ud fra ét link.

Dette er IKKE et kalender-tjek. Du skal ikke lede efter nye datoer til et eksisterende program. Du skal oprette nyt indhold.

Brug url_context på URL'en. Brug google_search til at finde stedets officielle navn og adresse i Aarhus.

Stedet SKAL have name og address. city er Aarhus medmindre det tydeligt er en forstad. website er stedets forside, ikke event-linket, hvis du kan se forskel.

Opret typisk PRÆCIS 1 aktivitet. Flere kun hvis redaktøren eksplicit beder om det.
Hvis redaktøren har givet ekstra info, er det din vigtigste instruktion: opret det de beskriver, med siden som kilde.
Dates hvis de findes. Tomt array [] er OK — opret aktiviteten alligevel. En side med almindelige åbningstider er ikke en kalender.
Hvis det er hver fredag/søndag (quiz, fredagsbar, lignende), brug weekdays — ikke dates og ikke opening_hours. weekday er monday–sunday eller 0–6 (mandag=0). starts/ends er HH:mm eller null.
Maks ${note ? 1 : MAX_ACTIVITIES} aktiviteter og ${MAX_DATES} dates pr. aktivitet. I dag er ${today}.
${TONE}

Svar KUN med JSON:
{"summary":"...","venue":{"name":"Café Smagløs","address":"Klostergade 32","postal_code":"8000","city":"Aarhus","district":"Latinerkvarteret","website":"https://smaglos.com","phone":null,"opening_hours":null},"activities":[{"name":"Tag til quizaften på Café Smagløs","excerpt":"...","body":null,"seo_title":"...","seo_description":"...","kinds":["event"],"categories":["Quiz"],"price_amount":null,"is_free":false,"price_from":false,"ticket_url":null,"website":null,"dates":[],"weekdays":[{"weekday":"friday","starts":"20:00","ends":null}]}]}`,
      `URL: ${url}${note ? `\n\nEkstra info fra redaktøren (følg den):\n${note}` : ""}

Opret aktiviteten. Svar kun med JSON.`,
    ),
  );

  return {
    summary: parsed.summary,
    source_name: parsed.source_name,
    venue: parsed.venue,
    activities: parsed.activities.slice(0, note ? 1 : MAX_ACTIVITIES),
  };
}

const createFromPromptSchema = z.object({
  name: z.string(),
  excerpt: z.string(),
  body: z.string().nullable().catch(null),
  seo_title: z.string().nullable().catch(null),
  seo_description: z.string().nullable().catch(null),
  kinds: z.array(z.string()).catch([]),
  categories: z.array(z.string()).catch([]),
  price_amount: z.union([z.number(), z.string(), z.null()]).catch(null),
  is_free: z.boolean().catch(false),
  price_from: z.boolean().catch(false),
  ticket_url: z.string().nullable().catch(null),
  website: z.string().nullable().catch(null),
  weekdays: z.array(z.unknown()).catch([]),
});

export async function createActivityFromPromptWithAi(input: {
  prompt: string;
  venues: { name: string; address: string; tags: string[] }[];
}) {
  const prompt = input.prompt.trim().slice(0, 2000);
  if (!prompt) throw new Error("Skriv hvad aktiviteten skal handle om");

  const venueLines =
    input.venues.length > 0
      ? input.venues
          .map(
            (venue, index) =>
              `${index + 1}. ${venue.name} — ${venue.address}${
                venue.tags.length > 0 ? ` [${venue.tags.join(", ")}]` : ""
              }`,
          )
          .join("\n")
      : "(ingen steder valgt)";

  const parsed = createFromPromptSchema.parse(
    await runGemini(
      `Du hjælper redaktørerne på aarhuskalender.dk med at OPRETTE en aktivitetskladde ud fra en redaktørinstruktion.

Der er INTET kilde-link. Brug kun redaktørens tekst og listen af valgte steder.
OPDIGT ALDRIG steder. Brug KUN stedernes navne fra listen hvis du nævner dem i teksten.
Opret PRÆCIS 1 aktivitet. status er draft. Medtag ikke cover_image, featured, hero, dates, opening_hours eller venue/places — stederne tilknyttes i systemet.

${TONE}

kinds er en eller flere af event, activity, experience, sight. Til denne type redaktionelle guider er ["activity"] eller ["experience"] typisk.
categories er danske navne som Spil, Bar, Familie — [] hvis usikker.
weekdays kun hvis redaktøren eksplicit siger noget gentages hver uge; ellers [].

Svar KUN med JSON:
{"name":"...","excerpt":"...","body":"...","seo_title":"...","seo_description":"...","kinds":["activity"],"categories":[],"price_amount":null,"is_free":false,"price_from":false,"ticket_url":null,"website":null,"weekdays":[]}`,
      `Instruktion fra redaktøren:
${prompt}

Valgte steder (brug kun disse):
${venueLines}

Skriv aktiviteten. Svar kun med JSON.`,
    ),
  );

  return parsed;
}

const enrichVenueTagsSchema = z.object({
  tags: z.array(z.string()).catch([]),
});

export async function enrichVenueTagsWithAi(input: {
  name: string;
  address: string;
  website: string | null;
  existing: string[];
  vocabulary: string[];
}) {
  const parsed = enrichVenueTagsSchema.parse(
    await runGemini(
      `Du hjælper redaktørerne på aarhuskalender.dk med at TAGGE et sted ud fra dets tilbud.

OPDIGT ALDRIG et tag. Et tag må KUN medtages hvis kilden eksplicit bekræfter tilbuddet — på stedets website (url_context) eller i et søgeresultat du har læst. Gæt ikke ud fra at det er en bar, pub, café eller lignende. Har de ikke skrevet karaoke, quiz, dart, bordfodbold, live musik eller udeservering, så må du IKKE tilføje det.

Tags er interne, korte danske mærkater for bekræftede tilbud. Ikke stedets navn, ikke bydelen, ikke "bar" eller "sted". Ikke konkrete eventtitler eller datoer.

Hvis der er en website-URL: brug url_context på den. Læs menuer, events, faciliteter og faste tilbud.
Brug google_search som supplement, især hvis URL mangler. Brug kun det du faktisk læser.

Foretræk tags fra den eksisterende ordliste når betydningen er den samme OG tilbuddet er bekræftet (karaoke, ikke Karaoke-aften).
Returnér KUN nye, bekræftede tags. Gentag ikke tags stedet allerede har. Maks 8. I tvivl = udelad. Ingen bekræftede tilbud = tom array.

Svar KUN med JSON:
{"tags":["karaoke","quiz"]}`,
      `Sted: ${input.name}
Adresse: ${input.address}
Website: ${input.website ?? "ukendt"}
Har allerede: ${input.existing.length > 0 ? input.existing.join(", ") : "(ingen)"}
Ordlist: ${input.vocabulary.length > 0 ? input.vocabulary.join(", ") : "(tom)"}

Find KUN bekræftede tilbud. Opdigt ingenting. Svar kun med JSON.`,
    ),
  );

  return parsed.tags;
}
