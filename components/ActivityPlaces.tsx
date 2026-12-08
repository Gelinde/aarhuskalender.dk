import { parseHttpUrl } from "@/lib/http-url";
import { formatAddress, formatEventWhen, formatPrice, formatTodayHours, formatWeeklyWhen } from "@/lib/public/format";
import type { ActivityPlace } from "@/lib/public/queries";

function placeWhen(place: ActivityPlace) {
  const next = place.occurrences.find((occurrence) => new Date(occurrence.starts_at).getTime() >= Date.now());
  if (next) return formatEventWhen(next.starts_at);
  return formatWeeklyWhen(place.weekdays) ?? (place.hours.length > 0 ? formatTodayHours(place.hours) : null);
}

function placePrice(place: ActivityPlace) {
  return formatPrice(place);
}

export default function ActivityPlaces({ places }: { places: ActivityPlace[] }) {
  if (places.length <= 1) return null;

  return (
    <section className="mt-10">
      <h2 className="text-2xl">Steder</h2>
      <div className="mt-4 overflow-hidden rounded-2xl bg-white">
        <table className="w-full max-md:block text-left text-base">
          <thead className="max-md:hidden">
            <tr className="border-b border-black/10">
              <th className="px-5 py-3 font-heading font-bold tracking-wide">Sted</th>
              <th className="px-5 py-3 font-heading font-bold tracking-wide">Adresse</th>
              <th className="px-5 py-3 text-right font-heading font-bold tracking-wide">
                Booking
              </th>
            </tr>
          </thead>
          <tbody className="max-md:block">
            {places.map((place) => {
              const ticketUrl = parseHttpUrl(place.ticket_url);
              const when = placeWhen(place);
              const price = placePrice(place);

              return (
                <tr
                  key={place.venue_id}
                  className="border-b border-black/10 last:border-b-0 max-md:block"
                >
                  <td className="px-5 pt-4 pb-1 align-top max-md:block md:py-4">
                    <p className="font-heading font-bold tracking-wide">{place.venue.name}</p>
                    {when ? <p className="mt-1">{when}</p> : null}
                    {place.meeting_point ? <p className="mt-1">{place.meeting_point}</p> : null}
                    {place.note ? <p className="mt-1">{place.note}</p> : null}
                  </td>
                  <td className="px-5 py-1 align-top break-words max-md:block md:py-4">
                    {formatAddress(place.venue)}
                  </td>
                  <td className="px-5 pt-2 pb-4 align-top max-md:block md:py-4 md:text-right">
                    {ticketUrl ? (
                      <a
                        href={ticketUrl}
                        target="_blank"
                        rel="nofollow noopener"
                        className="btn w-full whitespace-nowrap md:w-auto"
                      >
                        {price || "Book"}
                      </a>
                    ) : (
                      <p>{price}</p>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}
