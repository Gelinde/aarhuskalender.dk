"use client";

import { LayoutGrid, List } from "lucide-react";
import type { ReactNode } from "react";
import type { ActivityCardLayout } from "@/components/ActivityCard";
import CategoryList from "@/components/CategoryList";
import { FilterCheck, FilterDrawer, StaggerBlock } from "@/components/FilterUi";
import { KIND_HUBS } from "@/lib/public/hubs";
import type { WhenFilter } from "@/lib/public/format";
import { ACTIVITY_KINDS, type ActivityKind } from "@/lib/types";

function toggleValue<T extends string>(values: T[], value: T) {
  return values.includes(value) ? values.filter((item) => item !== value) : [...values, value];
}

function ToggleButton({
  pressed,
  onClick,
  children,
}: {
  pressed: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      onClick={onClick}
      className={`flex w-full cursor-pointer items-center justify-center gap-2 rounded-2xl px-3 py-3 text-sm font-medium ${
        pressed ? "bg-black text-white" : "hover:bg-black/5"
      }`}
    >
      {children}
    </button>
  );
}

const WHEN_OPTIONS: { value: WhenFilter; label: string }[] = [
  { value: "today", label: "I dag" },
  { value: "week", label: "Denne uge" },
  { value: "month", label: "Denne måned" },
];

function FilterForm({
  categories,
  selectedCategories,
  onCategoriesChange,
  selectedKinds,
  onKindsChange,
  selectedPrices,
  onPricesChange,
  selectedWhen,
  onWhenChange,
  layout,
  onLayoutChange,
  showDates = true,
  showKinds = false,
  stagger = false,
}: {
  categories: { slug: string; name: string }[];
  selectedCategories: string[];
  onCategoriesChange: (values: string[]) => void;
  selectedKinds: ActivityKind[];
  onKindsChange: (values: ActivityKind[]) => void;
  selectedPrices: string[];
  onPricesChange: (values: string[]) => void;
  selectedWhen: WhenFilter | null;
  onWhenChange: (value: WhenFilter | null) => void;
  layout: ActivityCardLayout;
  onLayoutChange: (layout: ActivityCardLayout) => void;
  showDates?: boolean;
  showKinds?: boolean;
  stagger?: boolean;
}) {
  const categoryIndex = showKinds ? 3 : 2;
  const whenIndex = categoryIndex + 1;
  const priceIndex = showDates ? whenIndex + 1 : categoryIndex + 1;

  return (
    <form className="flex flex-col gap-3" onSubmit={(event) => event.preventDefault()}>
      <StaggerBlock index={1} enabled={stagger}>
        <div className="rounded-3xl bg-white p-3">
          <p className="px-3 pt-2 pb-3 font-heading text-xl font-bold tracking-wide">Visning</p>
          <div className="grid grid-cols-2 gap-2">
            <ToggleButton pressed={layout === "list"} onClick={() => onLayoutChange("list")}>
              <List className="size-4" aria-hidden />
              Liste
            </ToggleButton>
            <ToggleButton pressed={layout === "grid"} onClick={() => onLayoutChange("grid")}>
              <LayoutGrid className="size-4" aria-hidden />
              Kort
            </ToggleButton>
          </div>
        </div>
      </StaggerBlock>
      {showKinds ? (
        <StaggerBlock index={2} enabled={stagger}>
          <div className="rounded-3xl bg-white p-3">
            <p className="px-3 pt-2 pb-3 font-heading text-xl font-bold tracking-wide">Type</p>
            <div className="flex flex-col">
              {ACTIVITY_KINDS.map((kind) => (
                <FilterCheck
                  key={kind.value}
                  name="type"
                  value={kind.value}
                  checked={selectedKinds.includes(kind.value)}
                  onCheckedChange={() => onKindsChange(toggleValue(selectedKinds, kind.value))}
                >
                  {KIND_HUBS[kind.value].label}
                </FilterCheck>
              ))}
            </div>
          </div>
        </StaggerBlock>
      ) : null}
      <StaggerBlock index={categoryIndex} enabled={stagger}>
        <CategoryList
          categories={categories}
          selectedSlugs={selectedCategories}
          onChange={onCategoriesChange}
        />
      </StaggerBlock>
      {showDates ? (
        <StaggerBlock index={whenIndex} enabled={stagger}>
          <div className="rounded-3xl bg-white p-3">
            <p className="px-3 pt-2 pb-3 font-heading text-xl font-bold tracking-wide">Hvornår?</p>
            <div className="flex flex-col">
              {WHEN_OPTIONS.map((option) => (
                <FilterCheck
                  key={option.value}
                  name="naar"
                  value={option.value}
                  checked={selectedWhen === option.value}
                  onCheckedChange={() =>
                    onWhenChange(selectedWhen === option.value ? null : option.value)
                  }
                >
                  {option.label}
                </FilterCheck>
              ))}
            </div>
          </div>
        </StaggerBlock>
      ) : null}
      <StaggerBlock index={priceIndex} enabled={stagger}>
        <div className="rounded-3xl bg-white p-3">
          <p className="px-3 pt-2 pb-3 font-heading text-xl font-bold tracking-wide">Pris</p>
          <div className="flex flex-col">
            <FilterCheck
              name="pris"
              value="gratis"
              checked={selectedPrices.includes("gratis")}
              onCheckedChange={() => onPricesChange(toggleValue(selectedPrices, "gratis"))}
            >
              Gratis
            </FilterCheck>
            <FilterCheck
              name="pris"
              value="betalt"
              checked={selectedPrices.includes("betalt")}
              onCheckedChange={() => onPricesChange(toggleValue(selectedPrices, "betalt"))}
            >
              Betalt
            </FilterCheck>
          </div>
        </div>
      </StaggerBlock>
    </form>
  );
}

export default function ActivityFilters({
  categories,
  selectedCategories,
  onCategoriesChange,
  selectedKinds,
  onKindsChange,
  selectedPrices,
  onPricesChange,
  selectedWhen,
  onWhenChange,
  layout,
  onLayoutChange,
  showDates = true,
  showKinds = false,
}: {
  categories: { slug: string; name: string }[];
  selectedCategories: string[];
  onCategoriesChange: (values: string[]) => void;
  selectedKinds: ActivityKind[];
  onKindsChange: (values: ActivityKind[]) => void;
  selectedPrices: string[];
  onPricesChange: (values: string[]) => void;
  selectedWhen: WhenFilter | null;
  onWhenChange: (value: WhenFilter | null) => void;
  layout: ActivityCardLayout;
  onLayoutChange: (layout: ActivityCardLayout) => void;
  showDates?: boolean;
  showKinds?: boolean;
}) {
  return (
    <FilterDrawer>
      {(stagger) => (
        <FilterForm
          categories={categories}
          selectedCategories={selectedCategories}
          onCategoriesChange={onCategoriesChange}
          selectedKinds={selectedKinds}
          onKindsChange={onKindsChange}
          selectedPrices={selectedPrices}
          onPricesChange={onPricesChange}
          selectedWhen={selectedWhen}
          onWhenChange={onWhenChange}
          layout={layout}
          onLayoutChange={onLayoutChange}
          showDates={showDates}
          showKinds={showKinds}
          stagger={stagger}
        />
      )}
    </FilterDrawer>
  );
}
