import Link from "next/link";
import { PUBLISH_STATUSES } from "@/lib/types";

export default function VenueActivities({
  activities,
}: {
  activities: { id: string; name: string; status: string }[];
}) {
  return (
    <section className="mt-10">
      <h2 className="mb-4 text-2xl tracking-normal">Aktiviteter</h2>
      {activities.length > 0 ? (
        <ul className="flex flex-col gap-element">
          {activities.map((activity) => {
            const status =
              PUBLISH_STATUSES.find((item) => item.value === activity.status)?.label ??
              activity.status;
            return (
              <li key={activity.id} className="rounded-2xl bg-white px-5 py-4">
                <Link href={`/spisebordet/activities/${activity.id}`} className="underline">
                  {activity.name}
                </Link>
                <p className="mt-1 text-sm">{status}</p>
              </li>
            );
          })}
        </ul>
      ) : (
        <p>Stedet er ikke tilføjet på nogen aktivitet endnu.</p>
      )}
    </section>
  );
}
