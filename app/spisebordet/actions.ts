"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { sourceValuesFromObject } from "@/lib/admin/source-json";
import { normalizeSourceUrl } from "@/lib/admin/source-url";
import { hoursRowsFromValues, venueValuesFromObject } from "@/lib/admin/venue-json";
import { parseVenueTags, uniqueTagNames } from "@/lib/admin/venue-tags";
import {
  activityImportFromObject,
  occurrenceRowsFromItems,
  unwrapActivityItems,
  type ActivityImport,
} from "@/lib/admin/activity-json";
import {
  getActivity,
  getCategory,
  getSource,
  getVenue,
  listActivityCategoryIds,
  listActivityVenues,
  listCategories,
  listVenueActivitySummaries,
  listVenueSources,
  listVenueTags,
  listVenues,
} from "@/lib/admin/queries";
import {
  createFromUrlWithAi,
  createVenueFromUrlWithAi,
  createActivityFromPromptWithAi,
  discoverProgramsWithAi,
  enrichActivityWithAi,
  enrichCategoryWithAi,
  enrichVenueTagsWithAi,
  fillActivityWithAi,
  refreshProgramDatesWithAi,
} from "@/lib/admin/venue-scan";
import { fromDatetimeLocal } from "@/lib/datetime";
import { optionalHttpUrl, parseHttpUrl, requireHttpsUrl } from "@/lib/http-url";
import { categoryPageGaps, stringifySeoSections, takeSeoSections } from "@/lib/public/category-copy";
import { KIND_HUBS } from "@/lib/public/hubs";
import { assertRateLimit, rateLimitOk } from "@/lib/rate-limit";
import { RESERVED_PUBLIC_SLUGS, slugify } from "@/lib/slug";
import { createAdminClient } from "@/lib/db/admin";
import { ACTIVITY_KINDS, WEEKDAYS, type ActivityKind, type Category, type PublishStatus, type SubmissionStatus } from "@/lib/types";

function text(formData: FormData, key: string) {
  for (const value of formData.getAll(key)) {
    if (typeof value === "string" && value.trim()) return value.trim();
  }
  return "";
}

function optionalText(formData: FormData, key: string) {
  const value = text(formData, key);
  return value.length > 0 ? value : null;
}

function number(formData: FormData, key: string) {
  const value = text(formData, key);
  if (!value) return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

function checkbox(formData: FormData, key: string) {
  return formData.get(key) === "on";
}

function list(formData: FormData, key: string) {
  return formData
    .getAll(key)
    .filter((value): value is string => typeof value === "string" && value.length > 0);
}

function coverImageUrl(value: string, required: boolean) {
  if (!value) {
    if (required) throw new Error("Cover-billede er påkrævet");
    return "";
  }
  return requireHttpsUrl(value, "Cover-billede skal være et https-link");
}

async function assertAiRateLimit(cost = 1) {
  if (cost <= 1) {
    await assertRateLimit("admin-ai", 20, 10 * 60 * 1000);
    return;
  }
  const ok = await rateLimitOk("admin-ai", 20, 10 * 60 * 1000, cost);
  if (!ok) {
    throw new Error(
      "For mange AI-oprettelser lige nu. Vent et øjeblik, eller opret færre ad gangen.",
    );
  }
}

async function uniqueSlug(
  table: "activities" | "restaurants" | "venues" | "areas",
  base: string,
  exceptId?: string,
  taken?: Set<string>,
) {
  const supabase = await createAdminClient();
  let slug = base || "item";
  let n = 2;

  while (true) {
    if (!taken?.has(slug) && !RESERVED_PUBLIC_SLUGS.has(slug)) {
      const { data } = await supabase.from(table).select("id").eq("slug", slug).maybeSingle();
      if (!data || data.id === exceptId) {
        taken?.add(slug);
        return slug;
      }
    }
    slug = `${base}-${n}`;
    n += 1;
  }
}

async function slugFromName(
  table: "activities" | "restaurants" | "venues" | "areas",
  name: string,
  id?: string | null,
  lockedSlug?: string | null,
) {
  if (lockedSlug) return lockedSlug;
  return uniqueSlug(table, slugify(name) || "item", id ?? undefined);
}

async function resolveVenueTagIds(names: string[]) {
  const unique = uniqueTagNames(names);
  const ids = new Map<string, string>();
  if (unique.length === 0) return ids;

  const supabase = await createAdminClient();
  const rows = unique.map((name) => ({ name, slug: slugify(name) }));
  const { error: upsertError } = await supabase
    .from("venue_tags")
    .upsert(rows, { onConflict: "slug", ignoreDuplicates: true });
  if (upsertError) throw new Error(upsertError.message);

  const { data, error } = await supabase
    .from("venue_tags")
    .select("id, slug")
    .in(
      "slug",
      rows.map((row) => row.slug),
    );
  if (error) throw new Error(error.message);
  for (const tag of data ?? []) ids.set(tag.slug, tag.id);
  return ids;
}

async function replaceVenueTags(venueId: string, names: string[]) {
  const supabase = await createAdminClient();
  const { error: deleteError } = await supabase.from("venue_tag_links").delete().eq("venue_id", venueId);
  if (deleteError) throw new Error(deleteError.message);

  const unique = uniqueTagNames(names);
  if (unique.length === 0) return;

  const ids = await resolveVenueTagIds(unique);
  const links = unique.flatMap((name) => {
    const tagId = ids.get(slugify(name));
    return tagId ? [{ venue_id: venueId, tag_id: tagId }] : [];
  });
  if (links.length === 0) return;

  const { error } = await supabase.from("venue_tag_links").insert(links);
  if (error) throw new Error(error.message);
}

function hoursPayload(formData: FormData): {
  weekday: number;
  opens: string | null;
  closes: string | null;
  is_closed: boolean;
}[] {
  const rows: {
    weekday: number;
    opens: string | null;
    closes: string | null;
    is_closed: boolean;
  }[] = [];
  for (const day of WEEKDAYS) {
    const closed = checkbox(formData, `hours_${day.weekday}_closed`);
    const opens = optionalText(formData, `hours_${day.weekday}_opens`);
    const closes = optionalText(formData, `hours_${day.weekday}_closes`);
    if (closed) {
      rows.push({ weekday: day.weekday, opens: null, closes: null, is_closed: true });
    } else if (opens && closes) {
      rows.push({ weekday: day.weekday, opens, closes, is_closed: false });
    }
  }
  return rows;
}

function entryText(value: FormDataEntryValue | undefined) {
  return typeof value === "string" && value.trim() ? value.trim() : null;
}

function entryNumber(value: FormDataEntryValue | undefined) {
  const text = entryText(value);
  if (!text) return null;
  const parsed = Number(text);
  return Number.isFinite(parsed) ? parsed : null;
}

function placesPayload(formData: FormData) {
  const venueIds = formData.getAll("place_venue_id");
  const sources = formData.getAll("place_source_id");
  const meetings = formData.getAll("place_meeting_point");
  const prices = formData.getAll("place_price_amount");
  const tickets = formData.getAll("place_ticket_url");
  const websites = formData.getAll("place_website");
  const notes = formData.getAll("place_note");
  const seen = new Set<string>();
  let sort_order = 0;

  return venueIds.flatMap((value, index) => {
    const venue_id = entryText(value);
    if (!venue_id || seen.has(venue_id)) return [];
    seen.add(venue_id);
    const row = {
      venue_id,
      source_id: entryText(sources[index]),
      meeting_point: entryText(meetings[index]),
      price_amount: entryNumber(prices[index]),
      is_free: false,
      price_from: false,
      ticket_url: optionalHttpUrl(
        entryText(tickets[index]),
        "Billet-link skal være et http- eller https-link",
      ),
      website: optionalHttpUrl(
        entryText(websites[index]),
        "Hjemmeside skal være et http- eller https-link",
      ),
      note: entryText(notes[index]),
      sort_order,
    };
    sort_order += 1;
    return [row];
  });
}

function placeWeekdaysPayload(formData: FormData, activityId: string) {
  const venueIds = formData.getAll("place_venue_id");
  const seen = new Set<string>();
  return venueIds.flatMap((value, index) => {
    const venue_id = entryText(value);
    if (!venue_id || seen.has(venue_id)) return [];
    seen.add(venue_id);
    return WEEKDAYS.flatMap((day) => {
      if (!checkbox(formData, `place_${index}_weekly_${day.weekday}`)) return [];
      return [
        {
          activity_id: activityId,
          venue_id,
          weekday: day.weekday,
          starts: optionalText(formData, `place_${index}_weekly_${day.weekday}_starts`),
          ends: optionalText(formData, `place_${index}_weekly_${day.weekday}_ends`),
        },
      ];
    });
  });
}

function placeOccurrencesPayload(formData: FormData, activityId: string) {
  const venueIds = formData.getAll("occurrence_venue_id");
  const starts = formData.getAll("occurrence_starts_at");
  const ends = formData.getAll("occurrence_ends_at");
  const labels = formData.getAll("occurrence_label");
  return starts.flatMap((value, index) => {
    const start = typeof value === "string" ? value.trim() : "";
    const startsAt = start ? fromDatetimeLocal(start) : null;
    if (!startsAt) return [];
    const venue_id = entryText(venueIds[index]);
    if (!venue_id) return [];
    const end = typeof ends[index] === "string" ? ends[index].trim() : "";
    const label = typeof labels[index] === "string" ? labels[index].trim() : "";
    return [
      {
        activity_id: activityId,
        venue_id,
        starts_at: startsAt,
        ends_at: end ? fromDatetimeLocal(end) : null,
        label: label || null,
        sold_out: false,
      },
    ];
  });
}

function publishedAt(status: PublishStatus, existing?: string | null) {
  if (status !== "published") return existing ?? null;
  return existing ?? new Date().toISOString();
}

export async function saveVenue(id: string | null, formData: FormData) {
  const supabase = await createAdminClient();
  const name = text(formData, "name");
  const slug = await slugFromName("venues", name, id);
  const address = text(formData, "address");
  const postal_code = optionalText(formData, "postal_code");
  const city = text(formData, "city") || "Aarhus";

  if (!name || !address) {
    throw new Error("Sted mangler navn eller adresse");
  }

  let existing: { lat: number | null; lng: number | null } | null = null;
  if (id) {
    const { data } = await supabase.from("venues").select("lat, lng").eq("id", id).single();
    existing = data;
  }

  const payload = {
    name,
    slug,
    address,
    postal_code,
    city,
    lat: existing?.lat ?? null,
    lng: existing?.lng ?? null,
    area_id: optionalText(formData, "area_id"),
    website: optionalHttpUrl(optionalText(formData, "website"), "Hjemmeside skal være et http- eller https-link"),
    phone: optionalText(formData, "phone"),
  };

  if (id) {
    const { error } = await supabase.from("venues").update(payload).eq("id", id);
    if (error) throw new Error(error.message);
  } else {
    const { data, error } = await supabase.from("venues").insert(payload).select("id").single();
    if (error) throw new Error(error.message);
    id = data.id;
  }

  if (!id) throw new Error("Sted kunne ikke gemmes");

  await supabase.from("opening_hours").delete().eq("venue_id", id);
  const hours = hoursPayload(formData).map((row) => ({ ...row, venue_id: id }));
  if (hours.length > 0) {
    const { error } = await supabase.from("opening_hours").insert(hours);
    if (error) throw new Error(error.message);
  }

  await replaceVenueTags(id, list(formData, "tags"));

  revalidatePath("/spisebordet");
  revalidatePath("/spisebordet/venues");
  redirect(`/spisebordet/venues/${id}`);
}

export async function deleteVenue(formData: FormData) {
  const id = text(formData, "id");
  const supabase = await createAdminClient();
  const { error } = await supabase.from("venues").delete().eq("id", id);
  if (error) throw new Error(error.message);
  revalidatePath("/spisebordet");
  revalidatePath("/spisebordet/venues");
  redirect("/spisebordet/venues");
}

export async function importVenues(items: Record<string, unknown>[]) {
  if (items.length === 0) throw new Error("JSON-arrayet er tomt");

  const supabase = await createAdminClient();
  const taken = new Set<string>();
  const rows = [];

  for (const [index, item] of items.entries()) {
    const values = venueValuesFromObject(item);
    const name = values.name?.trim() ?? "";
    const address = values.address?.trim() ?? "";
    if (!name || !address) {
      throw new Error(`Sted ${index + 1} mangler navn eller adresse`);
    }

    rows.push({
      payload: {
        name,
        slug: await uniqueSlug("venues", slugify(name), undefined, taken),
        address,
        postal_code: values.postal_code?.trim() || null,
        city: values.city?.trim() || "Aarhus",
        lat: null,
        lng: null,
        area_id: null,
        website: parseHttpUrl(values.website),
        phone: values.phone?.trim() || null,
      },
      hours: hoursRowsFromValues(values),
      tags: parseVenueTags(item),
    });
  }

  const { data, error } = await supabase
    .from("venues")
    .insert(rows.map((row) => row.payload))
    .select("id, slug");
  if (error) throw new Error(error.message);
  if (!data || data.length !== rows.length) throw new Error("Stederne kunne ikke oprettes");

  const ids = new Map(data.map((venue) => [venue.slug, venue.id]));
  const hours = rows.flatMap((row) => {
    const venueId = ids.get(row.payload.slug);
    if (!venueId) return [];
    return row.hours.map((hour) => ({ venue_id: venueId, ...hour }));
  });
  if (hours.length > 0) {
    const { error: hoursError } = await supabase.from("opening_hours").insert(hours);
    if (hoursError) throw new Error(hoursError.message);
  }

  const tagIds = await resolveVenueTagIds(rows.flatMap((row) => row.tags));
  const links = rows.flatMap((row) => {
    const venueId = ids.get(row.payload.slug);
    if (!venueId) return [];
    return uniqueTagNames(row.tags).flatMap((name) => {
      const tagId = tagIds.get(slugify(name));
      return tagId ? [{ venue_id: venueId, tag_id: tagId }] : [];
    });
  });
  if (links.length > 0) {
    const { error: tagsError } = await supabase.from("venue_tag_links").insert(links);
    if (tagsError) throw new Error(tagsError.message);
  }

  revalidatePath("/spisebordet");
  revalidatePath("/spisebordet/venues");
  return { count: data.length };
}

export async function enrichVenueTags(formData: FormData) {
  await assertAiRateLimit();
  const ids = formData
    .getAll("id")
    .filter((value): value is string => typeof value === "string" && value.length > 0);
  if (ids.length === 0) redirect("/spisebordet/venues");

  const vocabulary = (await listVenueTags()).map((tag) => tag.name);
  let lastError: Error | null = null;
  let any = false;

  for (const id of ids) {
    try {
      const added = await enrichOneVenueTags(id, vocabulary);
      vocabulary.push(...added);
      any = true;
    } catch (error) {
      lastError = error instanceof Error ? error : new Error("Ukendt fejl");
    }
  }
  if (!any && lastError) throw lastError;

  revalidatePath("/spisebordet");
  revalidatePath("/spisebordet/venues");
  redirect("/spisebordet/venues");
}

async function enrichOneVenueTags(venueId: string, vocabulary: string[]) {
  const venue = await getVenue(venueId);
  if (!venue) return [];

  const existing = (venue.tags ?? []).map((tag) => tag.name);
  const existingSlugs = new Set(existing.map((name) => slugify(name)));
  const tags = uniqueTagNames(
    await enrichVenueTagsWithAi({
      name: venue.name,
      address: venue.address,
      website: venue.website,
      existing,
      vocabulary,
    }),
  ).filter((name) => !existingSlugs.has(slugify(name)));
  if (tags.length === 0) return [];

  await replaceVenueTags(venueId, [...existing, ...tags]);
  return tags;
}

export async function saveActivity(id: string | null, formData: FormData) {
  const supabase = await createAdminClient();
  const name = text(formData, "name");
  const status = text(formData, "status") as PublishStatus;
  let current: { slug: string; published_at: string | null } | null = null;
  if (id) {
    const { data } = await supabase
      .from("activities")
      .select("slug, published_at")
      .eq("id", id)
      .single();
    current = data;
  }
  const slug = await slugFromName(
    "activities",
    name,
    id,
    current?.published_at ? current.slug : null,
  );
  const kinds = list(formData, "kinds").filter((value): value is ActivityKind =>
    ACTIVITY_KINDS.some((kind) => kind.value === value),
  );
  const places = placesPayload(formData);
  const first = places[0];
  const amounts = places
    .map((place) => place.price_amount)
    .filter((amount): amount is number => amount != null);
  const payload = {
    name,
    slug,
    status,
    excerpt: text(formData, "excerpt"),
    body: optionalText(formData, "body"),
    venue_id: first?.venue_id ?? null,
    source_id: first?.source_id ?? null,
    meeting_point: first?.meeting_point ?? null,
    price_amount: first?.price_amount ?? null,
    is_free: first?.price_amount === 0,
    price_from: amounts.length > 1 && new Set(amounts).size > 1,
    ticket_url: first?.ticket_url ?? null,
    website: first?.website ?? null,
    cover_image_url: coverImageUrl(text(formData, "cover_image_url"), status === "published"),
    featured: checkbox(formData, "featured"),
    hero: checkbox(formData, "hero"),
    seo_title: optionalText(formData, "seo_title"),
    seo_description: optionalText(formData, "seo_description"),
  };

  if (!payload.name || !payload.excerpt || kinds.length === 0) {
    throw new Error("Aktivitet mangler navn, uddrag eller type");
  }
  for (const place of places) {
    if (!place.source_id) continue;
    const source = await getSource(place.source_id);
    if (!source || source.venue_id !== place.venue_id) {
      place.source_id = null;
    }
  }
  payload.source_id = first?.source_id ?? null;

  let activityId = id;
  if (id) {
    const { error } = await supabase
      .from("activities")
      .update({ ...payload, published_at: publishedAt(status, current?.published_at) })
      .eq("id", id);
    if (error) throw new Error(error.message);
  } else {
    const { data, error } = await supabase
      .from("activities")
      .insert({ ...payload, published_at: publishedAt(status) })
      .select("id")
      .single();
    if (error) throw new Error(error.message);
    activityId = data.id;
  }

  if (!activityId) throw new Error("Aktiviteten kunne ikke gemmes");

  const categoryIds = list(formData, "category_ids");
  await supabase.from("activity_categories").delete().eq("activity_id", activityId);
  if (categoryIds.length > 0) {
    const { error } = await supabase.from("activity_categories").insert(
      categoryIds.map((category_id) => ({ activity_id: activityId, category_id })),
    );
    if (error) throw new Error(error.message);
  }

  await supabase.from("activity_kinds").delete().eq("activity_id", activityId);
  const { error: kindsError } = await supabase.from("activity_kinds").insert(
    kinds.map((kind) => ({ activity_id: activityId, kind })),
  );
  if (kindsError) throw new Error(kindsError.message);

  await supabase.from("activity_opening_hours").delete().eq("activity_id", activityId);

  await supabase.from("activity_weekdays").delete().eq("activity_id", activityId);
  const weekdays = placeWeekdaysPayload(formData, activityId);
  if (weekdays.length > 0) {
    const { error: weekdaysError } = await supabase.from("activity_weekdays").insert(weekdays);
    if (weekdaysError) throw new Error(weekdaysError.message);
  }

  await supabase.from("activity_venues").delete().eq("activity_id", activityId);
  if (places.length > 0) {
    const { error: placesError } = await supabase.from("activity_venues").insert(
      places.map((row) => ({ ...row, activity_id: activityId })),
    );
    if (placesError) throw new Error(placesError.message);
  }

  await supabase.from("activity_occurrences").delete().eq("activity_id", activityId);
  const occurrences = placeOccurrencesPayload(formData, activityId);
  if (occurrences.length > 0) {
    const { error: datesError } = await supabase.from("activity_occurrences").insert(occurrences);
    if (datesError) throw new Error(datesError.message);
  }

  revalidatePath("/spisebordet");
  revalidatePath("/spisebordet/activities");
  redirect(`/spisebordet/activities/${activityId}`);
}

export async function deleteActivity(formData: FormData) {
  const id = text(formData, "id");
  const next = text(formData, "next") || "/spisebordet/activities";
  const supabase = await createAdminClient();
  const { error } = await supabase.from("activities").delete().eq("id", id);
  if (error) throw new Error(error.message);
  revalidatePath("/spisebordet");
  revalidatePath("/spisebordet/activities");
  redirect(next.startsWith("/spisebordet/") ? next : "/spisebordet/activities");
}

export async function deleteActivities(formData: FormData) {
  const ids = formData
    .getAll("id")
    .filter((value): value is string => typeof value === "string" && value.length > 0);
  const next = text(formData, "next") || "/spisebordet/activities";
  const href = next.startsWith("/spisebordet/") ? next : "/spisebordet/activities";
  if (ids.length === 0) redirect(href);

  const supabase = await createAdminClient();
  const { error } = await supabase.from("activities").delete().in("id", ids);
  if (error) throw new Error(error.message);

  revalidatePath("/spisebordet");
  revalidatePath("/spisebordet/activities");
  redirect(href);
}

export async function enrichActivities(formData: FormData) {
  await assertAiRateLimit();
  const ids = formData
    .getAll("id")
    .filter((value): value is string => typeof value === "string" && value.length > 0);
  const next = text(formData, "next") || "/spisebordet/activities";
  const href = next.startsWith("/spisebordet/") ? next : "/spisebordet/activities";
  if (ids.length === 0) redirect(href);

  let lastError: Error | null = null;
  let any = false;
  for (const id of ids) {
    try {
      await enrichOneActivity(id);
      any = true;
    } catch (error) {
      lastError = error instanceof Error ? error : new Error("Ukendt fejl");
    }
  }
  if (!any && lastError) throw lastError;

  revalidatePath("/spisebordet");
  revalidatePath("/spisebordet/activities");
  redirect(href);
}

async function enrichOneActivity(activityId: string) {
  const activity = await getActivity(activityId);
  if (!activity) return;

  const [categoryIds, venue, source] = await Promise.all([
    listActivityCategoryIds(activityId),
    activity.venue_id ? getVenue(activity.venue_id) : Promise.resolve(null),
    activity.source_id ? getSource(activity.source_id) : Promise.resolve(null),
  ]);

  const missing = [
    ...(!activity.excerpt?.trim() || !activity.body?.trim() ? (["description"] as const) : []),
    ...(!activity.seo_title?.trim() || !activity.seo_description?.trim() ? (["seo"] as const) : []),
    ...(categoryIds.length === 0 ? (["category"] as const) : []),
    ...(activity.kinds.length === 0 ? (["kind"] as const) : []),
  ];
  if (missing.length === 0) return;

  const filled = await enrichActivityWithAi({
    activity: { name: activity.name, excerpt: activity.excerpt, website: activity.website },
    venue: venue
      ? { name: venue.name, address: venue.address, website: venue.website }
      : null,
    source: source ? { name: source.name, url: source.url, notes: source.notes } : null,
    missing: [...missing],
  });
  const parsed = activityImportFromObject(filled);
  const supabase = await createAdminClient();
  const update: Record<string, string | null> = {};

  if (missing.includes("description")) {
    if (!activity.excerpt?.trim() && parsed.excerpt) update.excerpt = parsed.excerpt;
    if (!activity.body?.trim() && parsed.body) update.body = parsed.body;
  }
  if (missing.includes("seo")) {
    if (!activity.seo_title?.trim() && parsed.seo_title) update.seo_title = parsed.seo_title;
    if (!activity.seo_description?.trim() && parsed.seo_description) {
      update.seo_description = parsed.seo_description;
    }
  }

  if (Object.keys(update).length > 0) {
    const { error } = await supabase.from("activities").update(update).eq("id", activityId);
    if (error) throw new Error(error.message);
  }

  if (missing.includes("category") && parsed.categories.length > 0) {
    const categories = await listCategories("activity");
    const categoryId = await activityCategoryResolver(categories);
    const ids = [...new Set(await Promise.all(parsed.categories.map((name) => categoryId(name))))];
    if (ids.length > 0) {
      const { error } = await supabase.from("activity_categories").insert(
        ids.map((category_id) => ({ activity_id: activityId, category_id })),
      );
      if (error) throw new Error(error.message);
    }
  }

  if (missing.includes("kind") && parsed.kinds.length > 0) {
    const { error } = await supabase.from("activity_kinds").insert(
      parsed.kinds.map((kind) => ({ activity_id: activityId, kind })),
    );
    if (error) throw new Error(error.message);
  }
}

async function activityCategoryResolver(categories: Category[]) {
  return async function categoryId(name: string) {
    const key = slugify(name);
    const existing =
      categories.find((category) => category.slug === key) ??
      categories.find((category) => slugify(category.name) === key);
    if (existing) return existing.id;

    const createdCategory = await createActivityCategory(name);
    categories.push(createdCategory);
    return createdCategory.id;
  };
}

async function insertActivityFromImport(
  parsed: ActivityImport,
  venueId: string | null,
  taken: Set<string>,
  categoryId: (name: string) => Promise<string>,
  sourceId?: string | null,
) {
  const supabase = await createAdminClient();
  const kinds = parsed.kinds.length > 0 ? parsed.kinds : (["event"] as ActivityKind[]);
  const slug = await uniqueSlug(
    "activities",
    slugify(parsed.name),
    undefined,
    taken,
  );
  const { data, error } = await supabase
    .from("activities")
    .insert({
      name: parsed.name,
      slug,
      status: parsed.status,
      excerpt: parsed.excerpt,
      body: parsed.body,
      venue_id: venueId,
      source_id: sourceId ?? null,
      meeting_point: parsed.meeting_point,
      price_amount: parsed.is_free ? 0 : parsed.price_amount,
      is_free: parsed.is_free || parsed.price_amount === 0,
      price_from: false,
      ticket_url: parseHttpUrl(parsed.ticket_url),
      website: parseHttpUrl(parsed.website),
      cover_image_url: parsed.cover_image_url
        ? requireHttpsUrl(parsed.cover_image_url, "cover_image_url skal være et https-link")
        : "",
      featured: parsed.featured,
      hero: parsed.hero,
      seo_title: parsed.seo_title,
      seo_description: parsed.seo_description,
      published_at: publishedAt(parsed.status),
    })
    .select("id")
    .single();
  if (error) throw new Error(error.message);

  const activityId = data.id as string;
  const { error: kindsError } = await supabase.from("activity_kinds").insert(
    kinds.map((kind) => ({ activity_id: activityId, kind })),
  );
  if (kindsError) throw new Error(kindsError.message);

  const categoryIds = [];
  for (const name of parsed.categories) {
    categoryIds.push(await categoryId(name));
  }
  if (categoryIds.length > 0) {
    const { error: categoriesError } = await supabase.from("activity_categories").insert(
      categoryIds.map((category_id) => ({ activity_id: activityId, category_id })),
    );
    if (categoriesError) throw new Error(categoriesError.message);
  }

  const { data: venueRows, error: placeVenueError } = await supabase
    .from("venues")
    .select("id, name, slug");
  if (placeVenueError) throw new Error(placeVenueError.message);
  const venueList = venueRows ?? [];

  function matchVenueRow(value: string) {
    const key = slugify(value);
    return (
      venueList.find((item) => item.slug === key) ??
      venueList.find((item) => slugify(item.name) === key) ??
      venueList.find((item) => item.name.toLowerCase() === value.trim().toLowerCase()) ??
      null
    );
  }

  const seen = new Set<string>();
  const offers = parsed.places.flatMap((place, index) => {
    const venue = matchVenueRow(place.venue);
    if (!venue || seen.has(venue.id)) return [];
    seen.add(venue.id);
    return [
      {
        activity_id: activityId,
        venue_id: venue.id,
        source_id: venue.id === venueId ? sourceId ?? null : null,
        meeting_point: place.meeting_point,
        price_amount: place.is_free ? 0 : place.price_amount,
        is_free: false,
        price_from: false,
        ticket_url: parseHttpUrl(place.ticket_url),
        website: parseHttpUrl(place.website),
        note: place.note,
        sort_order: index,
      },
    ];
  });
  if (offers.length === 0 && venueId) {
    offers.push({
      activity_id: activityId,
      venue_id: venueId,
      source_id: sourceId ?? null,
      meeting_point: parsed.meeting_point,
      price_amount: parsed.is_free ? 0 : parsed.price_amount,
      is_free: false,
      price_from: false,
      ticket_url: parseHttpUrl(parsed.ticket_url),
      website: parseHttpUrl(parsed.website),
      note: null,
      sort_order: 0,
    });
  }
  if (offers.length > 0) {
    const { error: placesError } = await supabase.from("activity_venues").insert(offers);
    if (placesError) throw new Error(placesError.message);
  }

  const dateRows = parsed.places.flatMap((place) => {
    const venue = matchVenueRow(place.venue);
    if (!venue) return [];
    return place.dates.map((occurrence) => ({
      activity_id: activityId,
      venue_id: venue.id,
      starts_at: occurrence.starts_at,
      ends_at: occurrence.ends_at,
      label: occurrence.label,
      sold_out: false,
    }));
  });
  if (dateRows.length === 0) {
    dateRows.push(
      ...parsed.dates.map((occurrence) => ({
        activity_id: activityId,
        venue_id: venueId,
        starts_at: occurrence.starts_at,
        ends_at: occurrence.ends_at,
        label: occurrence.label,
        sold_out: false,
      })),
    );
  }
  if (dateRows.length > 0) {
    const { error: datesError } = await supabase.from("activity_occurrences").insert(dateRows);
    if (datesError) throw new Error(datesError.message);
  }

  const weekdayRows = parsed.places.flatMap((place) => {
    const venue = matchVenueRow(place.venue);
    if (!venue) return [];
    return place.weekdays.map((slot) => ({ ...slot, activity_id: activityId, venue_id: venue.id }));
  });
  if (weekdayRows.length === 0) {
    weekdayRows.push(
      ...parsed.weekdays.map((slot) => ({ ...slot, activity_id: activityId, venue_id: venueId })),
    );
  }
  if (weekdayRows.length > 0) {
    const { error: weekdaysError } = await supabase.from("activity_weekdays").insert(weekdayRows);
    if (weekdaysError) throw new Error(weekdaysError.message);
  }

  return activityId;
}

export async function importActivities(items: Record<string, unknown>[]) {
  if (items.length === 0) throw new Error("JSON-arrayet er tomt");

  const supabase = await createAdminClient();
  const [{ data: venues, error: venueError }, { data: categoryRows, error: categoryError }] =
    await Promise.all([
      supabase.from("venues").select("id, name, slug"),
      supabase.from("categories").select("id, name, slug").eq("scope", "activity"),
    ]);
  if (venueError) throw new Error(venueError.message);
  if (categoryError) throw new Error(categoryError.message);

  const venueList = venues ?? [];
  const categories = [...(categoryRows ?? [])] as Category[];
  const taken = new Set<string>();
  const created: string[] = [];
  const categoryId = await activityCategoryResolver(categories);

  function matchVenue(value: string) {
    const key = slugify(value);
    return (
      venueList.find((venue) => venue.slug === key) ??
      venueList.find((venue) => slugify(venue.name) === key) ??
      venueList.find((venue) => venue.name.toLowerCase() === value.trim().toLowerCase()) ??
      null
    );
  }

  const rows = unwrapActivityItems(items);

  for (const [index, item] of rows.entries()) {
    const parsed = activityImportFromObject(item);
    if (!parsed.name || !parsed.excerpt || !parsed.cover_image_url || parsed.kinds.length === 0) {
      throw new Error(
        `Aktivitet ${index + 1} mangler navn, kort tekst, cover-billede eller type (kinds)`,
      );
    }
    if (!parseHttpUrl(parsed.cover_image_url)?.startsWith("https:")) {
      throw new Error(`Aktivitet ${index + 1} har ikke en gyldig cover_image_url (https-link)`);
    }

    const venueId = parsed.venue ? matchVenue(parsed.venue)?.id ?? null : null;
    if (parsed.venue && !venueId) {
      throw new Error(
        `Aktivitet ${index + 1}: stedet "${parsed.venue}" findes ikke. Opret stedet først, eller sæt venue til null.`,
      );
    }
    created.push(await insertActivityFromImport(parsed, venueId, taken, categoryId));
  }

  revalidatePath("/spisebordet");
  revalidatePath("/spisebordet/activities");
  return {
    count: created.length,
    href: created.length === 1 ? `/spisebordet/activities/${created[0]}` : "/spisebordet/activities",
  };
}

export async function scanVenueCalendar(venueId: string) {
  await assertAiRateLimit();
  const supabase = await createAdminClient();
  const [venue, sources, existing, categoryRows] = await Promise.all([
    getVenue(venueId),
    listVenueSources(venueId),
    listVenueActivitySummaries(venueId),
    supabase.from("categories").select("id, name, slug").eq("scope", "activity"),
  ]);
  if (!venue) throw new Error("Stedet findes ikke");
  if (sources.length === 0) {
    throw new Error("Tilføj mindst én kilde før du tjekker kalenderen");
  }
  if (categoryRows.error) throw new Error(categoryRows.error.message);

  const venueInfo = { name: venue.name, address: venue.address, website: venue.website };
  const categories = [...(categoryRows.data ?? [])] as Category[];
  const categoryId = await activityCategoryResolver(categories);
  const taken = new Set<string>();
  const created: string[] = [];
  const updated: string[] = [];

  for (const source of sources) {
    const sourceInfo = { name: source.name, url: source.url, notes: source.notes };
    const linked = existing.filter((activity) => activity.source_id === source.id);

    try {
      if (linked.length > 0) {
        const result = await refreshProgramDatesWithAi({
          venue: venueInfo,
          source: sourceInfo,
          programs: linked,
        });
        for (const update of result.updates) {
          const program = linked.find((item) => item.id === update.id);
          if (!program) continue;
          const dates = activityImportFromObject({ dates: update.dates }).dates;
          const added = await insertNewDates(
            program.id,
            dates,
            program.dates.map((date) => date.starts_at),
            venueId,
          );
          if (added > 0) updated.push(program.id);
        }
      } else {
        const result = await discoverProgramsWithAi({ venue: venueInfo, source: sourceInfo });
        for (const item of result.activities) {
          const parsed = asDraftImport(item);
          if (!parsed) continue;
          const match = existing.find(
            (activity) => activity.name.trim().toLowerCase() === parsed.name.trim().toLowerCase(),
          );
          if (match) {
            const added = await insertNewDates(
              match.id,
              parsed.dates,
              match.dates.map((date) => date.starts_at),
              venueId,
            );
            if (!match.source_id) {
              await supabase.from("activities").update({ source_id: source.id }).eq("id", match.id);
              await supabase
                .from("activity_venues")
                .update({ source_id: source.id })
                .eq("activity_id", match.id)
                .eq("venue_id", venueId)
                .is("source_id", null);
            }
            if (added > 0) updated.push(match.id);
            continue;
          }
          created.push(
            await insertActivityFromImport(parsed, venueId, taken, categoryId, source.id),
          );
        }
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : "Ukendt fejl";
      throw new Error(`Kalender-tjekket fejlede (${source.name}): ${message}`);
    }

    const { error: checkedError } = await supabase
      .from("sources")
      .update({ last_checked_at: new Date().toISOString() })
      .eq("id", source.id);
    if (checkedError) throw new Error(checkedError.message);
  }

  revalidatePath("/spisebordet");
  revalidatePath("/spisebordet/activities");
  revalidatePath(`/spisebordet/venues/${venueId}`);
  for (const id of [...created, ...updated]) {
    revalidatePath(`/spisebordet/activities/${id}`);
  }

  const touched = [...created, ...updated];
  if (touched.length === 0) {
    redirect(`/spisebordet/venues/${venueId}?scan=0`);
  }
  if (touched.length === 1) {
    redirect(`/spisebordet/activities/${touched[0]}`);
  }
  redirect(`/spisebordet/activities?status=draft&scan=${created.length}`);
}

export async function createVenueFromUrl(formData: FormData) {
  await assertAiRateLimit();
  const url = normalizeSourceUrl(text(formData, "url"));
  if (!url) throw new Error("Ugyldigt link");

  let venue;
  try {
    venue = await createVenueFromUrlWithAi(url);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Ukendt fejl";
    throw new Error(`Kunne ikke læse linket: ${message}`);
  }

  const venueId = await findOrCreateVenueFromAi(url, venue);

  revalidatePath("/spisebordet");
  revalidatePath("/spisebordet/venues");
  revalidatePath(`/spisebordet/venues/${venueId}`);
  redirect(`/spisebordet/venues/${venueId}`);
}

export async function createFromUrl(formData: FormData) {
  await assertAiRateLimit();
  const url = normalizeSourceUrl(text(formData, "url"));
  if (!url) throw new Error("Ugyldigt link");

  let parsed;
  try {
    parsed = await createFromUrlWithAi(url, optionalText(formData, "prompt"));
  } catch (error) {
    const message = error instanceof Error ? error.message : "Ukendt fejl";
    throw new Error(`Kunne ikke læse linket: ${message}`);
  }

  const venueId = await findOrCreateVenueFromAi(url, parsed.venue);

  const supabase = await createAdminClient();
  const { data: categoryRows, error: categoryError } = await supabase
    .from("categories")
    .select("id, name, slug")
    .eq("scope", "activity");
  if (categoryError) throw new Error(categoryError.message);

  const categoryId = await activityCategoryResolver([...(categoryRows ?? [])] as Category[]);
  const taken = new Set<string>();
  const created: string[] = [];

  for (const item of parsed.activities) {
    const draft = asCreateImport(item);
    if (!draft) continue;
    if (!draft.website) draft.website = url;
    created.push(await insertActivityFromImport(draft, venueId, taken, categoryId));
  }

  if (created.length === 0) {
    throw new Error("Kunne ikke oprette en aktivitet fra linket. Prøv med mere konkret ekstra info.");
  }

  revalidatePath("/spisebordet");
  revalidatePath("/spisebordet/activities");
  revalidatePath("/spisebordet/venues");
  revalidatePath(`/spisebordet/venues/${venueId}`);
  for (const id of created) {
    revalidatePath(`/spisebordet/activities/${id}`);
  }

  if (created.length === 1) {
    redirect(`/spisebordet/activities/${created[0]}`);
  }
  redirect(`/spisebordet/activities?status=draft&created=${created.length}`);
}

const MAX_PROMPT_ACTIVITIES = 10;

function promptsFromForm(formData: FormData) {
  return formData
    .getAll("prompt")
    .filter((value): value is string => typeof value === "string")
    .map((value) => value.trim().slice(0, 2000))
    .filter((value) => value.length > 0);
}

async function mapWithConcurrency<T, R>(
  items: T[],
  concurrency: number,
  run: (item: T) => Promise<R>,
) {
  const results = new Array<R>(items.length);
  let next = 0;

  async function worker() {
    while (next < items.length) {
      const index = next;
      next += 1;
      results[index] = await run(items[index]);
    }
  }

  const workers = Math.max(1, Math.min(concurrency, items.length));
  await Promise.all(Array.from({ length: workers }, () => worker()));
  return results;
}

export async function createFromPrompt(formData: FormData) {
  const prompts = promptsFromForm(formData);
  if (prompts.length === 0) throw new Error("Skriv hvad aktiviteten skal handle om");
  if (prompts.length > MAX_PROMPT_ACTIVITIES) {
    throw new Error("Højst 10 beskrivelser ad gangen");
  }

  await assertAiRateLimit(prompts.length);

  const venueIds = [...new Set(list(formData, "venue_id"))];
  const [allVenues, categories] = await Promise.all([
    listVenues(),
    listCategories("activity"),
  ]);
  const selected = venueIds.flatMap((id) => {
    const venue = allVenues.find((item) => item.id === id);
    if (!venue) return [];
    return [
      {
        id: venue.id,
        name: venue.name,
        address: venue.address,
        tags: (venue.tags ?? []).map((tag) => tag.name),
      },
    ];
  });
  const venueContext = selected.map((venue) => ({
    name: venue.name,
    address: venue.address,
    tags: venue.tags,
  }));
  const places = selected.map((venue) => ({ venue: venue.name }));

  const generated = await mapWithConcurrency(prompts, 3, async (prompt) => {
    try {
      const value = await createActivityFromPromptWithAi({
        prompt,
        venues: venueContext,
      });
      return { ok: true as const, value };
    } catch (error) {
      const message = error instanceof Error ? error.message : "Ukendt fejl";
      return { ok: false as const, error: message };
    }
  });

  const categoryId = await activityCategoryResolver(categories);
  const taken = new Set<string>();
  const created: string[] = [];
  const failures: string[] = [];

  for (const item of generated) {
    if (!item.ok) {
      failures.push(item.error);
      continue;
    }
    const draft = asCreateImport({
      ...item.value,
      status: "draft",
      places,
    });
    if (!draft) {
      failures.push("AI-svaret manglede titel eller kort tekst. Prøv igen.");
      continue;
    }
    try {
      created.push(
        await insertActivityFromImport(draft, selected[0]?.id ?? null, taken, categoryId),
      );
    } catch (error) {
      failures.push(error instanceof Error ? error.message : "Ukendt fejl");
    }
  }

  if (created.length === 0) {
    const detail = failures[0] ?? "Ukendt fejl";
    if (prompts.length === 1 && detail.startsWith("AI-svaret manglede")) {
      throw new Error(detail);
    }
    throw new Error(
      prompts.length === 1
        ? `Kunne ikke oprette aktiviteten: ${detail}`
        : `Kunne ikke oprette aktiviteterne: ${detail}`,
    );
  }

  revalidatePath("/spisebordet");
  revalidatePath("/spisebordet/activities");
  revalidatePath("/spisebordet/venues");
  for (const id of created) {
    revalidatePath(`/spisebordet/activities/${id}`);
  }

  if (created.length === 1 && failures.length === 0) {
    redirect(`/spisebordet/activities/${created[0]}`);
  }

  const query = new URLSearchParams({
    status: "draft",
    created: String(created.length),
    from: "prompts",
  });
  if (failures.length > 0) query.set("skipped", String(failures.length));
  redirect(`/spisebordet/activities?${query.toString()}`);
}

function websiteHost(value: string | null | undefined) {
  const normalized = value ? normalizeSourceUrl(value) : "";
  if (!normalized) return "";
  try {
    return new URL(normalized).hostname.replace(/^www\./i, "");
  } catch {
    return "";
  }
}

async function findOrCreateVenueFromAi(
  sourceUrl: string,
  venue: {
    name: string;
    address: string;
    postal_code: string | null;
    city: string;
    district: string | null;
    website: string | null;
    phone: string | null;
    opening_hours?: unknown;
  },
) {
  const supabase = await createAdminClient();
  const { data: venues, error: venueError } = await supabase
    .from("venues")
    .select("id, name, slug, website");
  if (venueError) throw new Error(venueError.message);

  const nameKey = slugify(venue.name);
  const hosts = new Set([websiteHost(sourceUrl), websiteHost(venue.website)].filter(Boolean));
  const match = (venues ?? []).find((row) => {
    if (row.slug === nameKey || slugify(row.name) === nameKey) return true;
    const rowHost = websiteHost(row.website);
    return Boolean(rowHost && hosts.has(rowHost));
  });
  if (match) return match.id;

  const values = venueValuesFromObject({
    name: venue.name,
    address: venue.address,
    postal_code: venue.postal_code,
    city: venue.city || "Aarhus",
    website: venue.website || sourceUrl,
    phone: venue.phone,
    opening_hours: venue.opening_hours ?? null,
  });
  if (!values.name || !values.address) {
    throw new Error("Kunne ikke finde stedets adresse. Opret stedet manuelt.");
  }

  const slug = await uniqueSlug("venues", slugify(values.name));
  const { data, error } = await supabase
    .from("venues")
    .insert({
      name: values.name,
      slug,
      address: values.address,
      postal_code: values.postal_code || null,
      city: values.city || "Aarhus",
      lat: null,
      lng: null,
      area_id: null,
      website: parseHttpUrl(values.website) || parseHttpUrl(sourceUrl),
      phone: values.phone || null,
    })
    .select("id")
    .single();
  if (error) throw new Error(error.message);

  const hours = hoursRowsFromValues(values).map((row) => ({ ...row, venue_id: data.id }));
  if (hours.length > 0) {
    const { error: hoursError } = await supabase.from("opening_hours").insert(hours);
    if (hoursError) throw new Error(hoursError.message);
  }

  return data.id as string;
}

export async function refreshActivityDates(activityId: string) {
  await assertAiRateLimit();
  const [activity, added] = await runActivityCalendar(activityId, "dates");
  revalidateActivity(activity, activityId);
  redirect(`/spisebordet/activities/${activityId}${added > 0 ? `?dates=${added}` : "?dates=0"}`);
}

export async function fillActivityFromSource(activityId: string) {
  await assertAiRateLimit();
  const [activity, added] = await runActivityCalendar(activityId, "fill");
  revalidateActivity(activity, activityId);
  redirect(`/spisebordet/activities/${activityId}${added > 0 ? `?dates=${added}` : ""}`);
}

function revalidateActivity(
  activity: { venue_id: string | null; status: PublishStatus },
  activityId: string,
) {
  revalidatePath("/spisebordet");
  revalidatePath("/spisebordet/activities");
  revalidatePath(`/spisebordet/activities/${activityId}`);
  if (activity.venue_id) revalidatePath(`/spisebordet/venues/${activity.venue_id}`);
}

function occurrenceKey(value: string) {
  return value.slice(0, 16);
}

function asCreateImport(item: Record<string, unknown>) {
  const parsed = activityImportFromObject(item);
  parsed.status = "draft";
  parsed.cover_image_url = "";
  parsed.featured = false;
  parsed.hero = false;
  if (parsed.kinds.length === 0) parsed.kinds = ["event"];
  if (!parsed.name || !parsed.excerpt) return null;
  return parsed;
}

function asDraftImport(item: Record<string, unknown>) {
  const parsed = activityImportFromObject(item);
  parsed.status = "draft";
  parsed.cover_image_url = "";
  parsed.featured = false;
  parsed.hero = false;
  if (parsed.kinds.length === 0) parsed.kinds = ["event"];
  if (!parsed.name || !parsed.excerpt || parsed.dates.length === 0) return null;
  return parsed;
}

async function insertNewDates(
  activityId: string,
  dates: ActivityImport["dates"],
  knownStarts: string[],
  venueId?: string | null,
) {
  const known = new Set(knownStarts.map(occurrenceKey));
  const rows = dates.filter((date) => !known.has(occurrenceKey(date.starts_at)));
  if (rows.length === 0) return 0;
  const supabase = await createAdminClient();
  const { error } = await supabase.from("activity_occurrences").insert(
    rows.map((occurrence) => ({
      activity_id: activityId,
      venue_id: venueId ?? null,
      starts_at: occurrence.starts_at,
      ends_at: occurrence.ends_at,
      label: occurrence.label,
      sold_out: false,
    })),
  );
  if (error) throw new Error(error.message);
  return rows.length;
}

async function runActivityCalendar(activityId: string, mode: "dates" | "fill") {
  const activity = await getActivity(activityId);
  if (!activity) throw new Error("Aktiviteten findes ikke");
  const offers = await listActivityVenues(activityId);
  const withSource = offers.filter((offer) => offer.source_id);
  if (withSource.length === 0) throw new Error("Vælg en kalender på et sted først");

  let added = 0;
  try {
    for (const offer of withSource) {
      const [venue, source, occurrences] = await Promise.all([
        getVenue(offer.venue_id),
        getSource(offer.source_id!),
        listOccurrencesForScan(activityId, offer.venue_id),
      ]);
      if (!venue) continue;
      if (!source || source.venue_id !== venue.id) continue;

      const venueInfo = { name: venue.name, address: venue.address, website: venue.website };
      const sourceInfo = { name: source.name, url: source.url, notes: source.notes };

      if (mode === "fill" && offer === withSource[0]) {
        const filled = await fillActivityWithAi({
          venue: venueInfo,
          source: sourceInfo,
          activity: { name: activity.name, excerpt: activity.excerpt },
        });
        const parsed = activityImportFromObject(filled);
        const supabase = await createAdminClient();
        const { error } = await supabase
          .from("activities")
          .update({
            excerpt: parsed.excerpt || activity.excerpt,
            body: parsed.body ?? activity.body,
            seo_title: parsed.seo_title,
            seo_description: parsed.seo_description,
          })
          .eq("id", activityId);
        if (error) throw new Error(error.message);
        await supabase
          .from("activity_venues")
          .update({
            price_amount: parsed.is_free ? 0 : parsed.price_amount,
            ticket_url: parseHttpUrl(parsed.ticket_url),
            website: parseHttpUrl(parsed.website),
          })
          .eq("activity_id", activityId)
          .eq("venue_id", offer.venue_id);
        added += await insertNewDates(
          activityId,
          parsed.dates,
          occurrences.map((row) => row.starts_at),
          offer.venue_id,
        );
        await markSourceChecked(source.id);
        continue;
      }

      const result = await refreshProgramDatesWithAi({
        venue: venueInfo,
        source: sourceInfo,
        programs: [
          {
            id: activity.id,
            name: activity.name,
            status: activity.status,
            dates: occurrences,
          },
        ],
      });
      const dates = result.updates.flatMap(
        (update) => activityImportFromObject({ dates: update.dates }).dates,
      );
      added += await insertNewDates(
        activityId,
        dates,
        occurrences.map((row) => row.starts_at),
        offer.venue_id,
      );
      await markSourceChecked(source.id);
    }
    return [activity, added] as const;
  } catch (error) {
    const message = error instanceof Error ? error.message : "Ukendt fejl";
    throw new Error(`Kalender-tjekket fejlede: ${message}`);
  }
}

async function listOccurrencesForScan(activityId: string, venueId?: string | null) {
  const supabase = await createAdminClient();
  let query = supabase
    .from("activity_occurrences")
    .select("starts_at, label")
    .eq("activity_id", activityId)
    .order("starts_at");
  if (venueId) query = query.eq("venue_id", venueId);
  const { data, error } = await query;
  if (error) throw new Error(error.message);
  return (data ?? []) as { starts_at: string; label: string | null }[];
}

async function markSourceChecked(sourceId: string) {
  const supabase = await createAdminClient();
  const { error } = await supabase
    .from("sources")
    .update({ last_checked_at: new Date().toISOString() })
    .eq("id", sourceId);
  if (error) throw new Error(error.message);
}

export async function importOccurrences(
  activityId: string,
  items: Record<string, unknown>[],
) {
  const rows = occurrenceRowsFromItems(items);
  const supabase = await createAdminClient();
  const { error } = await supabase.from("activity_occurrences").insert(
    rows.map((occurrence) => ({
      activity_id: activityId,
      starts_at: occurrence.starts_at,
      ends_at: occurrence.ends_at,
      label: occurrence.label,
      sold_out: false,
    })),
  );
  if (error) throw new Error(error.message);

  revalidatePath(`/spisebordet/activities/${activityId}`);
  return { count: rows.length };
}

export async function addOccurrence(activityId: string, formData: FormData) {
  const starts = fromDatetimeLocal(text(formData, "starts_at"));
  const endsValue = text(formData, "ends_at");
  const ends = endsValue ? fromDatetimeLocal(endsValue) : null;
  if (!starts) throw new Error("Startdato mangler");

  const supabase = await createAdminClient();
  const { error } = await supabase.from("activity_occurrences").insert({
    activity_id: activityId,
    starts_at: starts,
    ends_at: ends,
    sold_out: false,
    label: optionalText(formData, "label"),
  });
  if (error) throw new Error(error.message);

  revalidatePath(`/spisebordet/activities/${activityId}`);
}

export async function deleteOccurrence(formData: FormData) {
  const id = text(formData, "id");
  const activityId = text(formData, "activity_id");
  const supabase = await createAdminClient();
  const { error } = await supabase.from("activity_occurrences").delete().eq("id", id);
  if (error) throw new Error(error.message);
  revalidatePath(`/spisebordet/activities/${activityId}`);
}

export async function saveRestaurant(id: string | null, formData: FormData) {
  const supabase = await createAdminClient();
  const name = text(formData, "name");
  const status = text(formData, "status") as PublishStatus;
  const address = text(formData, "address");
  const postal_code = optionalText(formData, "postal_code");
  const city = text(formData, "city") || "Aarhus";
  const excerpt = text(formData, "excerpt");
  const body = text(formData, "body");
  const cover_image_url = coverImageUrl(text(formData, "cover_image_url"), true);
  const rating = number(formData, "rating");

  if (!name || !excerpt || !body || !address || !cover_image_url || rating == null) {
    throw new Error("Restaurant mangler påkrævede felter");
  }

  let existing: {
    lat: number | null;
    lng: number | null;
    published_at: string | null;
    slug: string;
  } | null = null;
  if (id) {
    const { data } = await supabase
      .from("restaurants")
      .select("lat, lng, published_at, slug")
      .eq("id", id)
      .single();
    existing = data;
  }
  const slug = await slugFromName(
    "restaurants",
    name,
    id,
    existing?.published_at ? existing.slug : null,
  );

  const payload = {
    name,
    slug,
    status,
    excerpt,
    body,
    address,
    postal_code,
    city,
    lat: existing?.lat ?? null,
    lng: existing?.lng ?? null,
    area_id: optionalText(formData, "area_id"),
    venue_id: optionalText(formData, "venue_id"),
    rating,
    price_amount: number(formData, "price_amount"),
    price_level: number(formData, "price_level"),
    wolt: checkbox(formData, "wolt"),
    wolt_url: optionalHttpUrl(
      optionalText(formData, "wolt_url"),
      "Wolt-link skal være et http- eller https-link",
    ),
    visited_on: optionalText(formData, "visited_on"),
    cover_image_url,
    seo_title: optionalText(formData, "seo_title"),
    seo_description: optionalText(formData, "seo_description"),
  };

  let restaurantId = id;
  if (id) {
    const { error } = await supabase
      .from("restaurants")
      .update({ ...payload, published_at: publishedAt(status, existing?.published_at) })
      .eq("id", id);
    if (error) throw new Error(error.message);
  } else {
    const { data, error } = await supabase
      .from("restaurants")
      .insert({ ...payload, published_at: publishedAt(status) })
      .select("id")
      .single();
    if (error) throw new Error(error.message);
    restaurantId = data.id;
  }

  const cuisineIds = list(formData, "cuisine_ids");
  await supabase.from("restaurant_cuisines").delete().eq("restaurant_id", restaurantId);
  if (cuisineIds.length > 0) {
    const { error } = await supabase.from("restaurant_cuisines").insert(
      cuisineIds.map((category_id) => ({ restaurant_id: restaurantId, category_id })),
    );
    if (error) throw new Error(error.message);
  }

  revalidatePath("/spisebordet");
  revalidatePath("/spisebordet/restaurants");
  redirect(`/spisebordet/restaurants/${restaurantId}`);
}

export async function deleteRestaurant(formData: FormData) {
  const id = text(formData, "id");
  const supabase = await createAdminClient();
  const { error } = await supabase.from("restaurants").delete().eq("id", id);
  if (error) throw new Error(error.message);
  revalidatePath("/spisebordet");
  revalidatePath("/spisebordet/restaurants");
  redirect("/spisebordet/restaurants");
}

export async function saveCategory(formData: FormData) {
  const supabase = await createAdminClient();
  const name = text(formData, "name");
  const slug = slugify(name);
  const scope = text(formData, "scope");
  const { data, error } = await supabase
    .from("categories")
    .insert({
      name,
      slug,
      scope,
      sort_order: number(formData, "sort_order") ?? 0,
    })
    .select("id")
    .single();
  if (error) throw new Error(error.message);
  revalidateCategoryPaths();
  redirect(`/spisebordet/categories/${data.id}`);
}

export async function updateCategory(id: string, formData: FormData) {
  const supabase = await createAdminClient();
  const existing = await supabase.from("categories").select("*").eq("id", id).maybeSingle();
  if (existing.error) throw new Error(existing.error.message);
  if (!existing.data) throw new Error("Kategorien findes ikke");

  const category = existing.data as Category;
  const name = text(formData, "name");
  const slug = slugify(name);
  if (!name) throw new Error("Kategori mangler navn");

  const { data: taken, error: takenError } = await supabase
    .from("categories")
    .select("id")
    .eq("scope", category.scope)
    .eq("slug", slug)
    .maybeSingle();
  if (takenError) throw new Error(takenError.message);
  if (taken && taken.id !== id) throw new Error("Slug er optaget");

  const { error } = await supabase
    .from("categories")
    .update({
      name,
      slug,
      sort_order: number(formData, "sort_order") ?? 0,
    })
    .eq("id", id);
  if (error) throw new Error(error.message);

  if (category.scope === "activity") {
    await saveCategoryPages(id, formData);
  }

  revalidateCategoryPaths(slug);
  redirect(`/spisebordet/categories/${id}`);
}

async function saveCategoryPages(categoryId: string, formData: FormData) {
  const supabase = await createAdminClient();

  for (const kind of ACTIVITY_KINDS) {
    const payload = {
      category_id: categoryId,
      kind: kind.value,
      title: optionalText(formData, `page_${kind.value}_title`),
      description: optionalText(formData, `page_${kind.value}_description`),
      body: stringifySeoSections(text(formData, `page_${kind.value}_body`)),
      seo_title: optionalText(formData, `page_${kind.value}_seo_title`),
      seo_description: optionalText(formData, `page_${kind.value}_seo_description`),
    };
    const empty =
      !payload.title &&
      !payload.description &&
      !payload.body &&
      !payload.seo_title &&
      !payload.seo_description;

    if (empty) {
      const { error } = await supabase
        .from("category_pages")
        .delete()
        .eq("category_id", categoryId)
        .eq("kind", kind.value);
      if (error) throw new Error(error.message);
      continue;
    }

    const { error } = await supabase
      .from("category_pages")
      .upsert(payload, { onConflict: "category_id,kind" });
    if (error) throw new Error(error.message);
  }
}

function revalidateCategoryPaths(slug?: string) {
  revalidatePath("/spisebordet/categories");
  for (const hub of Object.values(KIND_HUBS)) {
    revalidatePath(hub.path);
    if (slug) revalidatePath(`${hub.path}/${slug}`);
  }
}

export async function createActivityCategory(name: string) {
  const trimmed = name.trim();
  if (!trimmed) throw new Error("Kategori mangler navn");

  const supabase = await createAdminClient();
  const slug = slugify(trimmed) || "kategori";
  const { data: existing } = await supabase
    .from("categories")
    .select("*")
    .eq("scope", "activity")
    .eq("slug", slug)
    .maybeSingle();
  if (existing) return existing as Category;

  const { data, error } = await supabase
    .from("categories")
    .insert({
      name: trimmed,
      slug,
      scope: "activity",
      sort_order: 0,
    })
    .select("*")
    .single();
  if (error) throw new Error(error.message);

  revalidatePath("/spisebordet/categories");
  revalidatePath("/spisebordet/activities");
  return data as Category;
}

export async function deleteCategory(formData: FormData) {
  const id = text(formData, "id");
  const supabase = await createAdminClient();
  const { error } = await supabase.from("categories").delete().eq("id", id);
  if (error) throw new Error(error.message);
  revalidateCategoryPaths();
  redirect("/spisebordet/categories");
}

export async function deleteCategories(formData: FormData) {
  const ids = formData
    .getAll("id")
    .filter((value): value is string => typeof value === "string" && value.length > 0);
  const next = text(formData, "next") || "/spisebordet/categories";
  const href = next.startsWith("/spisebordet/") ? next : "/spisebordet/categories";
  if (ids.length === 0) redirect(href);

  const supabase = await createAdminClient();
  const { error } = await supabase.from("categories").delete().in("id", ids);
  if (error) throw new Error(error.message);

  revalidateCategoryPaths();
  redirect(href);
}

export async function enrichCategories(formData: FormData) {
  await assertAiRateLimit();
  const ids = formData
    .getAll("id")
    .filter((value): value is string => typeof value === "string" && value.length > 0);
  const next = text(formData, "next") || "/spisebordet/categories";
  const href = next.startsWith("/spisebordet/") ? next : "/spisebordet/categories";
  if (ids.length === 0) redirect(href);

  let lastError: Error | null = null;
  let any = false;
  for (const id of ids) {
    try {
      await enrichOneCategory(id);
      any = true;
    } catch (error) {
      lastError = error instanceof Error ? error : new Error("Ukendt fejl");
    }
  }
  if (!any && lastError) throw lastError;

  revalidateCategoryPaths();
  redirect(href);
}

async function enrichOneCategory(categoryId: string) {
  const category = await getCategory(categoryId);
  if (!category || category.scope !== "activity") return;

  const byKind = new Map(category.pages.map((page) => [page.kind, page]));
  const hubs = ACTIVITY_KINDS.flatMap((kind) => {
    const gaps = categoryPageGaps(byKind.get(kind.value));
    const missing = [
      ...(gaps.title ? (["title"] as const) : []),
      ...(gaps.description ? (["description"] as const) : []),
      ...(gaps.seo ? (["seo"] as const) : []),
      ...(gaps.sections ? (["sections"] as const) : []),
    ];
    if (missing.length === 0) return [];
    const hub = KIND_HUBS[kind.value];
    return [{ kind: kind.value, label: hub.label, path: hub.path, missing: [...missing] }];
  });
  if (hubs.length === 0) return;

  const filled = await enrichCategoryWithAi({
    name: category.name,
    slug: category.slug,
    hubs,
  });
  const supabase = await createAdminClient();

  for (const kind of ACTIVITY_KINDS) {
    const generated = filled.pages[kind.value];
    const page = byKind.get(kind.value);
    const gaps = categoryPageGaps(page);
    if (!gaps.title && !gaps.description && !gaps.seo && !gaps.sections) continue;

    const fallbackTitle = `${category.name} — ${KIND_HUBS[kind.value].label} i Aarhus`;
    const payload = {
      category_id: categoryId,
      kind: kind.value,
      title: page?.title?.trim() || generated?.title?.trim() || fallbackTitle,
      description: page?.description?.trim() || generated?.description?.trim() || null,
      seo_title: page?.seo_title?.trim() || generated?.seo_title?.trim() || null,
      seo_description: page?.seo_description?.trim() || generated?.seo_description?.trim() || null,
      body: !gaps.sections ? page?.body ?? null : takeSeoSections(generated?.sections ?? [], 3),
    };
    const empty =
      !payload.title &&
      !payload.description &&
      !payload.body &&
      !payload.seo_title &&
      !payload.seo_description;
    if (empty) continue;

    const { error } = await supabase
      .from("category_pages")
      .upsert(payload, { onConflict: "category_id,kind" });
    if (error) throw new Error(error.message);
  }
}

export async function saveArea(id: string | null, formData: FormData) {
  const supabase = await createAdminClient();
  const name = text(formData, "name");
  const slug = await slugFromName("areas", name, id);
  const payload = {
    name,
    slug,
    excerpt: optionalText(formData, "excerpt"),
    body: optionalText(formData, "body"),
    seo_title: optionalText(formData, "seo_title"),
    seo_description: optionalText(formData, "seo_description"),
    sort_order: number(formData, "sort_order") ?? 0,
  };

  if (!payload.name) throw new Error("Område mangler navn");

  if (id) {
    const { error } = await supabase.from("areas").update(payload).eq("id", id);
    if (error) throw new Error(error.message);
  } else {
    const { data, error } = await supabase.from("areas").insert(payload).select("id").single();
    if (error) throw new Error(error.message);
    id = data.id;
  }

  revalidatePath("/spisebordet/areas");
  revalidatePath("/spisebordet/venues");
  revalidatePath("/spisebordet/restaurants");
  redirect(`/spisebordet/areas/${id}`);
}

export async function deleteArea(formData: FormData) {
  const id = text(formData, "id");
  const supabase = await createAdminClient();
  const { error } = await supabase.from("areas").delete().eq("id", id);
  if (error) throw new Error(error.message);
  revalidatePath("/spisebordet/areas");
  revalidatePath("/spisebordet/venues");
  revalidatePath("/spisebordet/restaurants");
  redirect("/spisebordet/areas");
}

export async function updateSubmissionStatus(formData: FormData) {
  const id = text(formData, "id");
  const status = text(formData, "status") as SubmissionStatus;
  const supabase = await createAdminClient();
  const { error } = await supabase.from("submissions").update({ status }).eq("id", id);
  if (error) throw new Error(error.message);
  revalidatePath("/spisebordet");
  revalidatePath("/spisebordet/submissions");
}

async function findSourceByUrl(url: string) {
  const supabase = await createAdminClient();
  const { data, error } = await supabase.from("sources").select("id, venue_id, url");
  if (error) throw new Error(error.message);
  return (data ?? []).find((row) => normalizeSourceUrl(row.url) === url) ?? null;
}

async function upsertVenueSource(
  venueId: string,
  values: { name: string; url: string; notes: string | null },
) {
  const supabase = await createAdminClient();
  const existing = await findSourceByUrl(values.url);

  if (existing) {
    const { error } = await supabase
      .from("sources")
      .update({
        venue_id: venueId,
        name: values.name,
        url: values.url,
        notes: values.notes,
      })
      .eq("id", existing.id);
    if (error) throw new Error(error.message);
    return existing.venue_id === venueId ? "exists" : "moved";
  }

  const { error } = await supabase.from("sources").insert({
    venue_id: venueId,
    name: values.name,
    url: values.url,
    notes: values.notes,
  });
  if (error) {
    if (error.code === "23505") throw new Error("En kilde med det link findes allerede");
    throw new Error(error.message);
  }
  return "created";
}

export async function importSources(venueId: string, items: Record<string, unknown>[]) {
  if (items.length === 0) throw new Error("JSON-arrayet er tomt");

  let count = 0;
  for (const [index, item] of items.entries()) {
    const values = sourceValuesFromObject(item);
    const url = normalizeSourceUrl(values.url ?? "");
    const name = values.name?.trim() || url;
    if (!url) {
      throw new Error(`Kilde ${index + 1} mangler et gyldigt link`);
    }
    const result = await upsertVenueSource(venueId, {
      name,
      url,
      notes: values.notes?.trim() || null,
    });
    if (result !== "exists") count += 1;
  }

  if (count === 0) {
    throw new Error("Ingen nye kilder — URL'erne er allerede på stedet");
  }

  revalidatePath(`/spisebordet/venues/${venueId}`);
  return { count };
}

export async function saveSource(venueId: string, formData: FormData) {
  const url = normalizeSourceUrl(text(formData, "url"));
  const name = text(formData, "name") || url;
  if (!url) throw new Error("Kilde mangler et gyldigt link");

  await upsertVenueSource(venueId, {
    name,
    url,
    notes: optionalText(formData, "notes"),
  });
  revalidatePath(`/spisebordet/venues/${venueId}`);
  revalidatePath("/spisebordet/venues");
}

export async function checkSource(formData: FormData) {
  const id = text(formData, "id");
  const venueId = text(formData, "venue_id");
  const supabase = await createAdminClient();
  const { error } = await supabase
    .from("sources")
    .update({ last_checked_at: new Date().toISOString() })
    .eq("id", id);
  if (error) throw new Error(error.message);
  revalidatePath(`/spisebordet/venues/${venueId}`);
}

export async function deleteSource(formData: FormData) {
  const id = text(formData, "id");
  const venueId = text(formData, "venue_id");
  const supabase = await createAdminClient();
  const { error } = await supabase.from("sources").delete().eq("id", id);
  if (error) throw new Error(error.message);
  if (venueId) revalidatePath(`/spisebordet/venues/${venueId}`);
  revalidatePath("/spisebordet/venues");
}
