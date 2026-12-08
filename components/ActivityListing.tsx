"use client";

import { useMemo, useState } from "react";
import ActivityCard, { type ActivityCardLayout } from "@/components/ActivityCard";
import ActivityFilters from "@/components/ActivityFilters";
import type { FeaturedEvent } from "@/lib/events";
import { matchesWhenFilter, type WhenFilter } from "@/lib/public/format";
import type { ActivityKind } from "@/lib/types";

export default function ActivityListing({
  activities,
  categories,
  activeSlug = null,
  emptyLabel = "Ingen aktiviteter endnu.",
  showDates = true,
  showKinds = false,
}: {
  activities: FeaturedEvent[];
  categories: { slug: string; name: string }[];
  activeSlug?: string | null;
  emptyLabel?: string;
  showDates?: boolean;
  showKinds?: boolean;
}) {
  const [layout, setLayout] = useState<ActivityCardLayout>("list");
  const [selectedKinds, setSelectedKinds] = useState<ActivityKind[]>([]);
  const [selectedCategories, setSelectedCategories] = useState<string[]>(
    activeSlug ? [activeSlug] : [],
  );
  const [selectedPrices, setSelectedPrices] = useState<string[]>([]);
  const [selectedWhen, setSelectedWhen] = useState<WhenFilter | null>(null);

  const filtered = useMemo(
    () =>
      activities
        .filter((activity) => {
          if (
            selectedKinds.length > 0 &&
            !activity.kinds.some((kind) => selectedKinds.includes(kind))
          ) {
            return false;
          }
          if (
            selectedCategories.length > 0 &&
            !activity.categorySlugs.some((slug) => selectedCategories.includes(slug))
          ) {
            return false;
          }
          if (showDates && selectedWhen && !matchesWhenFilter(activity, selectedWhen)) {
            return false;
          }
          if (selectedPrices.length > 0) {
            const isFree = activity.price === "Gratis";
            const isPaid = Boolean(activity.price) && !isFree;
            const matchesGratis = selectedPrices.includes("gratis") && isFree;
            const matchesPaid = selectedPrices.includes("betalt") && isPaid;
            if (!matchesGratis && !matchesPaid) return false;
          }
          return true;
        })
        .sort((a, b) => {
          const diff = (a.sortAt ?? Number.POSITIVE_INFINITY) - (b.sortAt ?? Number.POSITIVE_INFINITY);
          if (diff !== 0) return diff;
          return a.name.localeCompare(b.name, "da");
        }),
    [activities, selectedCategories, selectedKinds, selectedPrices, selectedWhen, showDates],
  );

  return (
    <div className="mt-10 grid items-start gap-element lg:grid-cols-[20rem_1fr] lg:gap-10">
      <aside className="lg:sticky lg:top-32">
        <ActivityFilters
          categories={categories}
          selectedCategories={selectedCategories}
          onCategoriesChange={setSelectedCategories}
          selectedKinds={selectedKinds}
          onKindsChange={setSelectedKinds}
          selectedPrices={selectedPrices}
          onPricesChange={setSelectedPrices}
          selectedWhen={selectedWhen}
          onWhenChange={setSelectedWhen}
          layout={layout}
          onLayoutChange={setLayout}
          showDates={showDates}
          showKinds={showKinds}
        />
      </aside>

      {filtered.length > 0 ? (
        <ul
          className={
            layout === "list"
              ? "grid gap-element"
              : "grid grid-cols-2 gap-2 xl:grid-cols-3 [&>li:nth-child(-n+2):nth-child(odd)_article]:rounded-tl-3xl [&>li:nth-child(-n+2):nth-child(even)_article]:rounded-tr-3xl [&>li:nth-last-child(-n+2):nth-child(odd)_article]:rounded-bl-3xl [&>li:nth-last-child(-n+2):nth-child(even)_article]:rounded-br-3xl xl:[&_article]:rounded-3xl"
          }
        >
          {filtered.map((activity) => (
            <li key={activity.id}>
              <ActivityCard
                activity={activity}
                layout={layout}
                className={layout === "grid" ? "rounded-none" : undefined}
              />
            </li>
          ))}
        </ul>
      ) : (
        <p>{activities.length > 0 ? "Ingen matcher filtrene." : emptyLabel}</p>
      )}
    </div>
  );
}
