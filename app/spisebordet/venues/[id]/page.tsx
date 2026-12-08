import { notFound } from "next/navigation";
import { deleteVenue } from "@/app/spisebordet/actions";
import DeleteButton from "@/components/admin/DeleteButton";
import PageHeader from "@/components/admin/PageHeader";
import SourceList from "@/components/admin/SourceList";
import VenueActivities from "@/components/admin/VenueActivities";
import VenueForm from "@/components/admin/VenueForm";
import VenueJsonImport from "@/components/admin/VenueJsonImport";
import {
  getVenue,
  listAreas,
  listVenueActivitySummaries,
  listVenueHours,
  listVenueSources,
  listVenueTags,
} from "@/lib/admin/queries";

export const maxDuration = 120;

export default async function EditVenuePage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ scan?: string | string[] }>;
}) {
  const { id } = await params;
  const { scan } = await searchParams;
  const scanValue = Array.isArray(scan) ? scan[0] : scan;
  const [venue, hours, areas, sources, activities, tagSuggestions] = await Promise.all([
    getVenue(id),
    listVenueHours(id),
    listAreas(),
    listVenueSources(id),
    listVenueActivitySummaries(id),
    listVenueTags(),
  ]);
  if (!venue) notFound();

  return (
    <main>
      <PageHeader
        title={venue.name}
        action={
          <div className="flex flex-wrap items-center gap-3">
            <VenueJsonImport formId="venue-form" areas={areas} />
            <DeleteButton action={deleteVenue} id={venue.id} />
          </div>
        }
      />
      {scanValue === "0" ? (
        <p className="mb-6 rounded-2xl bg-white px-5 py-4">
          Ingen nye datoer i kalenderen. Kilderne er markeret som tjekket.
        </p>
      ) : null}
      <VenueForm venue={venue} hours={hours} areas={areas} tagSuggestions={tagSuggestions} />
      <VenueActivities activities={activities} />
      <SourceList venueId={venue.id} sources={sources} activities={activities} />
    </main>
  );
}
