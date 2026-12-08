"use client";

import { AnimatePresence, motion } from "framer-motion";
import { ChevronDown, FileText, Shapes, Sparkles, Tag, TextSearch, Trash2 } from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { deleteActivities, enrichActivities } from "@/app/spisebordet/actions";
import type { ActivityKind } from "@/lib/types";

const ease = [0.22, 1, 0.36, 1] as const;

type Row = {
  id: string;
  name: string;
  venues?: { name: string } | null;
  categories: string[];
  kinds: ActivityKind[];
  excerpt: string;
  body: string | null;
  seo_title: string | null;
  seo_description: string | null;
};
type ListView = "published" | "draft" | "expired";

const LIST_HREF: Record<ListView, string> = {
  published: "/spisebordet/activities",
  draft: "/spisebordet/activities?status=draft",
  expired: "/spisebordet/activities?status=expired",
};

const MISSING = [
  {
    key: "description",
    label: "Tekst",
    icon: FileText,
    check: (activity: Row) => !activity.excerpt.trim() || !activity.body?.trim(),
  },
  {
    key: "seo",
    label: "SEO",
    icon: TextSearch,
    check: (activity: Row) => !activity.seo_title?.trim() || !activity.seo_description?.trim(),
  },
  {
    key: "category",
    label: "Kategori",
    icon: Tag,
    check: (activity: Row) => activity.categories.length === 0,
  },
  {
    key: "kind",
    label: "Type",
    icon: Shapes,
    check: (activity: Row) => activity.kinds.length === 0,
  },
] as const;

function missingItems(activity: Row) {
  return MISSING.filter((item) => item.check(activity));
}

export default function ActivityTable({
  activities,
  view = "published",
}: {
  activities: Row[];
  view?: ListView;
}) {
  const [selected, setSelected] = useState<string[]>([]);
  const [menuOpen, setMenuOpen] = useState(false);
  const [pendingKind, setPendingKind] = useState<"enrich" | "delete" | null>(null);
  const [pending, startTransition] = useTransition();
  const menuRef = useRef<HTMLDivElement>(null);
  const allIds = useMemo(() => activities.map((activity) => activity.id), [activities]);
  const allSelected = allIds.length > 0 && selected.length === allIds.length;
  const someSelected = selected.length > 0 && selected.length < allIds.length;
  const next = LIST_HREF[view];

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

  function toggleAll() {
    setSelected(allSelected ? [] : allIds);
  }

  function run(kind: "enrich" | "delete") {
    if (selected.length === 0 || pending) return;
    if (kind === "delete") {
      const count = selected.length;
      if (!window.confirm(count === 1 ? "Slet 1 aktivitet?" : `Slet ${count} aktiviteter?`)) return;
    }
    setMenuOpen(false);
    setPendingKind(kind);
    const formData = new FormData();
    formData.set("next", next);
    for (const id of selected) formData.append("id", id);
    startTransition(() => {
      void (kind === "delete" ? deleteActivities(formData) : enrichActivities(formData));
    });
  }

  return (
    <div>
      <div className="mb-3 flex justify-end">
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
              ? pendingKind === "delete"
                ? "Sletter…"
                : "Beriger…"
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
                  onClick={() => run("enrich")}
                >
                  <Sparkles className="size-4" aria-hidden />
                  Berig med AI
                </button>
                <button
                  type="button"
                  role="menuitem"
                  className="flex w-full items-center gap-2 rounded-xl px-3 py-2.5 text-left text-sm hover:bg-black/5"
                  onClick={() => run("delete")}
                >
                  <Trash2 className="size-4" aria-hidden />
                  Slet
                </button>
              </motion.div>
            ) : null}
          </AnimatePresence>
        </div>
      </div>
      <div className="overflow-x-auto rounded-2xl bg-white">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-black/10">
              <th className="w-10 px-5 py-3">
                <input
                  type="checkbox"
                  className="size-4 accent-black"
                  checked={allSelected}
                  ref={(element) => {
                    if (element) element.indeterminate = someSelected;
                  }}
                  onChange={toggleAll}
                  aria-label="Vælg alle"
                />
              </th>
              <th className="px-5 py-3 font-medium">Navn</th>
              <th className="px-5 py-3 font-medium">Kategori</th>
              <th className="px-5 py-3 text-right font-medium">Mangler</th>
            </tr>
          </thead>
          <tbody>
            {activities.map((activity) => {
              const missing = missingItems(activity);
              return (
                <tr key={activity.id} className="border-b border-black/5 last:border-0">
                  <td className="px-5 py-3">
                    <input
                      type="checkbox"
                      className="size-4 accent-black"
                      checked={selected.includes(activity.id)}
                      onChange={() => toggle(activity.id)}
                      aria-label={`Vælg ${activity.name}`}
                    />
                  </td>
                  <td className="px-5 py-3">
                    <Link href={`/spisebordet/activities/${activity.id}`} className="underline">
                      {activity.name}
                    </Link>
                    {activity.venues?.name ? (
                      <p className="text-xs">{activity.venues.name}</p>
                    ) : null}
                  </td>
                  <td className="px-5 py-3">
                    {activity.categories.length > 0 ? (
                      <div className="flex flex-wrap gap-1.5">
                        {activity.categories.map((category) => (
                          <span
                            key={category}
                            className="rounded-full bg-black/10 px-2 py-0.5 text-xs"
                          >
                            {category}
                          </span>
                        ))}
                      </div>
                    ) : (
                      "—"
                    )}
                  </td>
                  <td className="px-5 py-3">
                    {missing.length > 0 ? (
                      <ul className="flex flex-wrap justify-end gap-1.5">
                        {missing.map((item) => (
                          <li key={item.key}>
                            <span className="inline-flex items-center gap-1 rounded-full bg-black/10 px-2 py-0.5 text-xs">
                              <item.icon className="size-3" aria-hidden />
                              {item.label}
                            </span>
                          </li>
                        ))}
                      </ul>
                    ) : null}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
