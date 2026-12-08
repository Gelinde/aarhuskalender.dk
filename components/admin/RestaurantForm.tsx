import { saveRestaurant } from "@/app/spisebordet/actions";
import CoverUpload from "@/components/admin/CoverUpload";
import { Checkbox, Field, Select } from "@/components/admin/Field";
import { areaOptions } from "@/lib/areas";
import type { Area, Category, Restaurant, Venue } from "@/lib/types";
import { PUBLISH_STATUSES } from "@/lib/types";

export default function RestaurantForm({
  restaurant,
  venues,
  areas,
  cuisines,
  selectedCuisineIds,
}: {
  restaurant?: Restaurant;
  venues: Venue[];
  areas: Area[];
  cuisines: Category[];
  selectedCuisineIds: string[];
}) {
  const action = saveRestaurant.bind(null, restaurant?.id ?? null);

  return (
    <form action={action} className="flex flex-col gap-5 rounded-2xl bg-white p-6">
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Navn" name="name" defaultValue={restaurant?.name} required />
        <Select
          label="Status"
          name="status"
          defaultValue={restaurant?.status ?? "draft"}
          required
          options={PUBLISH_STATUSES}
        />
        <Field
          label="Bedømmelse (0–10)"
          name="rating"
          type="number"
          step="0.1"
          defaultValue={restaurant?.rating ?? 8}
          required
        />
      </div>

      <Field label="Kort tekst" required>
        <textarea
          name="excerpt"
          required
          rows={3}
          className="admin-input"
          defaultValue={restaurant?.excerpt ?? ""}
        />
      </Field>

      <Field label="Anmeldelse" required>
        <textarea
          name="body"
          required
          rows={8}
          className="admin-input"
          defaultValue={restaurant?.body ?? ""}
        />
      </Field>

      <CoverUpload defaultValue={restaurant?.cover_image_url ?? ""} required />

      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Adresse" name="address" defaultValue={restaurant?.address} required />
        <Field label="Postnr." name="postal_code" defaultValue={restaurant?.postal_code} />
        <Field label="By" name="city" defaultValue={restaurant?.city ?? "Aarhus"} required />
        <Select
          label="Område"
          name="area_id"
          defaultValue={restaurant?.area_id ?? ""}
          options={areaOptions(areas)}
        />
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <Field
          label="Typisk pris (DKK)"
          name="price_amount"
          type="number"
          step="1"
          defaultValue={restaurant?.price_amount}
        />
        <Select
          label="Prisniveau"
          name="price_level"
          defaultValue={restaurant?.price_level?.toString() ?? ""}
          options={[
            { value: "", label: "Ikke sat" },
            { value: "1", label: "1" },
            { value: "2", label: "2" },
            { value: "3", label: "3" },
            { value: "4", label: "4" },
          ]}
        />
        <Field
          label="Besøgt den"
          name="visited_on"
          type="date"
          defaultValue={restaurant?.visited_on ?? ""}
        />
        <Select
          label="Tilknyttet sted"
          name="venue_id"
          defaultValue={restaurant?.venue_id ?? ""}
          options={[
            { value: "", label: "Intet (valgfrit)" },
            ...venues.map((venue) => ({ value: venue.id, label: venue.name })),
          ]}
        />
        <Field label="Wolt-link" name="wolt_url" type="url" defaultValue={restaurant?.wolt_url} />
      </div>

      <Checkbox label="Wolt" name="wolt" defaultChecked={restaurant?.wolt} />

      <fieldset>
        <legend className="mb-2 text-sm font-medium">Køkken</legend>
        <div className="flex flex-col">
          {cuisines.map((cuisine) => (
            <label key={cuisine.id} className="flex items-center gap-2 py-1">
              <input
                type="checkbox"
                name="cuisine_ids"
                value={cuisine.id}
                defaultChecked={selectedCuisineIds.includes(cuisine.id)}
                className="size-4 accent-black"
              />
              <span className="text-sm">{cuisine.name}</span>
            </label>
          ))}
        </div>
      </fieldset>

      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="SEO-titel" name="seo_title" defaultValue={restaurant?.seo_title} />
        <Field
          label="SEO-beskrivelse"
          name="seo_description"
          defaultValue={restaurant?.seo_description}
        />
      </div>

      <button type="submit" className="btn self-start">
        {restaurant ? "Gem" : "Opret"}
      </button>
    </form>
  );
}
