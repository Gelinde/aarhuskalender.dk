import { Calendar, Coins, Globe, MapPin, Ticket } from "lucide-react";
import ActivityPlacesMap from "@/components/ActivityPlacesMap";
import { parseHttpUrl } from "@/lib/http-url";
import type { ActivityMapPoint } from "@/lib/public/activity-map";
import { formatClock } from "@/lib/public/format";
import type { OpeningHour } from "@/lib/types";
import { WEEKDAYS } from "@/lib/types";

function hostLabel(url: string) {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

function hourLabel(hour: OpeningHour) {
  if (hour.is_closed) return "Lukket";
  if (hour.opens && hour.closes) return `${formatClock(hour.opens)}–${formatClock(hour.closes)}`;
  return "Åbent";
}

export default function ActivitySidebar({
  venueName,
  address,
  lat,
  lng,
  website,
  ticketUrl,
  priceLabel,
  hours,
  weeklyLabel,
  mapPoints,
}: {
  venueName?: string | null;
  address?: string | null;
  lat?: number | null;
  lng?: number | null;
  website?: string | null;
  ticketUrl?: string | null;
  priceLabel?: string | null;
  hours: OpeningHour[];
  weeklyLabel?: string | null;
  mapPoints?: ActivityMapPoint[];
}) {
  const hasCoords = lat != null && lng != null && Number.isFinite(lat) && Number.isFinite(lng);
  const mapsQuery = hasCoords ? `${lat},${lng}` : address;
  const embedSrc =
    mapsQuery && mapsQuery.length > 0
      ? `https://www.google.com/maps?q=${encodeURIComponent(mapsQuery)}&hl=da&z=16&output=embed`
      : null;
  const safeWebsite = parseHttpUrl(website);
  const safeTicketUrl = parseHttpUrl(ticketUrl);
  const multiMap = mapPoints && mapPoints.length > 0;

  return (
    <aside className="flex flex-col gap-element lg:sticky lg:top-header lg:gap-10 lg:pt-element 2xl:pt-0">
      {multiMap ? (
        <ActivityPlacesMap points={mapPoints} />
      ) : hasCoords && embedSrc ? (
        <div className="overflow-hidden rounded-3xl bg-white">
          <div className="relative aspect-[4/3]">
            <iframe
              title="Kort"
              src={embedSrc}
              className="absolute inset-0 size-full border-0"
              allowFullScreen
              loading="lazy"
              referrerPolicy="strict-origin-when-cross-origin"
            />
          </div>
        </div>
      ) : null}

      <div className="rounded-3xl bg-white px-6 py-5">
        <p className="font-heading text-xl font-bold tracking-wide">{venueName ?? "Sted"}</p>
        <div className="mt-4 flex flex-col gap-3">
          {address ? (
            <p className="flex items-start gap-2">
              <MapPin className="mt-1 size-5 shrink-0" aria-hidden />
              <span>{address}</span>
            </p>
          ) : null}
          {priceLabel ? (
            <p className="flex items-center gap-2">
              <Coins className="size-5 shrink-0" aria-hidden />
              {priceLabel}
            </p>
          ) : null}
          {weeklyLabel ? (
            <p className="flex items-start gap-2">
              <Calendar className="mt-1 size-5 shrink-0" aria-hidden />
              <span>{weeklyLabel}</span>
            </p>
          ) : null}
          {safeWebsite ? (
            <a
              href={safeWebsite}
              target="_blank"
              rel="nofollow noopener"
              className="flex items-center gap-2 hover:underline"
            >
              <Globe className="size-5 shrink-0" aria-hidden />
              {hostLabel(safeWebsite)}
            </a>
          ) : null}
        </div>
        {safeTicketUrl ? (
          <a
            href={safeTicketUrl}
            target="_blank"
            rel="nofollow noopener"
            className="btn mt-5 w-full gap-1.5"
          >
            <Ticket className="size-4" aria-hidden />
            Køb billet
          </a>
        ) : null}
      </div>

      {hours.length > 0 ? (
        <div className="rounded-3xl bg-white px-6 py-5">
          <p className="font-heading text-xl font-bold tracking-wide">Åbningstider</p>
          <ul className="mt-4 flex flex-col gap-2">
            {WEEKDAYS.map((day) => {
              const hour = hours.find((item) => item.weekday === day.weekday);
              if (!hour) return null;
              return (
                <li key={day.weekday} className="flex justify-between gap-3">
                  <span className="font-medium text-black">{day.label}</span>
                  <span>{hourLabel(hour)}</span>
                </li>
              );
            })}
          </ul>
        </div>
      ) : null}
    </aside>
  );
}
