import { addOccurrence, deleteOccurrence } from "@/app/spisebordet/actions";
import ActivityCalendarActions from "@/components/admin/ActivityCalendarActions";
import DeleteButton from "@/components/admin/DeleteButton";
import { Field } from "@/components/admin/Field";
import OccurrenceJsonImport from "@/components/admin/OccurrenceJsonImport";
import type { ActivityOccurrence, PublishStatus } from "@/lib/types";

export default function OccurrenceList({
  activityId,
  occurrences,
  hasSource = false,
  status = "draft",
}: {
  activityId: string;
  occurrences: ActivityOccurrence[];
  hasSource?: boolean;
  status?: PublishStatus;
}) {
  const add = addOccurrence.bind(null, activityId);

  return (
    <section className="mt-10">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-2xl tracking-normal">Datoer</h2>
        <div className="flex flex-wrap items-center gap-3">
          <ActivityCalendarActions
            activityId={activityId}
            hasSource={hasSource}
            isDraft={status === "draft"}
          />
          <OccurrenceJsonImport activityId={activityId} />
        </div>
      </div>
      <p className="mb-4 text-sm">
        Til konkrete events. Faste ugentlige tider sættes under åbningstider ovenfor.
        {hasSource
          ? ""
          : " Vælg en kalender på aktiviteten for at hente datoer fra stedets kilde."}
      </p>
      {occurrences.length > 0 ? (
        <ul className="mb-6 flex flex-col gap-element">
          {occurrences.map((occurrence) => (
            <li
              key={occurrence.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-white px-5 py-4"
            >
              <p>
                {new Date(occurrence.starts_at).toLocaleString("da-DK", {
                  timeZone: "Europe/Copenhagen",
                })}
                {occurrence.label ? ` · ${occurrence.label}` : ""}
              </p>
              <DeleteButton
                action={deleteOccurrence}
                id={occurrence.id}
                extra={{ activity_id: activityId }}
              />
            </li>
          ))}
        </ul>
      ) : (
        <p className="mb-6">Ingen datoer endnu.</p>
      )}

      <form action={add} className="flex flex-col gap-4 rounded-2xl bg-white p-6">
        <p className="font-heading text-lg font-bold tracking-wide">Tilføj dato</p>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Start" name="starts_at" type="datetime-local" required />
          <Field label="Slut" name="ends_at" type="datetime-local" />
          <Field label="Label" name="label" />
        </div>
        <button type="submit" className="btn self-start">
          Tilføj
        </button>
      </form>
    </section>
  );
}
