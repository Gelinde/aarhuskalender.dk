"use client";

import { Plus, X } from "lucide-react";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { Field } from "@/components/admin/Field";
import WeeklyFields from "@/components/admin/WeeklyFields";
import { rankVenueMatches } from "@/lib/admin/venue-tags";
import { toDatetimeLocal } from "@/lib/datetime";
import type { ActivityOccurrence, ActivityVenueOffer, Source, Venue, WeeklySlot } from "@/lib/types";

type DraftDate = {
  key: string;
  starts_at: string;
  ends_at: string;
  label: string;
};

type DraftPlace = {
  key: string;
  venue_id: string;
  source_id: string;
  meeting_point: string;
  price_amount: string;
  ticket_url: string;
  website: string;
  note: string;
  useVenueHours: boolean;
  showExtra: boolean;
  dates: DraftDate[];
  weekdays: WeeklySlot[];
};

function emptyDate(): DraftDate {
  return { key: crypto.randomUUID(), starts_at: "", ends_at: "", label: "" };
}

function emptyPlace(): DraftPlace {
  return {
    key: crypto.randomUUID(),
    venue_id: "",
    source_id: "",
    meeting_point: "",
    price_amount: "",
    ticket_url: "",
    website: "",
    note: "",
    useVenueHours: true,
    showExtra: false,
    dates: [],
    weekdays: [],
  };
}

function VenueSelect({
  venues,
  value,
  excludeIds,
  onChange,
}: {
  venues: Venue[];
  value: string;
  excludeIds: Set<string>;
  onChange: (venueId: string) => void;
}) {
  const listId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const selected = venues.find((venue) => venue.id === value) ?? null;
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const focusSearch = useRef(false);

  const matches = useMemo(() => {
    const available = venues.filter((venue) => !excludeIds.has(venue.id));
    return rankVenueMatches(available, query).slice(0, 12);
  }, [excludeIds, query, venues]);

  useEffect(() => {
    setActive(0);
  }, [query, matches.length]);

  useEffect(() => {
    if (!open) return;

    function onPointer(event: PointerEvent) {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    }

    window.addEventListener("pointerdown", onPointer);
    return () => window.removeEventListener("pointerdown", onPointer);
  }, [open]);

  function pick(venueId: string) {
    onChange(venueId);
    setQuery("");
    setOpen(false);
  }

  useEffect(() => {
    if (selected || !focusSearch.current) return;
    focusSearch.current = false;
    inputRef.current?.focus();
  }, [selected]);

  return (
    <div ref={rootRef} className="relative">
      <span className="mb-1.5 block text-sm font-medium">Sted</span>
      <input type="hidden" name="place_venue_id" value={value} />
      {selected ? (
        <div className="flex items-center justify-between gap-2 rounded-2xl bg-black/5 px-4 py-3">
          <div className="min-w-0">
            <p className="truncate font-medium">{selected.name}</p>
            <p className="truncate text-sm">
              {[selected.address, ...(selected.tags ?? []).map((tag) => tag.name)].join(" · ")}
            </p>
          </div>
          <button
            type="button"
            className="inline-flex size-8 shrink-0 items-center justify-center rounded-lg hover:bg-black/10"
            aria-label="Fjern sted"
            onClick={() => {
              focusSearch.current = true;
              onChange("");
              setQuery("");
            }}
          >
            <X className="size-4" aria-hidden />
          </button>
        </div>
      ) : (
        <>
          <input
            ref={inputRef}
            type="search"
            role="combobox"
            aria-expanded={open}
            aria-controls={listId}
            aria-autocomplete="list"
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              setOpen(true);
            }}
            onFocus={() => setOpen(true)}
            onKeyDown={(event) => {
              if (event.key === "ArrowDown") {
                event.preventDefault();
                setOpen(true);
                setActive((current) => Math.min(current + 1, Math.max(matches.length - 1, 0)));
                return;
              }
              if (event.key === "ArrowUp") {
                event.preventDefault();
                setActive((current) => Math.max(current - 1, 0));
                return;
              }
              if (event.key === "Enter") {
                const venue = matches[active];
                if (!venue) return;
                event.preventDefault();
                pick(venue.id);
                return;
              }
              if (event.key === "Escape") setOpen(false);
            }}
            placeholder="Søg navn, adresse eller tag"
            className="admin-input"
          />
          {open && query.trim() ? (
            <ul
              id={listId}
              role="listbox"
              className="absolute z-20 mt-2 max-h-80 w-full overflow-y-auto rounded-2xl bg-white p-1.5 shadow-lg"
            >
              {matches.length === 0 ? (
                <li className="px-3 py-2.5 text-sm">Ingen ledige steder matcher.</li>
              ) : (
                matches.map((venue, index) => {
                  const meta = [venue.address, ...(venue.tags ?? []).map((tag) => tag.name)].filter(
                    Boolean,
                  );
                  return (
                    <li key={venue.id}>
                      <button
                        type="button"
                        role="option"
                        aria-selected={index === active}
                        className={`w-full rounded-xl px-3 py-2.5 text-left ${
                          index === active ? "bg-black/5" : "hover:bg-black/5"
                        }`}
                        onMouseEnter={() => setActive(index)}
                        onMouseDown={(event) => event.preventDefault()}
                        onClick={() => pick(venue.id)}
                      >
                        <span className="block font-medium">{venue.name}</span>
                        {meta.length > 0 ? (
                          <span className="block truncate text-sm">{meta.join(" · ")}</span>
                        ) : null}
                      </button>
                    </li>
                  );
                })
              )}
            </ul>
          ) : null}
        </>
      )}
    </div>
  );
}

function fromOccurrence(occurrence: ActivityOccurrence): DraftDate {
  return {
    key: occurrence.id,
    starts_at: toDatetimeLocal(occurrence.starts_at),
    ends_at: occurrence.ends_at ? toDatetimeLocal(occurrence.ends_at) : "",
    label: occurrence.label ?? "",
  };
}

function belongsToPlace(
  venueId: string | null | undefined,
  placeVenueId: string,
  isFirst: boolean,
) {
  if (venueId === placeVenueId) return true;
  return !venueId && isFirst;
}

export default function ActivityPlacesFields({
  venues,
  venueSources = {},
  places = [],
  occurrences = [],
  weekdays = [],
}: {
  venues: Venue[];
  venueSources?: Record<string, Source[]>;
  places?: ActivityVenueOffer[];
  occurrences?: ActivityOccurrence[];
  weekdays?: WeeklySlot[];
}) {
  const [rows, setRows] = useState<DraftPlace[]>(() => {
    if (places.length === 0) return [emptyPlace()];
    return places.map((offer, index) => {
      const placeWeekdays = weekdays.filter((slot) =>
        belongsToPlace(slot.venue_id, offer.venue_id, index === 0),
      );
      return {
        key: crypto.randomUUID(),
        venue_id: offer.venue_id,
        source_id: offer.source_id ?? "",
        meeting_point: offer.meeting_point ?? "",
        price_amount:
          offer.is_free && offer.price_amount == null
            ? "0"
            : offer.price_amount == null
              ? ""
              : String(offer.price_amount),
        ticket_url: offer.ticket_url ?? "",
        website: offer.website ?? "",
        note: offer.note ?? "",
        dates: occurrences
          .filter((occurrence) => belongsToPlace(occurrence.venue_id, offer.venue_id, index === 0))
          .map(fromOccurrence),
        weekdays: placeWeekdays,
        useVenueHours: placeWeekdays.length === 0,
        showExtra: false,
      };
    });
  });

  function update(key: string, patch: Partial<DraftPlace>) {
    setRows((current) => current.map((row) => (row.key === key ? { ...row, ...patch } : row)));
  }

  const takenIds = useMemo(
    () => new Set(rows.map((row) => row.venue_id).filter(Boolean)),
    [rows],
  );

  return (
    <div className="flex flex-col gap-element">
      {rows.map((place, index) => {
        const sources = venueSources[place.venue_id] ?? [];
        return (
          <div
            key={place.key}
            className="flex flex-col gap-5 rounded-xl p-6 ring-1 ring-inset ring-black/10"
          >
            <div className="flex items-center justify-between gap-3">
              <p className="font-heading text-lg font-bold tracking-wide">Sted {index + 1}</p>
              {rows.length > 1 ? (
                <button
                  type="button"
                  className="inline-flex size-10 items-center justify-center rounded-xl hover:bg-black/5"
                  aria-label="Fjern sted"
                  onClick={() =>
                    setRows((current) =>
                      current.length <= 1
                        ? current
                        : current.filter((item) => item.key !== place.key),
                    )
                  }
                >
                  <X className="size-5" aria-hidden />
                </button>
              ) : null}
            </div>

            <div className="grid gap-5 sm:grid-cols-2">
              <VenueSelect
                venues={venues}
                value={place.venue_id}
                excludeIds={takenIds}
                onChange={(venue_id) => {
                  const nextSources = venueSources[venue_id] ?? [];
                  update(place.key, {
                    venue_id,
                    source_id: nextSources.some((source) => source.id === place.source_id)
                      ? place.source_id
                      : (nextSources[0]?.id ?? ""),
                  });
                }}
              />
              <label className="block">
                <span className="mb-1.5 block text-sm font-medium">Kalender</span>
                <select
                  name="place_source_id"
                  className="admin-input"
                  value={place.source_id}
                  disabled={!place.venue_id}
                  onChange={(event) => update(place.key, { source_id: event.target.value })}
                >
                  <option value="">Ingen</option>
                  {sources.map((source) => (
                    <option key={source.id} value={source.id}>
                      {source.name}
                    </option>
                  ))}
                </select>
              </label>
              <Field label="Pris (DKK)">
                <input
                  className="admin-input"
                  name="place_price_amount"
                  type="number"
                  step="1"
                  min="0"
                  value={place.price_amount}
                  onChange={(event) => update(place.key, { price_amount: event.target.value })}
                />
                <span className="mt-1.5 block text-sm">Tom = ukendt. 0 = gratis.</span>
              </Field>
              <Field label="Website">
                <input
                  className="admin-input"
                  name="place_website"
                  type="url"
                  value={place.website}
                  onChange={(event) => update(place.key, { website: event.target.value })}
                />
              </Field>
            </div>
            <label className="flex cursor-pointer items-center gap-2">
              <input
                type="checkbox"
                checked={place.showExtra}
                onChange={(event) => update(place.key, { showExtra: event.target.checked })}
                className="size-4 accent-black"
              />
              <span className="text-sm font-medium">Vis felter</span>
            </label>
            {place.showExtra ? (
              <div className="grid gap-5 sm:grid-cols-2">
                <Field label="Mødested">
                  <input
                    className="admin-input"
                    name="place_meeting_point"
                    type="text"
                    value={place.meeting_point}
                    onChange={(event) =>
                      update(place.key, { meeting_point: event.target.value })
                    }
                  />
                </Field>
                <Field label="Billet-link">
                  <input
                    className="admin-input"
                    name="place_ticket_url"
                    type="url"
                    value={place.ticket_url}
                    onChange={(event) =>
                      update(place.key, { ticket_url: event.target.value })
                    }
                  />
                </Field>
                <Field label="Note">
                  <input
                    className="admin-input"
                    name="place_note"
                    type="text"
                    value={place.note}
                    onChange={(event) => update(place.key, { note: event.target.value })}
                  />
                </Field>
              </div>
            ) : (
              <>
                <input type="hidden" name="place_meeting_point" value={place.meeting_point} />
                <input type="hidden" name="place_ticket_url" value={place.ticket_url} />
                <input type="hidden" name="place_note" value={place.note} />
              </>
            )}

            <div>
              <label className="flex cursor-pointer items-center gap-2">
                <input
                  type="checkbox"
                  checked={place.useVenueHours}
                  onChange={(event) =>
                    update(place.key, { useVenueHours: event.target.checked })
                  }
                  className="size-4 accent-black"
                />
                <span className="text-sm font-medium">Brug stedets åbningstider</span>
              </label>
              {place.useVenueHours ? null : (
                <div className="mt-5">
                  <p className="mb-3 text-sm font-medium">Hver uge</p>
                  <WeeklyFields
                    namePrefix={`place_${index}_weekly`}
                    slots={place.weekdays}
                  />
                </div>
              )}
            </div>

            <div>
              {place.dates.length > 0 ? (
                <p className="mb-3 text-sm font-medium">Datoer</p>
              ) : null}
              <div className="flex flex-col gap-element">
                {place.dates.map((occurrence, dateIndex) => (
                  <div
                    key={occurrence.key}
                    className="flex flex-col gap-4 rounded-xl p-4 ring-1 ring-inset ring-black/10"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <p className="text-sm font-medium">Dato {dateIndex + 1}</p>
                      <button
                        type="button"
                        className="inline-flex size-8 items-center justify-center rounded-lg hover:bg-black/5"
                        aria-label="Fjern dato"
                        onClick={() =>
                          update(place.key, {
                            dates: place.dates.filter((item) => item.key !== occurrence.key),
                          })
                        }
                      >
                        <X className="size-4" aria-hidden />
                      </button>
                    </div>
                    <input type="hidden" name="occurrence_venue_id" value={place.venue_id} />
                    <div className="grid gap-5 sm:grid-cols-2">
                      <Field label="Start">
                        <input
                          className="admin-input"
                          name="occurrence_starts_at"
                          type="datetime-local"
                          value={occurrence.starts_at}
                          onChange={(event) =>
                            update(place.key, {
                              dates: place.dates.map((item) =>
                                item.key === occurrence.key
                                  ? { ...item, starts_at: event.target.value }
                                  : item,
                              ),
                            })
                          }
                        />
                      </Field>
                      <Field label="Slut">
                        <input
                          className="admin-input"
                          name="occurrence_ends_at"
                          type="datetime-local"
                          value={occurrence.ends_at}
                          onChange={(event) =>
                            update(place.key, {
                              dates: place.dates.map((item) =>
                                item.key === occurrence.key
                                  ? { ...item, ends_at: event.target.value }
                                  : item,
                              ),
                            })
                          }
                        />
                      </Field>
                      <Field label="Label">
                        <input
                          className="admin-input"
                          name="occurrence_label"
                          type="text"
                          value={occurrence.label}
                          onChange={(event) =>
                            update(place.key, {
                              dates: place.dates.map((item) =>
                                item.key === occurrence.key
                                  ? { ...item, label: event.target.value }
                                  : item,
                              ),
                            })
                          }
                        />
                      </Field>
                    </div>
                  </div>
                ))}
                <button
                  type="button"
                  className="btn-tertiary self-start"
                  onClick={() => update(place.key, { dates: [...place.dates, emptyDate()] })}
                >
                  Tilføj dato
                </button>
              </div>
            </div>
          </div>
        );
      })}
      <button
        type="button"
        className="btn-tertiary self-start"
        onClick={() => setRows((current) => [...current, emptyPlace()])}
      >
        <Plus className="size-4" aria-hidden />
        Tilføj sted
      </button>
    </div>
  );
}
