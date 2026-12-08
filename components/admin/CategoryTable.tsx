"use client";

import { AnimatePresence, motion } from "framer-motion";
import { ChevronDown, FileText, Heading, List, Sparkles, TextSearch, Trash2 } from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { deleteCategories, enrichCategories } from "@/app/spisebordet/actions";
import { categoryPageGaps } from "@/lib/public/category-copy";
import { ACTIVITY_KINDS, type CategoryPage, type CategoryScope } from "@/lib/types";

const ease = [0.22, 1, 0.36, 1] as const;

type Row = {
  id: string;
  name: string;
  slug: string;
  scope: CategoryScope;
  pages: CategoryPage[];
};

const MISSING = [
  {
    key: "title",
    label: "Titel",
    icon: Heading,
    check: (gaps: ReturnType<typeof categoryGaps>) => gaps.title,
  },
  {
    key: "description",
    label: "Tekst",
    icon: FileText,
    check: (gaps: ReturnType<typeof categoryGaps>) => gaps.description,
  },
  {
    key: "seo",
    label: "SEO",
    icon: TextSearch,
    check: (gaps: ReturnType<typeof categoryGaps>) => gaps.seo,
  },
  {
    key: "sections",
    label: "Afsnit",
    icon: List,
    check: (gaps: ReturnType<typeof categoryGaps>) => gaps.sections,
  },
] as const;

function categoryGaps(category: Row) {
  if (category.scope !== "activity") {
    return { title: false, description: false, seo: false, sections: false };
  }
  const byKind = new Map(category.pages.map((page) => [page.kind, page]));
  return ACTIVITY_KINDS.reduce(
    (gaps, kind) => {
      const pageGaps = categoryPageGaps(byKind.get(kind.value));
      return {
        title: gaps.title || pageGaps.title,
        description: gaps.description || pageGaps.description,
        seo: gaps.seo || pageGaps.seo,
        sections: gaps.sections || pageGaps.sections,
      };
    },
    { title: false, description: false, seo: false, sections: false },
  );
}

export default function CategoryTable({
  categories,
  scope,
}: {
  categories: Row[];
  scope: CategoryScope;
}) {
  const [selected, setSelected] = useState<string[]>([]);
  const [menuOpen, setMenuOpen] = useState(false);
  const [pendingKind, setPendingKind] = useState<"enrich" | "delete" | null>(null);
  const [pending, startTransition] = useTransition();
  const menuRef = useRef<HTMLDivElement>(null);
  const allIds = useMemo(() => categories.map((category) => category.id), [categories]);
  const allSelected = allIds.length > 0 && selected.length === allIds.length;
  const someSelected = selected.length > 0 && selected.length < allIds.length;
  const next =
    scope === "cuisine" ? "/spisebordet/categories?scope=cuisine" : "/spisebordet/categories";
  const canEnrich = scope === "activity";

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
      if (!window.confirm(count === 1 ? "Slet 1 kategori?" : `Slet ${count} kategorier?`)) return;
    }
    setMenuOpen(false);
    setPendingKind(kind);
    const formData = new FormData();
    formData.set("next", next);
    for (const id of selected) formData.append("id", id);
    startTransition(() => {
      void (kind === "delete" ? deleteCategories(formData) : enrichCategories(formData));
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
                {canEnrich ? (
                  <button
                    type="button"
                    role="menuitem"
                    className="flex w-full items-center gap-2 rounded-xl px-3 py-2.5 text-left text-sm hover:bg-black/5"
                    onClick={() => run("enrich")}
                  >
                    <Sparkles className="size-4" aria-hidden />
                    Berig med AI
                  </button>
                ) : null}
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
              <th className="px-5 py-3 font-medium">Slug</th>
              {canEnrich ? <th className="px-5 py-3 text-right font-medium">Mangler</th> : null}
            </tr>
          </thead>
          <tbody>
            {categories.map((category) => {
              const gaps = categoryGaps(category);
              const missing = MISSING.filter((item) => item.check(gaps));
              return (
                <tr key={category.id} className="border-b border-black/5 last:border-0">
                  <td className="px-5 py-3">
                    <input
                      type="checkbox"
                      className="size-4 accent-black"
                      checked={selected.includes(category.id)}
                      onChange={() => toggle(category.id)}
                      aria-label={`Vælg ${category.name}`}
                    />
                  </td>
                  <td className="px-5 py-3">
                    <Link href={`/spisebordet/categories/${category.id}`} className="underline">
                      {category.name}
                    </Link>
                  </td>
                  <td className="px-5 py-3">{category.slug}</td>
                  {canEnrich ? (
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
                  ) : null}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
