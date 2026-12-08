import type { Metadata } from "next";
import RemoteImage from "@/components/RemoteImage";
import { notFound } from "next/navigation";
import { Calendar } from "lucide-react";
import ActivitySidebar from "@/components/ActivitySidebar";
import ActivityPlaces from "@/components/ActivityPlaces";
import JsonLd from "@/components/JsonLd";
import { venueMapPoints } from "@/lib/public/activity-map";
import { formatAddress, formatEventWhen, formatListingPrice, formatPlaceCount, formatWeeklyWhen } from "@/lib/public/format";
import { activityJsonLd } from "@/lib/public/json-ld";
import { getPublishedBySlug, upcomingOccurrences } from "@/lib/public/queries";
import { activityMetadata } from "@/lib/public/seo";

type Props = {
  params: Promise<{ slug: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const activity = await getPublishedBySlug(slug);
  if (!activity) return { title: "Ikke fundet" };
  return activityMetadata(activity);
}

export default async function ActivityPage({ params }: Props) {
  const { slug } = await params;
  const activity = await getPublishedBySlug(slug);
  if (!activity) notFound();

  const manyPlaces = activity.places.length > 1;
  const primary = activity.places[0] ?? null;
  const nextWhen = activity.nextOccurrence
    ? formatEventWhen(activity.nextOccurrence.starts_at)
    : formatWeeklyWhen(activity.weekdays) ??
    (manyPlaces ? formatPlaceCount(activity.places.length) : null);
  const priceLabel = formatListingPrice(activity.places.length > 0 ? activity.places : [activity]);
  const address = formatAddress(primary?.venue ?? activity.venue, primary?.meeting_point ?? activity.meeting_point);
  const upcoming = upcomingOccurrences(activity);
  const website =
    activity.website ?? primary?.website ?? primary?.venue.website ?? activity.venue?.website ?? null;
  const scheduled =
    (primary?.weekdays.length ?? 0) > 0 || (primary?.occurrences.length ?? 0) > 0;

  return (
    <main className="section-space">
      <JsonLd data={activityJsonLd(activity)} />
      <div className="grid items-start gap-element lg:grid-cols-[minmax(0,1fr)_26rem] lg:gap-10 lg:pt-header 2xl:container 2xl:pt-section">
        <article>
          <div className="relative flex min-h-[50svh] flex-col justify-end overflow-hidden px-4 pt-32 pb-24 lg:aspect-[16/10] lg:min-h-0 lg:rounded-br-3xl lg:px-0 lg:pt-0 lg:pb-0 2xl:rounded-3xl">
            <RemoteImage
              src={activity.cover_image_url}
              alt=""
              fill
              sizes="(max-width: 1024px) 100vw, (max-width: 1536px) 70vw, 60rem"
              className="object-cover"
              priority
            />
            <div
              className="absolute inset-0 bg-gradient-to-t from-black/70 to-transparent"
              aria-hidden
            />
            <div className="relative z-10 lg:absolute lg:inset-x-6 lg:bottom-6">
              <h1 className="text-white">{activity.name}</h1>
              {nextWhen ? (
                <p className="mt-2 flex items-center gap-1.5 text-sm text-white/80">
                  <Calendar className="size-3.5 shrink-0" aria-hidden />
                  {nextWhen}
                </p>
              ) : null}
            </div>
          </div>

          <div className="relative z-10 max-lg:-mt-16 max-lg:rounded-t-4xl max-lg:bg-background max-lg:px-4 max-lg:pt-8 lg:px-6 2xl:px-0">
            <p className="lg:mt-8">{activity.excerpt}</p>

            {activity.body ? (
              <div className="mt-10 whitespace-pre-wrap">{activity.body}</div>
            ) : null}

            {upcoming.length > 0 ? (
              <section className="mt-10">
                <h2 className="text-2xl">Datoer</h2>
                <ul className="mt-4 flex flex-col gap-2">
                  {upcoming.map((occurrence) => (
                    <li key={occurrence.id} className="rounded-2xl bg-white px-4 py-3 text-base">
                      {formatEventWhen(occurrence.starts_at)}
                      {occurrence.label ? ` · ${occurrence.label}` : ""}
                      {manyPlaces
                        ? ` · ${activity.places.find((place) => place.venue_id === occurrence.venue_id)?.venue.name ?? ""}`
                        : ""}
                    </li>
                  ))}
                </ul>
              </section>
            ) : activity.occurrences.length > 0 ? (
              <p className="mt-10">Ingen kommende datoer endnu.</p>
            ) : null}

            <ActivityPlaces places={activity.places} />
          </div>
        </article>

        <div className="max-lg:px-4 lg:pr-4 2xl:pr-0">
          <ActivitySidebar
            venueName={
              manyPlaces
                ? formatPlaceCount(activity.places.length)
                : (primary?.venue.name ?? activity.venue?.name)
            }
            address={manyPlaces ? null : address}
            lat={
              manyPlaces
                ? null
                : primary
                  ? Number(primary.venue.lat)
                  : activity.venue
                    ? Number(activity.venue.lat)
                    : null
            }
            lng={
              manyPlaces
                ? null
                : primary
                  ? Number(primary.venue.lng)
                  : activity.venue
                    ? Number(activity.venue.lng)
                    : null
            }
            website={manyPlaces ? null : website}
            ticketUrl={manyPlaces ? null : activity.ticket_url ?? primary?.ticket_url}
            priceLabel={priceLabel}
            hours={manyPlaces || scheduled ? [] : activity.hours.length > 0 ? activity.hours : primary?.hours ?? []}
            weeklyLabel={formatWeeklyWhen(activity.weekdays)}
            mapPoints={
              manyPlaces
                ? venueMapPoints(
                  activity.places.map((place) => ({
                    name: place.venue.name,
                    lat: place.venue.lat,
                    lng: place.venue.lng,
                  })),
                )
                : undefined
            }
          />
        </div>
      </div>
    </main>
  );
}
