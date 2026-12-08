"use client";

import { FilterBox, FilterCheck, FilterDrawer, StaggerBlock } from "@/components/FilterUi";

const PRICE_LEVELS = [
  { value: "1", label: "1" },
  { value: "2", label: "2" },
  { value: "3", label: "3" },
  { value: "4", label: "4" },
];

function toggleValue(values: string[], value: string) {
  return values.includes(value) ? values.filter((item) => item !== value) : [...values, value];
}

function FilterForm({
  cuisines,
  selectedCuisines,
  onCuisinesChange,
  selectedPriceLevels,
  onPriceLevelsChange,
  woltOnly,
  onWoltOnlyChange,
  stagger = false,
}: {
  cuisines: string[];
  selectedCuisines: string[];
  onCuisinesChange: (values: string[]) => void;
  selectedPriceLevels: string[];
  onPriceLevelsChange: (values: string[]) => void;
  woltOnly: boolean;
  onWoltOnlyChange: (value: boolean) => void;
  stagger?: boolean;
}) {
  return (
    <form className="flex flex-col gap-3" onSubmit={(event) => event.preventDefault()}>
      {cuisines.length > 0 ? (
        <StaggerBlock index={1} enabled={stagger}>
          <FilterBox title="Køkken">
            <div className="flex flex-col">
              {cuisines.map((cuisine) => (
                <FilterCheck
                  key={cuisine}
                  name="kokken"
                  value={cuisine}
                  checked={selectedCuisines.includes(cuisine)}
                  onCheckedChange={() => onCuisinesChange(toggleValue(selectedCuisines, cuisine))}
                >
                  {cuisine}
                </FilterCheck>
              ))}
            </div>
          </FilterBox>
        </StaggerBlock>
      ) : null}
      <StaggerBlock index={2} enabled={stagger}>
        <FilterBox title="Pris" defaultOpen={false}>
          <div className="flex flex-col">
            {PRICE_LEVELS.map((level) => (
              <FilterCheck
                key={level.value}
                name="pris"
                value={level.value}
                checked={selectedPriceLevels.includes(level.value)}
                onCheckedChange={() =>
                  onPriceLevelsChange(toggleValue(selectedPriceLevels, level.value))
                }
              >
                {level.label}
              </FilterCheck>
            ))}
          </div>
        </FilterBox>
      </StaggerBlock>
      <StaggerBlock index={3} enabled={stagger}>
        <FilterBox title="Andet" defaultOpen={false}>
          <div className="flex flex-col">
            <FilterCheck
              name="andet"
              value="wolt"
              checked={woltOnly}
              onCheckedChange={onWoltOnlyChange}
            >
              Wolt
            </FilterCheck>
          </div>
        </FilterBox>
      </StaggerBlock>
    </form>
  );
}

export default function PlaceFilters({
  cuisines,
  selectedCuisines,
  onCuisinesChange,
  selectedPriceLevels,
  onPriceLevelsChange,
  woltOnly,
  onWoltOnlyChange,
}: {
  cuisines: string[];
  selectedCuisines: string[];
  onCuisinesChange: (values: string[]) => void;
  selectedPriceLevels: string[];
  onPriceLevelsChange: (values: string[]) => void;
  woltOnly: boolean;
  onWoltOnlyChange: (value: boolean) => void;
}) {
  return (
    <FilterDrawer>
      {(stagger) => (
        <FilterForm
          cuisines={cuisines}
          selectedCuisines={selectedCuisines}
          onCuisinesChange={onCuisinesChange}
          selectedPriceLevels={selectedPriceLevels}
          onPriceLevelsChange={onPriceLevelsChange}
          woltOnly={woltOnly}
          onWoltOnlyChange={onWoltOnlyChange}
          stagger={stagger}
        />
      )}
    </FilterDrawer>
  );
}
