import { updateCategory } from "@/app/spisebordet/actions";
import { Field } from "@/components/admin/Field";
import SeoSectionsField from "@/components/admin/SeoSectionsField";
import { KIND_HUBS } from "@/lib/public/hubs";
import { ACTIVITY_KINDS, type ActivityKind, type Category, type CategoryPage } from "@/lib/types";

export default function CategoryForm({
  category,
  pages,
}: {
  category: Category;
  pages: CategoryPage[];
}) {
  const action = updateCategory.bind(null, category.id);
  const byKind = new Map(pages.map((page) => [page.kind, page]));

  return (
    <form action={action} className="flex flex-col gap-5">
      <div className="flex flex-col gap-5 rounded-2xl bg-white p-6">
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Navn" name="name" defaultValue={category.name} required />
          <Field
            label="Rækkefølge"
            name="sort_order"
            type="number"
            defaultValue={category.sort_order}
          />
        </div>
      </div>

      {category.scope === "activity"
        ? ACTIVITY_KINDS.map((kind) => (
            <HubFields
              key={kind.value}
              kind={kind.value}
              slug={category.slug}
              page={byKind.get(kind.value)}
            />
          ))
        : null}

      <button type="submit" className="btn self-start">
        Gem
      </button>
    </form>
  );
}

function HubFields({
  kind,
  slug,
  page,
}: {
  kind: ActivityKind;
  slug: string;
  page?: CategoryPage;
}) {
  const hub = KIND_HUBS[kind];
  const prefix = `page_${kind}`;

  return (
    <div className="flex flex-col gap-5 rounded-2xl bg-white p-6">
      <div>
        <p className="font-heading text-lg font-bold tracking-wide">{hub.label}</p>
        <p className="mt-1 text-sm">
          Vises på {hub.path}/{slug}
        </p>
      </div>
      <Field label="Titel" name={`${prefix}_title`} defaultValue={page?.title} />
      <Field label="Beskrivelse">
        <textarea
          name={`${prefix}_description`}
          rows={3}
          className="admin-input"
          defaultValue={page?.description ?? ""}
        />
        <span className="mt-1.5 block text-sm">
          Brug [COUNT] for antal aktiviteter i kategorien.
        </span>
      </Field>
      <SeoSectionsField name={`${prefix}_body`} defaultValue={page?.body ?? ""} />
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="SEO-titel" name={`${prefix}_seo_title`} defaultValue={page?.seo_title} />
        <Field label="SEO-beskrivelse">
          <textarea
            name={`${prefix}_seo_description`}
            rows={3}
            className="admin-input"
            defaultValue={page?.seo_description ?? ""}
          />
        </Field>
      </div>
    </div>
  );
}
