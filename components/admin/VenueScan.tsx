"use client";

import { useFormStatus } from "react-dom";
import { scanVenueCalendar } from "@/app/spisebordet/actions";

function ScanButton({ enabled }: { enabled: boolean }) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      className="btn"
      disabled={!enabled || pending}
      title={
        enabled
          ? "Læser kilderne: nye kladder hvis de ikke er knyttet, ellers nye datoer"
          : "Tilføj mindst én kilde først"
      }
    >
      {pending ? "Tjekker kalender…" : "Tjek kalender"}
    </button>
  );
}

export default function VenueScan({ venueId, enabled }: { venueId: string; enabled: boolean }) {
  const action = scanVenueCalendar.bind(null, venueId);
  return (
    <form action={action}>
      <ScanButton enabled={enabled} />
    </form>
  );
}
