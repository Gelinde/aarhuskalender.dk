"use client";

import { importOccurrences } from "@/app/spisebordet/actions";
import JsonImportModal from "@/components/admin/JsonImportModal";
import { DATES_JSON_EXAMPLE } from "@/lib/admin/activity-json";

export default function OccurrenceJsonImport({ activityId }: { activityId: string }) {
  return (
    <JsonImportModal
      example={DATES_JSON_EXAMPLE}
      importMany={importOccurrences.bind(null, activityId)}
      importAll
      redirectTo={`/spisebordet/activities/${activityId}`}
      description="Kopiér skabelonen til en LLM og bed den udfylde JSON. Indsæt et array af datoer, eller et objekt med dates. Alle datoer tilføjes til aktiviteten med det samme."
    />
  );
}
