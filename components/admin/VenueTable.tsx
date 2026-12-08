"use client";

import { AnimatePresence, motion } from "framer-motion";
import { ChevronDown, Sparkles } from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { deleteVenue, enrichVenueTags } from "@/app/spisebordet/actions";
import DeleteButton from "@/components/admin/DeleteButton";
import { venueMatchesQuery } from "@/lib/admin/venue-tags";
import type { Venue } from "@/lib/types";

const ease = [0.22, 1, 0.36, 1] as const;

type ListedVenue = Venue & { sourceCount: number };

export default function VenueTable({ venues }: { venues: ListedVenue[] }) {
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<string[]>([]);
  const [menuOpen, setMenuOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const menuRef = useRef<HTMLDivElement>(null);
  const filtered = useMemo(
    () => venues.filter((venue) => venueMatchesQuery(venue, query)),
    [venues, query],
  );
  const visibleIds = useMemo(() => filtered.map((venue) => venue.id), [filtered]);
  const allVisibleSelected =
    visibleIds.length > 0 && visibleIds.every((id) => selected.includes(id));
  const someVisibleSelected = visibleIds.some((id) => selected.includes(id)) && !allVisibleSelected;

  useEffect(() => {
    if (!menuOpen) return;

    function onPointer(event: PointerEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    }

    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") setMenuOpen(false);
    }

    window.addEventListener("pointerdown", onPointer);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("pointerdown", onPointer);
      window.removeEventListener("keydown", onKey);
    };
  }, [menuOpen]);

  function toggle(id: string) {
    setSelected((current) =>
      current.includes(id) ? current.filter((item) => item !== id) : [...current, id],
    );
  }

  function toggleAllVisible() {
    setSelected((current) => {
      if (allVisibleSelected) return current.filter((id) => !visibleIds.includes(id));
      return [...new Set([...current, ...visibleIds])];
    });
  }

  function runEnrich() {
    if (selected.length === 0 || pending) return;
    setMenuOpen(false);
    const formData = new FormData();
    for (const id of selected) formData.append("id", id);
    startTransition(() => {
      void enrichVenueTags(formData);
    });
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <label className="block max-w-md flex-1">
          <span className="mb-1.5 block text-sm font-medium">Søg</span>
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Navn, adresse, område eller tag"
            className="admin-input"
          />
        </label>
        <div ref={menuRef} className="relative">
          <button
            type="button"
            className="inline-flex items-center gap-1 text-sm underline disabled:no-underline"
            disabled={selected.length === 0 || pending}
            aria-expanded={menuOpen}
            aria-haspopup="menu"
            onClick={() => setMenuOpen((value) => !value)}
          >
            {pending
              ? "Beriger tags…"
              : selected.length > 0
                ? `Handlinger (${selected.length})`
                : "Handlinger"}
            <ChevronDown className="size-3.5" aria-hidden />
          </button>
          <AnimatePresence>
            {menuOpen && selected.length > 0 && !pending ? (
              <motion.div
                role="menu"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 6 }}
                transition={{ duration: 0.18, ease }}
                className="absolute right-0 z-20 mt-2 min-w-52 rounded-2xl bg-white p-1.5 shadow-lg"
              >
                <button
                  type="button"
                  role="menuitem"
                  className="flex w-full items-center gap-2 rounded-xl px-3 py-2.5 text-left text-sm hover:bg-black/5"
                  onClick={runEnrich}
                >
                  <Sparkles className="size-4" aria-hidden />
                  Berig tags med AI
                </button>
              </motion.div>
            ) : null}
          </AnimatePresence>
        </div>
      </div>
      {filtered.length === 0 ? (
        <p>Ingen steder matcher.</p>
      ) : (
        <div className="overflow-x-auto rounded-2xl bg-white">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-black/10">
                <th className="w-10 px-5 py-3">
                  <input
                    type="checkbox"
                    className="size-4 accent-black"
                    checked={allVisibleSelected}
                    ref={(element) => {
                      if (element) element.indeterminate = someVisibleSelected;
                    }}
                    onChange={toggleAllVisible}
                    aria-label="Vælg alle synlige"
                  />
                </th>
                <th className="px-5 py-3 font-medium">Navn</th>
                <th className="px-5 py-3 font-medium">Adresse</th>
                <th className="px-5 py-3 font-medium">Område</th>
                <th className="px-5 py-3 font-medium">Tags</th>
                <th className="px-5 py-3 font-medium">Kilder</th>
                <th className="px-5 py-3 font-medium" />
              </tr>
            </thead>
            <tbody>
              {filtered.map((venue) => (
                <tr key={venue.id} className="border-b border-black/5 last:border-0">
                  <td className="px-5 py-3">
                    <input
                      type="checkbox"
                      className="size-4 accent-black"
                      checked={selected.includes(venue.id)}
                      onChange={() => toggle(venue.id)}
                      aria-label={`Vælg ${venue.name}`}
                    />
                  </td>
                  <td className="px-5 py-3">
                    <Link href={`/spisebordet/venues/${venue.id}`} className="underline">
                      {venue.name}
                    </Link>
                  </td>
                  <td className="px-5 py-3">{venue.address}</td>
                  <td className="px-5 py-3">{venue.area?.name ?? "—"}</td>
                  <td className="px-5 py-3">
                    {(venue.tags ?? []).map((tag) => tag.name).join(", ") || "—"}
                  </td>
                  <td className="px-5 py-3">{venue.sourceCount || "—"}</td>
                  <td className="px-5 py-3 text-right">
                    <DeleteButton action={deleteVenue} id={venue.id} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
