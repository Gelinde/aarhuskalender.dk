import { FilterCheck } from "@/components/FilterUi";

function toggleValue(values: string[], value: string) {
  return values.includes(value) ? values.filter((item) => item !== value) : [...values, value];
}

export default function CategoryList({
  categories,
  selectedSlugs,
  onChange,
}: {
  categories: { slug: string; name: string }[];
  selectedSlugs: string[];
  onChange: (values: string[]) => void;
}) {
  if (categories.length === 0) return null;

  return (
    <div className="rounded-3xl bg-white p-3">
      <p className="px-3 pt-2 pb-3 font-heading text-xl font-bold tracking-wide">Kategori</p>
      <div className="flex flex-col">
        {categories.map((category) => (
          <FilterCheck
            key={category.slug}
            name="kategori"
            value={category.slug}
            checked={selectedSlugs.includes(category.slug)}
            onCheckedChange={() => onChange(toggleValue(selectedSlugs, category.slug))}
          >
            {category.name}
          </FilterCheck>
        ))}
      </div>
    </div>
  );
}
