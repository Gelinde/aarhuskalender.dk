"use client";

import JsonImportModal from "@/components/admin/JsonImportModal";
import { ACTIVITY_JSON_EXAMPLE, activityValuesFromObject } from "@/lib/admin/activity-json";

export default function ActivityJsonImport() {
  return (
    <JsonImportModal
      formId="activity-form"
      example={ACTIVITY_JSON_EXAMPLE}
      parse={activityValuesFromObject}
      description="Kopiér skabelonen til en LLM og bed den udfylde JSON. Indsæt ét objekt — formularen udfyldes, så du kan gennemgå og gemme selv. Flere forestillinger = flere objekter i dates. Felter der starter med _ ignoreres."
    />
  );
}
