import RemoteImage from "@/components/RemoteImage";
import { Coins, MapPin, Star } from "lucide-react";
import type { Place } from "@/lib/places";

export default function PlaceCard({ place }: { place: Place }) {
  return (
    <article className="relative grid overflow-hidden rounded-2xl bg-white md:grid-cols-[22rem_1fr]">
      {place.wolt && (
        <div className="pointer-events-none absolute top-0 right-0 z-10 h-24 w-24 overflow-hidden">
          <p className="absolute top-5 -right-8 flex w-36 items-center justify-center bg-[#00c2e8] py-1 pl-[0.2em] text-xs font-medium uppercase tracking-[0.2em] text-white rotate-45">
            Wolt
          </p>
        </div>
      )}
      <div className="p-6 md:pr-3">
        <div className="relative aspect-[16/10] overflow-hidden rounded-xl md:aspect-auto md:h-full md:min-h-64">
          <RemoteImage
            src={place.image}
            alt=""
            fill
            sizes="(max-width: 768px) 100vw, 22rem"
            className="object-cover"
          />
        </div>
      </div>
      <div className="flex flex-col justify-center p-6 pt-0 md:pt-6 md:pl-3">
        <h2 className="text-3xl tracking-normal">{place.name}</h2>
        <p className="mt-4 text-lg">{place.description}</p>
        <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 text-base">
          <p className="flex items-center gap-1.5">
            <Star className="size-5 fill-current text-amber-400" aria-hidden />
            {place.rating.toLocaleString("da-DK", {
              minimumFractionDigits: 1,
              maximumFractionDigits: 1,
            })}
          </p>
          <p className="flex items-center gap-1.5">
            <Coins className="size-5 shrink-0" aria-hidden />
            {place.price.toLocaleString("da-DK", {
              style: "currency",
              currency: "DKK",
              maximumFractionDigits: 0,
            })}
          </p>
          <p className="flex min-w-0 items-center gap-2">
            <MapPin className="size-5 shrink-0" aria-hidden />
            <span className="truncate">{place.address}</span>
          </p>
        </div>
      </div>
    </article>
  );
}
