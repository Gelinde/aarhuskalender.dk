"use client";

import { useMemo, useState } from "react";
import PlaceCard from "@/components/PlaceCard";
import PlaceFilters from "@/components/PlaceFilters";
import type { Place } from "@/lib/places";

export default function PlaceListing({
  places,
  cuisines,
  emptyLabel = "Ingen anmeldelser endnu.",
}: {
  places: Place[];
  cuisines: string[];
  emptyLabel?: string;
}) {
  const [selectedCuisines, setSelectedCuisines] = useState<string[]>([]);
  const [selectedPriceLevels, setSelectedPriceLevels] = useState<string[]>([]);
  const [woltOnly, setWoltOnly] = useState(false);

  const filtered = useMemo(
    () =>
      places.filter((place) => {
        if (
          selectedCuisines.length > 0 &&
          !place.categories.some((cuisine) => selectedCuisines.includes(cuisine))
        ) {
          return false;
        }
        if (
          selectedPriceLevels.length > 0 &&
          (place.priceLevel == null ||
            !selectedPriceLevels.includes(String(place.priceLevel)))
        ) {
          return false;
        }
        if (woltOnly && !place.wolt) return false;
        return true;
      }),
    [places, selectedCuisines, selectedPriceLevels, woltOnly],
  );

  return (
    <div className="mt-10 grid items-start gap-element lg:grid-cols-[20rem_1fr] lg:gap-10">
      <aside className="lg:sticky lg:top-32">
        <PlaceFilters
          cuisines={cuisines}
          selectedCuisines={selectedCuisines}
          onCuisinesChange={setSelectedCuisines}
          selectedPriceLevels={selectedPriceLevels}
          onPriceLevelsChange={setSelectedPriceLevels}
          woltOnly={woltOnly}
          onWoltOnlyChange={setWoltOnly}
        />
      </aside>

      {filtered.length > 0 ? (
        <ul className="mx-auto grid w-full max-w-5xl grid-cols-1 gap-element">
          {filtered.map((place) => (
            <li key={place.id}>
              <PlaceCard place={place} />
            </li>
          ))}
        </ul>
      ) : (
        <p>{places.length > 0 ? "Ingen steder matcher filtrene." : emptyLabel}</p>
      )}
    </div>
  );
}
