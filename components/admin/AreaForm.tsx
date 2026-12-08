import { saveArea } from "@/app/spisebordet/actions";
import { Field } from "@/components/admin/Field";
import type { Area } from "@/lib/types";

export default function AreaForm({ area }: { area?: Area }) {
  const action = saveArea.bind(null, area?.id ?? null);

  return (
    <form action={action} className="flex flex-col gap-5 rounded-2xl bg-white p-6">
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Navn" name="name" defaultValue={area?.name} required />
        <Field
          label="Rækkefølge"
          name="sort_order"
          type="number"
          defaultValue={area?.sort_order ?? 0}
        />
      </div>

      <Field label="Kort tekst">
        <textarea
          name="excerpt"
          rows={3}
          className="admin-input"
          defaultValue={area?.excerpt ?? ""}
        />
      </Field>

      <Field label="Brødtekst">
        <textarea name="body" rows={8} className="admin-input" defaultValue={area?.body ?? ""} />
      </Field>

      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="SEO-titel" name="seo_title" defaultValue={area?.seo_title} />
        <Field
          label="SEO-beskrivelse"
          name="seo_description"
          defaultValue={area?.seo_description}
        >
          <textarea
            name="seo_description"
            rows={3}
            className="admin-input"
            defaultValue={area?.seo_description ?? ""}
          />
        </Field>
      </div>

      <button type="submit" className="btn self-start">
        {area ? "Gem" : "Opret"}
      </button>
    </form>
  );
}
