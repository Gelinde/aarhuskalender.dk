import ActivityForm from "@/components/admin/ActivityForm";
import PageHeader from "@/components/admin/PageHeader";
import { listAllVenueSources, listCategories, listVenues } from "@/lib/admin/queries";

export default async function NewActivityPage() {
  const [venues, categories, venueSources] = await Promise.all([
    listVenues(),
    listCategories("activity"),
    listAllVenueSources(),
  ]);

  return (
    <main>
      <PageHeader title="Ny aktivitet" />
      <ActivityForm
        venues={venues}
        categories={categories}
        selectedCategoryIds={[]}
        venueSources={venueSources}
      />
    </main>
  );
}
