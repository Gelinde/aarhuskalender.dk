"use client";

import { Plus } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { createActivityCategory, saveActivity } from "@/app/spisebordet/actions";
import CoverUpload from "@/components/admin/CoverUpload";
import { Checkbox, Field, Select } from "@/components/admin/Field";
import ActivityPlacesFields from "@/components/admin/ActivityPlacesFields";
import { activityImportFromObject, unwrapActivityItems } from "@/lib/admin/activity-json";
import { slugify } from "@/lib/slug";
import type {
  Activity,
  ActivityKind,
  ActivityOccurrence,
  ActivityVenueOffer,
  Category,
  Source,
  Venue,
  WeeklySlot,
} from "@/lib/types";
import { ACTIVITY_KINDS, PUBLISH_STATUSES } from "@/lib/types";

export default function ActivityForm({
  activity,
  venues,
  categories,
  selectedCategoryIds,
  weekdays,
  places,
  occurrences = [],
  venueSources = {},
}: {
  activity?: Activity;
  venues: Venue[];
  categories: Category[];
  selectedCategoryIds: string[];
  weekdays?: WeeklySlot[];
  places?: ActivityVenueOffer[];
  occurrences?: ActivityOccurrence[];
  venueSources?: Record<string, Source[]>;
}) {
  const action = saveActivity.bind(null, activity?.id ?? null);
  const [kinds, setKinds] = useState<ActivityKind[]>(activity?.kinds ?? []);
  const [appliedPlaces, setAppliedPlaces] = useState(places ?? []);
  const [appliedWeekdays, setAppliedWeekdays] = useState(weekdays ?? []);
  const [appliedOccurrences, setAppliedOccurrences] = useState(occurrences);
  const [placesKey, setPlacesKey] = useState(0);
  const [categoryList, setCategoryList] = useState(categories);
  const [selectedCategories, setSelectedCategories] = useState(selectedCategoryIds);
  const [newCategory, setNewCategory] = useState("");
  const [addingCategory, setAddingCategory] = useState(false);
  const [venueHint, setVenueHint] = useState<string | null>(null);
  const venuesRef = useRef(venues);
  const categoriesRef = useRef(categoryList);
  venuesRef.current = venues;
  categoriesRef.current = categoryList;

  async function addCategory() {
    const name = newCategory.trim();
    if (!name || addingCategory) return;
    setAddingCategory(true);
    try {
      const category = await createActivityCategory(name);
      setCategoryList((current) =>
        current.some((item) => item.id === category.id) ? current : [...current, category],
      );
      setSelectedCategories((current) =>
        current.includes(category.id) ? current : [...current, category.id],
      );
      setNewCategory("");
    } finally {
      setAddingCategory(false);
    }
  }

  useEffect(() => {
    const form = document.getElementById("activity-form");
    if (!(form instanceof HTMLFormElement)) return;

    function matchVenue(value: string) {
      const key = slugify(value);
      return (
        venuesRef.current.find((venue) => venue.slug === key) ??
        venuesRef.current.find((venue) => slugify(venue.name) === key) ??
        venuesRef.current.find((venue) => venue.name.toLowerCase() === value.trim().toLowerCase()) ??
        null
      );
    }

    async function applyImport(source: Record<string, unknown>) {
      const parsed = activityImportFromObject(unwrapActivityItems([source])[0]);
      setKinds(parsed.kinds);

      const importedPlaces = parsed.places.flatMap((place, index) => {
        const venue = matchVenue(place.venue);
        if (!venue) return [];
        return [
          {
            venue_id: venue.id,
            price_amount: place.is_free ? 0 : place.price_amount,
            is_free: false,
            price_from: false,
            ticket_url: place.ticket_url,
            website: place.website,
            note: place.note,
            meeting_point: place.meeting_point,
            source_id: null,
            sort_order: index,
          } satisfies ActivityVenueOffer,
        ];
      });

      let hint: string | null = null;
      if (importedPlaces.length === 0 && parsed.venue) {
        const venue = matchVenue(parsed.venue);
        if (venue) {
          importedPlaces.push({
            venue_id: venue.id,
            price_amount: parsed.is_free ? 0 : parsed.price_amount,
            is_free: false,
            price_from: false,
            ticket_url: parsed.ticket_url,
            website: parsed.website,
            note: null,
            meeting_point: parsed.meeting_point,
            source_id: null,
            sort_order: 0,
          });
        } else {
          hint = `"${parsed.venue}" findes ikke som sted. Vælg det selv.`;
        }
      } else if (parsed.venue && importedPlaces.length > 0) {
        const venue = matchVenue(parsed.venue);
        if (!venue) hint = `"${parsed.venue}" findes ikke som sted.`;
      }
      setVenueHint(hint);

      const primaryVenue = importedPlaces[0]?.venue_id ?? null;
      const placeWeekdays: WeeklySlot[] = [];
      parsed.places.forEach((place) => {
        const venue = matchVenue(place.venue);
        if (!venue) return;
        for (const slot of place.weekdays) {
          placeWeekdays.push({ ...slot, venue_id: venue.id });
        }
      });
      if (placeWeekdays.length === 0) {
        for (const slot of parsed.weekdays) {
          placeWeekdays.push({ ...slot, venue_id: primaryVenue });
        }
      }

      const placeOccurrences: ActivityOccurrence[] = [];
      parsed.places.forEach((place) => {
        const venue = matchVenue(place.venue);
        if (!venue) return;
        for (const occurrence of place.dates) {
          placeOccurrences.push({
            id: crypto.randomUUID(),
            activity_id: activity?.id ?? "",
            venue_id: venue.id,
            starts_at: occurrence.starts_at,
            ends_at: occurrence.ends_at,
            label: occurrence.label,
            sold_out: false,
          });
        }
      });
      if (placeOccurrences.length === 0) {
        for (const occurrence of parsed.dates) {
          placeOccurrences.push({
            id: crypto.randomUUID(),
            activity_id: activity?.id ?? "",
            venue_id: primaryVenue,
            starts_at: occurrence.starts_at,
            ends_at: occurrence.ends_at,
            label: occurrence.label,
            sold_out: false,
          });
        }
      }

      setAppliedPlaces(importedPlaces);
      setAppliedWeekdays(placeWeekdays);
      setAppliedOccurrences(placeOccurrences);
      setPlacesKey((value) => value + 1);

      const selected: string[] = [];
      let nextCategories = categoriesRef.current;
      for (const name of parsed.categories) {
        const key = slugify(name);
        const existing =
          nextCategories.find((category) => category.slug === key) ??
          nextCategories.find((category) => slugify(category.name) === key);
        if (existing) {
          selected.push(existing.id);
          continue;
        }
        const created = await createActivityCategory(name);
        if (!nextCategories.some((category) => category.id === created.id)) {
          nextCategories = [...nextCategories, created];
        }
        selected.push(created.id);
      }
      setCategoryList(nextCategories);
      setSelectedCategories(selected);
    }

    function onImport(event: Event) {
      const detail = (event as CustomEvent<{ item: Record<string, unknown>; tasks: Promise<void>[] }>)
        .detail;
      if (!detail?.item) return;
      detail.tasks.push(applyImport(detail.item));
    }

    form.addEventListener("jsonimport", onImport);
    return () => form.removeEventListener("jsonimport", onImport);
  }, [activity?.id]);

  return (
    <form
      id="activity-form"
      action={action}
      className="flex flex-col"
      onSubmit={(event) => {
        const form = event.currentTarget;
        const status = new FormData(form).get("status");
        const cover = String(new FormData(form).get("cover_image_url") ?? "").trim();
        if (status === "published" && !cover) {
          event.preventDefault();
          window.alert("Cover-billede er påkrævet for at udgive");
        }
      }}
    >
      <div className="grid items-start gap-element lg:grid-cols-[minmax(0,1fr)_18rem]">
        <div className="flex flex-col gap-element">
          <div className="flex flex-col gap-5 rounded-2xl bg-white p-6">
            <Field label="Navn" name="name" defaultValue={activity?.name} required />

            <Field label="Kort tekst" name="excerpt" defaultValue={activity?.excerpt} required>
              <textarea
                name="excerpt"
                required
                rows={3}
                className="admin-input"
                defaultValue={activity?.excerpt ?? ""}
              />
            </Field>

            <Field label="Brødtekst" name="body" defaultValue={activity?.body}>
              <textarea
                name="body"
                rows={8}
                className="admin-input"
                defaultValue={activity?.body ?? ""}
              />
            </Field>

            <CoverUpload defaultValue={activity?.cover_image_url ?? ""} />
          </div>

          <section className="flex flex-col gap-5 rounded-2xl bg-white p-6">
            <h2 className="text-2xl tracking-normal">SEO</h2>
            <Field label="SEO-titel" name="seo_title" defaultValue={activity?.seo_title} />
            <Field
              label="SEO-beskrivelse"
              name="seo_description"
              defaultValue={activity?.seo_description}
            >
              <textarea
                name="seo_description"
                rows={3}
                className="admin-input"
                defaultValue={activity?.seo_description ?? ""}
              />
              <span className="mt-1.5 block text-sm">
                Brug [COUNT] for antal steder og [CHEAPEST] for laveste pris.
              </span>
            </Field>
          </section>
        </div>

        <aside className="flex flex-col gap-6 rounded-2xl bg-white p-6 lg:sticky lg:top-8">
          <Select
            label="Status"
            name="status"
            defaultValue={activity?.status ?? "draft"}
            required
            options={PUBLISH_STATUSES}
          />

          <fieldset>
            <legend className="mb-2 text-sm font-medium">Typer *</legend>
            <p className="mb-2 text-sm">Vælg en eller flere — den vises på de valgte sektioner.</p>
            <div className="flex flex-col">
              {ACTIVITY_KINDS.map((kind, index) => (
                <label key={kind.value} className="flex items-center gap-2 py-1">
                  <input
                    type="checkbox"
                    name="kinds"
                    value={kind.value}
                    checked={kinds.includes(kind.value)}
                    required={kinds.length === 0 && index === 0}
                    onChange={(event) => {
                      const { checked, value } = event.target;
                      setKinds((current) =>
                        checked
                          ? [...current, value as ActivityKind]
                          : current.filter((item) => item !== value),
                      );
                    }}
                    className="size-4 accent-black"
                  />
                  <span className="text-sm">{kind.label}</span>
                </label>
              ))}
            </div>
          </fieldset>

          <fieldset>
            <legend className="mb-2 text-sm font-medium">Kategorier</legend>
            <div className="flex flex-col">
              {categoryList.map((category) => (
                <label key={category.id} className="flex items-center gap-2 py-1">
                  <input
                    type="checkbox"
                    name="category_ids"
                    value={category.id}
                    checked={selectedCategories.includes(category.id)}
                    onChange={(event) => {
                      const { checked, value } = event.target;
                      setSelectedCategories((current) =>
                        checked ? [...current, value] : current.filter((id) => id !== value),
                      );
                    }}
                    className="size-4 accent-black"
                  />
                  <span className="text-sm">{category.name}</span>
                </label>
              ))}
            </div>
            <div className="flex items-center gap-2 py-1">
              <button
                type="button"
                className="flex size-4 shrink-0 items-center justify-center disabled:opacity-40"
                onClick={() => void addCategory()}
                disabled={addingCategory || !newCategory.trim()}
                aria-label="Tilføj kategori"
              >
                <Plus className="size-4" aria-hidden />
              </button>
              <input
                type="text"
                value={newCategory}
                onChange={(event) => setNewCategory(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter") {
                    event.preventDefault();
                    void addCategory();
                  }
                }}
                placeholder="Ny kategori"
                aria-label="Ny kategori"
                className="min-w-0 flex-1 rounded-md border border-black/20 bg-transparent px-2 py-0.5 text-sm outline-none focus:border-black"
              />
            </div>
          </fieldset>

          <fieldset>
            <legend className="mb-2 text-sm font-medium">Indstillinger</legend>
            <div className="flex flex-col">
              <Checkbox label="Fremhævet" name="featured" defaultChecked={activity?.featured} />
              <Checkbox label="Hero-kort" name="hero" defaultChecked={activity?.hero} />
            </div>
          </fieldset>

          <button type="submit" className="btn w-full">
            {activity ? "Gem" : "Opret"}
          </button>
        </aside>
      </div>

      <div className="mt-10 flex flex-col gap-element">
        <section className="rounded-2xl bg-white p-6">
          <h2 className="text-2xl tracking-normal">Steder</h2>
          <p className="mt-2 text-sm">
            Tilføj ét eller flere steder.
          </p>
          {venueHint ? <p className="mt-3 text-sm">{venueHint}</p> : null}
          <div className="mt-6">
            <ActivityPlacesFields
              key={placesKey}
              venues={venues}
              venueSources={venueSources}
              places={appliedPlaces}
              occurrences={appliedOccurrences}
              weekdays={appliedWeekdays}
            />
          </div>
        </section>
      </div>
    </form>
  );
}
