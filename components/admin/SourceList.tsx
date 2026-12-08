import { checkSource, deleteSource, saveSource } from "@/app/spisebordet/actions";
import DeleteButton from "@/components/admin/DeleteButton";
import { Field } from "@/components/admin/Field";
import SourceJsonImport from "@/components/admin/SourceJsonImport";
import VenueScan from "@/components/admin/VenueScan";
import type { Source } from "@/lib/types";

function checkedLabel(value: string | null) {
  if (!value) return "Ikke tjekket";
  return new Date(value).toLocaleString("da-DK", {
    timeZone: "Europe/Copenhagen",
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function hostname(url: string) {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

export default function SourceList({
  venueId,
  sources,
  activities = [],
}: {
  venueId: string;
  sources: Source[];
  activities?: { id: string; name: string; source_id: string | null }[];
}) {
  const add = saveSource.bind(null, venueId);

  return (
    <section className="mt-10">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-2xl tracking-normal">Kilder</h2>
        <div className="flex flex-wrap items-center gap-3">
          <VenueScan venueId={venueId} enabled={sources.length > 0} />
          <SourceJsonImport venueId={venueId} />
        </div>
      </div>
      <p className="mb-4 text-sm">
        Kalendersider for stedet. Vælg dem på aktiviteten under Steder. Tjek kalender opdaterer
        datoer på aktiviteter der bruger kilden, og opretter kladder fra kilder uden aktivitet.
      </p>
      {sources.length > 0 ? (
        <ul className="mb-6 flex flex-col gap-element">
          {sources.map((source) => {
            const linked = activities.filter((activity) => activity.source_id === source.id);
            return (
            <li
              key={source.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-white px-5 py-4"
            >
              <div>
                <a href={source.url} target="_blank" rel="noreferrer" className="underline">
                  {source.name}
                </a>
                <p className="text-sm">{hostname(source.url)}</p>
                {source.notes ? <p className="mt-1 text-sm">{source.notes}</p> : null}
                <p className="mt-1 text-sm">
                  {linked.length > 0
                    ? `Bruges af ${linked.map((activity) => activity.name).join(", ")}`
                    : "Ikke knyttet til en aktivitet"}
                </p>
                <p className="mt-1 text-sm">{checkedLabel(source.last_checked_at)}</p>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <form action={checkSource}>
                  <input type="hidden" name="id" value={source.id} />
                  <input type="hidden" name="venue_id" value={venueId} />
                  <button type="submit" className="text-sm underline">
                    Tjekket
                  </button>
                </form>
                <DeleteButton
                  action={deleteSource}
                  id={source.id}
                  extra={{ venue_id: venueId }}
                />
              </div>
            </li>
            );
          })}
        </ul>
      ) : (
        <p className="mb-6">Ingen kilder endnu.</p>
      )}

      <form action={add} className="flex flex-col gap-4 rounded-2xl bg-white p-6">
        <p className="font-heading text-lg font-bold tracking-wide">Tilføj kilde</p>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Navn" name="name" />
          <Field label="Link" name="url" required />
        </div>
        <Field label="Note">
          <textarea name="notes" rows={2} className="admin-input" />
        </Field>
        <button type="submit" className="btn self-start">
          Tilføj
        </button>
      </form>
    </section>
  );
}
