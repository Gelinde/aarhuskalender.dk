import PageHeader from "@/components/admin/PageHeader";
import VenueForm from "@/components/admin/VenueForm";
import { listAreas, listVenueTags } from "@/lib/admin/queries";

export default async function NewVenuePage() {
  const [areas, tagSuggestions] = await Promise.all([listAreas(), listVenueTags()]);

  return (
    <main>
      <PageHeader title="Nyt sted" />
      <VenueForm areas={areas} tagSuggestions={tagSuggestions} />
    </main>
  );
}
