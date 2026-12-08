import RemoteImage from "@/components/RemoteImage";
import Link from "next/link";
import { Calendar, Coins, MapPin } from "lucide-react";
import type { Event } from "@/lib/events";

export default function CalendarItemCard({ event }: { event: Event }) {
  return (
    <Link href={`/${event.slug}`} className="block">
      <article className="rounded-2xl bg-white">
        <div className="p-6">
          <div className="relative aspect-[16/10] overflow-hidden rounded-xl">
            <RemoteImage
              src={event.image}
              alt=""
              fill
              sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
              className="object-cover"
            />
            {event.price ? (
              <div className="absolute top-4 right-4 z-10 flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-sm font-medium text-black">
                <Coins className="size-4" aria-hidden />
                {event.price}
              </div>
            ) : null}
          </div>
        </div>
        <div className="p-6 pt-0">
          <h3 className="text-3xl tracking-normal">{event.name}</h3>
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <p className="flex items-center gap-1.5 rounded-full bg-background px-3 py-1.5 text-xs font-medium">
              <Calendar className="size-3.5 shrink-0" aria-hidden />
              {event.date}
            </p>
            <p className="flex min-w-0 items-center gap-1.5 rounded-full bg-background px-3 py-1.5 text-xs font-medium">
              <MapPin className="size-3.5 shrink-0" aria-hidden />
              <span className="truncate">{event.address}</span>
            </p>
          </div>
        </div>
      </article>
    </Link>
  );
}
