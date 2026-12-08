"use client";

import { X } from "lucide-react";
import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { parseVenueTags, uniqueTagNames } from "@/lib/admin/venue-tags";
import { slugify } from "@/lib/slug";
import type { VenueTag } from "@/lib/types";

export default function VenueTagsField({
  tags = [],
  suggestions = [],
}: {
  tags?: string[];
  suggestions?: Pick<VenueTag, "name" | "slug">[];
}) {
  const inputId = useId();
  const listId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const [selected, setSelected] = useState(() => uniqueTagNames(tags));
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const form = inputRef.current?.form;
    if (!form) return;

    function onImport(event: Event) {
      const detail = (event as CustomEvent<{ item: Record<string, unknown> }>).detail;
      if (!detail?.item) return;
      setSelected(parseVenueTags(detail.item));
      setQuery("");
    }

    form.addEventListener("jsonimport", onImport);
    return () => form.removeEventListener("jsonimport", onImport);
  }, []);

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

  const selectedSlugs = useMemo(() => new Set(selected.map((tag) => slugify(tag))), [selected]);
  const querySlug = slugify(query);
  const matches = useMemo(() => {
    const unused = suggestions.filter((tag) => !selectedSlugs.has(tag.slug));
    const key = query.trim().toLowerCase();
    if (!key) return unused;
    return unused.filter(
      (tag) => tag.name.toLowerCase().includes(key) || tag.slug.includes(querySlug),
    );
  }, [query, querySlug, selectedSlugs, suggestions]);
  const canCreate = Boolean(querySlug) && !selectedSlugs.has(querySlug);

  function add(name: string) {
    const next = uniqueTagNames([name]);
    if (next.length === 0) return;
    const parsed = next[0];
    const known = suggestions.find((tag) => tag.slug === slugify(parsed));
    setSelected((current) => uniqueTagNames([...current, known?.name ?? parsed]));
    setQuery("");
    inputRef.current?.focus();
  }

  function onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Enter" || event.key === ",") {
      event.preventDefault();
      if (matches[0] && (!querySlug || matches[0].slug.startsWith(querySlug))) {
        add(matches[0].name);
        return;
      }
      add(query);
      return;
    }
    if (event.key === "Escape") setOpen(false);
  }

  return (
    <div ref={rootRef} className="relative sm:col-span-2">
      <label htmlFor={inputId} className="mb-1.5 block text-sm font-medium">
        Tags
      </label>
      <input
        ref={inputRef}
        id={inputId}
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
        onKeyDown={onKeyDown}
        onBlur={() => {
          if (query.trim()) add(query);
        }}
        placeholder="Søg eller tilføj tag"
        className="admin-input"
      />
      {open && (canCreate || matches.length > 0) ? (
        <ul
          id={listId}
          role="listbox"
          className="absolute z-20 mt-2 max-h-64 w-full overflow-y-auto rounded-2xl bg-white p-1.5 shadow-lg"
        >
          {canCreate ? (
            <li>
              <button
                type="button"
                role="option"
                className="w-full rounded-xl px-3 py-2.5 text-left text-sm hover:bg-black/5"
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => add(query)}
              >
                Tilføj {query.trim()}
              </button>
            </li>
          ) : null}
          {matches.map((tag) => (
            <li key={tag.slug}>
              <button
                type="button"
                role="option"
                className="w-full rounded-xl px-3 py-2.5 text-left text-sm hover:bg-black/5"
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => add(tag.name)}
              >
                {tag.name}
              </button>
            </li>
          ))}
        </ul>
      ) : null}
      {selected.length > 0 ? (
        <ul className="mt-3 flex flex-wrap gap-2">
          {selected.map((tag) => (
            <li key={slugify(tag)}>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-black/5 py-1 pl-3 pr-1.5 text-sm">
                {tag}
                <button
                  type="button"
                  className="inline-flex size-6 items-center justify-center rounded-full hover:bg-black/10"
                  aria-label={`Fjern ${tag}`}
                  onClick={() =>
                    setSelected((current) =>
                      current.filter((item) => slugify(item) !== slugify(tag)),
                    )
                  }
                >
                  <X className="size-3.5" aria-hidden />
                </button>
                <input type="hidden" name="tags" value={tag} />
              </span>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
