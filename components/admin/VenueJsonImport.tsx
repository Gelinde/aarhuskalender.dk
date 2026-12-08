"use client";

import { importVenues } from "@/app/spisebordet/actions";
import JsonImportModal from "@/components/admin/JsonImportModal";
import { VENUE_JSON_EXAMPLE, venueValuesFromObject } from "@/lib/admin/venue-json";
import type { Area } from "@/lib/types";

export default function VenueJsonImport({
  formId,
  areas,
}: {
  formId: string;
  areas: Pick<Area, "id" | "name" | "slug">[];
}) {
  return (
    <JsonImportModal
      formId={formId}
      example={VENUE_JSON_EXAMPLE}
      parse={(item) => venueValuesFromObject(item, areas)}
      importMany={importVenues}
      redirectTo="/spisebordet/venues"
      description="Indsæt et objekt for at udfylde formularen, eller et array for at oprette flere steder på én gang. Koordinater og område hentes automatisk fra adressen ved gem. Tags genbruges hvis de allerede findes."
    />
  );
}
