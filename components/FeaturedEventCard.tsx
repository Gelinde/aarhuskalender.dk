import RemoteImage from "@/components/RemoteImage";
import Link from "next/link";
import { Coins } from "lucide-react";
import type { FeaturedEvent } from "@/lib/events";

export default function FeaturedEventCard({ event }: { event: FeaturedEvent }) {
  return (
    <Link href={`/${event.slug}`} className="block">
      <article className="relative aspect-[3/4] overflow-hidden rounded-3xl">
        <RemoteImage
          src={event.image}
          alt=""
          fill
          sizes="(max-width: 768px) 100vw, 32rem"
          className="object-cover"
        />
        <div
          className="pointer-events-none absolute inset-0 [mask-image:linear-gradient(to_top,black_0%,transparent_58%)] [-webkit-mask-image:linear-gradient(to_top,black_0%,transparent_58%)]"
          aria-hidden
        >
          <RemoteImage
            src={event.image}
            alt=""
            fill
            sizes="(max-width: 768px) 100vw, 32rem"
            className="object-cover scale-110 blur-lg"
          />
        </div>

        {event.price ? (
          <div className="absolute top-4 right-4 z-10 flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-sm font-medium text-black">
            <Coins className="size-4" aria-hidden />
            {event.price}
          </div>
        ) : null}

        <div className="absolute inset-x-0 bottom-0">
          <div
            className="absolute inset-0 bg-gradient-to-t from-black/70 to-transparent"
            aria-hidden
          />
          <div className="relative px-6 pb-6 pt-16 text-white">
            <h3 className="text-3xl tracking-normal text-white">{event.name}</h3>
            <p className="mt-2 text-sm text-white/90">{event.description}</p>
          </div>
        </div>
      </article>
    </Link>
  );
}
