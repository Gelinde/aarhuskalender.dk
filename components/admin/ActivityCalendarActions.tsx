"use client";

import { useFormStatus } from "react-dom";
import { fillActivityFromSource, refreshActivityDates } from "@/app/spisebordet/actions";

function PendingButton({
  label,
  pendingLabel,
  enabled,
}: {
  label: string;
  pendingLabel: string;
  enabled: boolean;
}) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" className="text-sm underline" disabled={!enabled || pending}>
      {pending ? pendingLabel : label}
    </button>
  );
}

export default function ActivityCalendarActions({
  activityId,
  hasSource,
  isDraft,
}: {
  activityId: string;
  hasSource: boolean;
  isDraft: boolean;
}) {
  if (!hasSource) return null;

  const refresh = refreshActivityDates.bind(null, activityId);
  const fill = fillActivityFromSource.bind(null, activityId);

  return (
    <div className="flex flex-wrap items-center gap-3">
      {isDraft ? (
        <form action={fill}>
          <PendingButton
            enabled
            label="Udfyld fra kalender"
            pendingLabel="Udfylder…"
          />
        </form>
      ) : null}
      <form action={refresh}>
        <PendingButton enabled label="Opdater datoer" pendingLabel="Opdaterer…" />
      </form>
    </div>
  );
}
