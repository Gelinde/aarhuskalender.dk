import Link from "next/link";
import { saveCategory } from "@/app/spisebordet/actions";
import CategoryTable from "@/components/admin/CategoryTable";
import { Field, Select } from "@/components/admin/Field";
import PageHeader from "@/components/admin/PageHeader";
import { listCategoriesWithPages } from "@/lib/admin/queries";
import type { CategoryScope } from "@/lib/types";

const VIEWS = [
  { scope: "activity", label: "Aktiviteter", href: "/spisebordet/categories" },
  { scope: "cuisine", label: "Køkkener", href: "/spisebordet/categories?scope=cuisine" },
] as const;

export const maxDuration = 300;

export default async function AdminCategoriesPage({
  searchParams,
}: {
  searchParams: Promise<{ scope?: string | string[] }>;
}) {
  const params = await searchParams;
  const scopeValue = Array.isArray(params.scope) ? params.scope[0] : params.scope;
  const scope: CategoryScope = scopeValue === "cuisine" ? "cuisine" : "activity";
  const categories = await listCategoriesWithPages(scope);

  return (
    <main>
      <PageHeader title="Kategorier" />

      <form action={saveCategory} className="mb-10 flex flex-col gap-5 rounded-2xl bg-white p-6">
        <p className="font-heading text-lg font-bold tracking-wide">Ny kategori</p>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Navn" name="name" required />
          <Select
            label="Type"
            name="scope"
            required
            defaultValue={scope}
            options={[
              { value: "activity", label: "Aktivitet" },
              { value: "cuisine", label: "Køkken" },
            ]}
          />
          <Field label="Rækkefølge" name="sort_order" type="number" defaultValue={0} />
        </div>
        <button type="submit" className="btn self-start">
          Tilføj
        </button>
      </form>

      <nav className="mb-6 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm" aria-label="Type">
        {VIEWS.map((item, index) => {
          const selected = scope === item.scope;
          return (
            <span key={item.scope} className="flex items-center gap-3">
              {index > 0 ? <span aria-hidden>·</span> : null}
              {selected ? (
                <span aria-current="page" className="font-medium">
                  {item.label}
                </span>
              ) : (
                <Link href={item.href} className="underline">
                  {item.label}
                </Link>
              )}
            </span>
          );
        })}
      </nav>

      {categories.length === 0 ? (
        <p>{scope === "cuisine" ? "Ingen køkkener." : "Ingen aktivitetskategorier."}</p>
      ) : (
        <CategoryTable categories={categories} scope={scope} />
      )}
    </main>
  );
}
