import { saveVenue } from "@/app/spisebordet/actions";
import OpeningHoursFields from "@/components/admin/OpeningHoursFields";
import { Field, Select } from "@/components/admin/Field";
import VenueTagsField from "@/components/admin/VenueTagsField";
import { areaOptions } from "@/lib/areas";
import type { Area, OpeningHour, Venue, VenueTag } from "@/lib/types";

export default function VenueForm({
  venue,
  hours,
  areas,
  tagSuggestions = [],
}: {
  venue?: Venue;
  hours?: OpeningHour[];
  areas: Area[];
  tagSuggestions?: VenueTag[];
}) {
  const action = saveVenue.bind(null, venue?.id ?? null);

  return (
    <form id="venue-form" action={action} className="flex flex-col gap-5 rounded-2xl bg-white p-6">
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Navn" name="name" defaultValue={venue?.name} required />
        <Field label="Adresse" name="address" defaultValue={venue?.address} required />
        <Field label="Postnr." name="postal_code" defaultValue={venue?.postal_code} />
        <Field label="By" name="city" defaultValue={venue?.city ?? "Aarhus"} required />
        <Select
          label="Område"
          name="area_id"
          defaultValue={venue?.area_id ?? ""}
          options={areaOptions(areas)}
        />
        <Field label="Website" name="website" type="url" defaultValue={venue?.website} />
        <Field label="Telefon" name="phone" defaultValue={venue?.phone} />
        <VenueTagsField
          tags={(venue?.tags ?? []).map((tag) => tag.name)}
          suggestions={tagSuggestions}
        />
      </div>
      <OpeningHoursFields hours={hours} />
      <button type="submit" className="btn self-start">
        {venue ? "Gem" : "Opret"}
      </button>
    </form>
  );
}
