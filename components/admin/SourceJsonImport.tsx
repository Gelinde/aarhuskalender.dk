"use client";

import { importSources } from "@/app/spisebordet/actions";
import JsonImportModal from "@/components/admin/JsonImportModal";
import { SOURCE_JSON_EXAMPLE, sourceValuesFromObject } from "@/lib/admin/source-json";

export default function SourceJsonImport({ venueId }: { venueId: string }) {
  return (
    <JsonImportModal
      example={SOURCE_JSON_EXAMPLE}
      importMany={importSources.bind(null, venueId)}
      importAll
      redirectTo={`/spisebordet/venues/${venueId}`}
      description="Indsæt et array af kilder, eller ét objekt. Linket er påkrævet. Kilderne vises kun i admin."
    />
  );
}
