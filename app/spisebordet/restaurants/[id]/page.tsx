import { notFound } from "next/navigation";
import { deleteRestaurant } from "@/app/spisebordet/actions";
import DeleteButton from "@/components/admin/DeleteButton";
import PageHeader from "@/components/admin/PageHeader";
import RestaurantForm from "@/components/admin/RestaurantForm";
import {
  getRestaurant,
  listAreas,
  listCategories,
  listRestaurantCuisineIds,
  listVenues,
} from "@/lib/admin/queries";

export default async function EditRestaurantPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const [restaurant, venues, areas, cuisines, selectedCuisineIds] = await Promise.all([
    getRestaurant(id),
    listVenues(),
    listAreas(),
    listCategories("cuisine"),
    listRestaurantCuisineIds(id),
  ]);

  if (!restaurant) notFound();

  return (
    <main>
      <PageHeader
        title={restaurant.name}
        action={<DeleteButton action={deleteRestaurant} id={restaurant.id} />}
      />
      <RestaurantForm
        restaurant={restaurant}
        venues={venues}
        areas={areas}
        cuisines={cuisines}
        selectedCuisineIds={selectedCuisineIds}
      />
    </main>
  );
}
