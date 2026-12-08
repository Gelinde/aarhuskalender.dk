import { notFound } from "next/navigation";
import { deleteActivity } from "@/app/spisebordet/actions";
import ActivityCalendarActions from "@/components/admin/ActivityCalendarActions";
import ActivityForm from "@/components/admin/ActivityForm";
import ActivityJsonImport from "@/components/admin/ActivityJsonImport";
import DeleteButton from "@/components/admin/DeleteButton";
import PageHeader from "@/components/admin/PageHeader";
import {
  getActivity,
  listActivityCategoryIds,
  listActivityVenues,
  listActivityWeekdays,
  listAllVenueSources,
  listCategories,
  listOccurrences,
  listVenues,
} from "@/lib/admin/queries";

export const maxDuration = 120;

export default async function EditActivityPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ dates?: string | string[] }>;
}) {
  const { id } = await params;
  const { dates } = await searchParams;
  const datesValue = Array.isArray(dates) ? dates[0] : dates;
  const datesCount = Number(datesValue);
  const [
    activity,
    venues,
    categories,
    selectedCategoryIds,
    occurrences,
    weekdays,
    places,
    venueSources,
  ] = await Promise.all([
    getActivity(id),
    listVenues(),
    listCategories("activity"),
    listActivityCategoryIds(id),
    listOccurrences(id),
    listActivityWeekdays(id),
    listActivityVenues(id),
    listAllVenueSources(),
  ]);

  if (!activity) notFound();

  const hasSource = places.some((place) => place.source_id) || Boolean(activity.source_id);

  return (
    <main>
      <PageHeader
        title={activity.name}
        action={
          <div className="flex flex-wrap items-center gap-3">
            <ActivityCalendarActions
              activityId={activity.id}
              hasSource={hasSource}
              isDraft={activity.status === "draft"}
            />
            <ActivityJsonImport />
            <DeleteButton action={deleteActivity} id={activity.id} />
          </div>
        }
      />
      {datesValue === "0" ? (
        <p className="mb-6 rounded-2xl bg-white px-5 py-4">Ingen nye datoer i kalenderen.</p>
      ) : null}
      {Number.isFinite(datesCount) && datesCount > 0 ? (
        <p className="mb-6 rounded-2xl bg-white px-5 py-4">
          Tilføjede {datesCount} {datesCount === 1 ? "dato" : "datoer"} fra kalenderen.
        </p>
      ) : null}
      <ActivityForm
        activity={activity}
        venues={venues}
        categories={categories}
        selectedCategoryIds={selectedCategoryIds}
        weekdays={weekdays}
        places={places}
        occurrences={occurrences}
        venueSources={venueSources}
      />
    </main>
  );
}
