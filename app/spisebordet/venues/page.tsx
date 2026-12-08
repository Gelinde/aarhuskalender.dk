import { createVenueFromUrl, deleteSource, importVenues } from "@/app/spisebordet/actions";
import CreateMenu from "@/components/admin/CreateMenu";
import DeleteButton from "@/components/admin/DeleteButton";
import PageHeader from "@/components/admin/PageHeader";
import VenueTable from "@/components/admin/VenueTable";
import { listSources, listVenues } from "@/lib/admin/queries";
import { VENUE_JSON_EXAMPLE } from "@/lib/admin/venue-json";

function hostname(url: string) {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

export const maxDuration = 300;

export default async function AdminVenuesPage() {
  const [venues, unmatched] = await Promise.all([listVenues(), listSources()]);

  return (
    <main>
      <PageHeader
        title="Steder"
        action={
          <CreateMenu
            label="Nyt sted"
            manualHref="/spisebordet/venues/new"
            action={createVenueFromUrl}
            submitLabel="Opret sted"
            jsonExample={VENUE_JSON_EXAMPLE}
            jsonImportMany={importVenues}
            jsonRedirectTo="/spisebordet/venues"
            jsonDescription="Indsæt et objekt eller et array for at oprette steder. Koordinater og område hentes automatisk fra adressen. Tags genbruges hvis de allerede findes."
          />
        }
      />
      {venues.length === 0 ? (
        <p>Ingen steder endnu.</p>
      ) : (
        <VenueTable venues={venues} />
      )}

      {unmatched.length > 0 ? (
        <section className="mt-10">
          <h2 className="mb-4 text-2xl tracking-normal">Kilder uden sted</h2>
          <p className="mb-4 text-sm">
            Disse kilder blev ikke matchet til et sted. Åbn stedet og tilføj linket dér, eller slet
            dem.
          </p>
          <ul className="flex flex-col gap-element">
            {unmatched.map((source) => (
              <li
                key={source.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-white px-5 py-4"
              >
                <div>
                  <a href={source.url} target="_blank" rel="noreferrer" className="underline">
                    {source.name}
                  </a>
                  <p className="text-sm">{hostname(source.url)}</p>
                </div>
                <DeleteButton action={deleteSource} id={source.id} extra={{ venue_id: "" }} />
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </main>
  );
}
