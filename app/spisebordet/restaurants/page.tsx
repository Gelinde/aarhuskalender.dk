import Link from "next/link";
import { deleteRestaurant } from "@/app/spisebordet/actions";
import DeleteButton from "@/components/admin/DeleteButton";
import PageHeader from "@/components/admin/PageHeader";
import { listRestaurants } from "@/lib/admin/queries";
import { PUBLISH_STATUSES } from "@/lib/types";

export default async function AdminRestaurantsPage() {
  const restaurants = await listRestaurants();

  return (
    <main>
      <PageHeader
        title="Mad & drikke"
        action={{ href: "/spisebordet/restaurants/new", label: "Ny restaurant" }}
      />
      {restaurants.length === 0 ? (
        <p>Ingen restauranter endnu.</p>
      ) : (
        <div className="overflow-x-auto rounded-2xl bg-white">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-black/10">
                <th className="px-5 py-3 font-medium">Navn</th>
                <th className="px-5 py-3 font-medium">Bedømmelse</th>
                <th className="px-5 py-3 font-medium">Adresse</th>
                <th className="px-5 py-3 font-medium">Status</th>
                <th className="px-5 py-3 font-medium" />
              </tr>
            </thead>
            <tbody>
              {restaurants.map((restaurant) => (
                <tr key={restaurant.id} className="border-b border-black/5 last:border-0">
                  <td className="px-5 py-3">
                    <Link href={`/spisebordet/restaurants/${restaurant.id}`} className="underline">
                      {restaurant.name}
                    </Link>
                  </td>
                  <td className="px-5 py-3">
                    {Number(restaurant.rating).toLocaleString("da-DK", {
                      minimumFractionDigits: 1,
                      maximumFractionDigits: 1,
                    })}
                  </td>
                  <td className="px-5 py-3">{restaurant.address}</td>
                  <td className="px-5 py-3">
                    {PUBLISH_STATUSES.find((status) => status.value === restaurant.status)?.label}
                  </td>
                  <td className="px-5 py-3 text-right">
                    <DeleteButton action={deleteRestaurant} id={restaurant.id} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </main>
  );
}
