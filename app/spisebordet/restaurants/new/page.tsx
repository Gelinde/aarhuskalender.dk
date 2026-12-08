import PageHeader from "@/components/admin/PageHeader";
import RestaurantForm from "@/components/admin/RestaurantForm";
import { listAreas, listCategories, listVenues } from "@/lib/admin/queries";

export default async function NewRestaurantPage() {
  const [venues, areas, cuisines] = await Promise.all([
    listVenues(),
    listAreas(),
    listCategories("cuisine"),
  ]);

  return (
    <main>
      <PageHeader title="Ny restaurant" />
      <RestaurantForm venues={venues} areas={areas} cuisines={cuisines} selectedCuisineIds={[]} />
    </main>
  );
}
