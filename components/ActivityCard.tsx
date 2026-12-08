import RemoteImage from "@/components/RemoteImage";
import Link from "next/link";
import { Calendar, Coins } from "lucide-react";
import type { FeaturedEvent } from "@/lib/events";

export type ActivityCardLayout = "grid" | "list";

function priceLabel(price: string) {
  return price;
}

function GridCard({
  activity,
  className,
}: {
  activity: FeaturedEvent;
  className?: string;
}) {
  return (
    <article className={`relative aspect-[3/4] overflow-hidden ${className ?? "rounded-3xl"}`}>
      <RemoteImage
        src={activity.image}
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
          src={activity.image}
          alt=""
          fill
          sizes="(max-width: 768px) 100vw, 32rem"
          className="object-cover scale-110 blur-lg"
        />
      </div>

      {activity.price ? (
        <p className="absolute top-3 right-3 z-10 flex items-center gap-1 rounded-full bg-white/95 px-2.5 py-1 text-xs font-medium text-black">
          <Coins className="size-3.5" aria-hidden />
          {priceLabel(activity.price)}
        </p>
      ) : null}

      <div className="absolute inset-x-0 bottom-0">
        <div
          className="absolute inset-0 bg-gradient-to-t from-black/65 to-transparent"
          aria-hidden
        />
        <div className="relative px-4 pb-4 pt-12 text-white">
          <h3 className="wrap-break-word hyphens-auto text-base leading-snug tracking-normal text-white sm:text-xl">
            {activity.name}
          </h3>
          {activity.date ? (
            <p className="mt-1.5 flex items-center gap-1.5 text-xs text-white/80">
              <Calendar className="size-3.5 shrink-0" aria-hidden />
              {activity.date}
            </p>
          ) : null}
        </div>
      </div>
    </article>
  );
}

function ListCard({ activity }: { activity: FeaturedEvent }) {
  return (
    <article className="grid grid-cols-[8.5rem_minmax(0,1fr)] overflow-hidden rounded-3xl bg-white sm:grid-cols-[13rem_minmax(0,1fr)]">
      <div className="p-4 pr-2 sm:p-5 sm:pr-2.5">
        <div className="relative aspect-[4/3] overflow-hidden rounded-xl">
          <RemoteImage
            src={activity.image}
            alt=""
            fill
            sizes="(max-width: 640px) 7.5rem, 11rem"
            className="object-cover"
          />
        </div>
      </div>
      <div className="flex min-w-0 flex-col justify-center p-4 pl-2 sm:p-5 sm:pl-2.5">
        <h3 className="wrap-break-word hyphens-auto text-lg leading-snug tracking-normal sm:text-2xl">
          {activity.name}
        </h3>
        {activity.date || activity.price ? (
          <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
            {activity.date ? (
              <p className="flex items-center gap-1.5">
                <Calendar className="size-3.5 shrink-0" aria-hidden />
                {activity.date}
              </p>
            ) : null}
            {activity.price ? (
              <p className="flex items-center gap-1.5">
                <Coins className="size-3.5 shrink-0" aria-hidden />
                {priceLabel(activity.price)}
              </p>
            ) : null}
          </div>
        ) : null}
        {activity.description ? (
          <p className="mt-2 line-clamp-3 text-base">{activity.description}</p>
        ) : null}
      </div>
    </article>
  );
}

export default function ActivityCard({
  activity,
  layout = "grid",
  className,
  tabIndex,
}: {
  activity: FeaturedEvent;
  layout?: ActivityCardLayout;
  className?: string;
  tabIndex?: number;
}) {
  return (
    <Link href={`/${activity.slug}`} className="block" tabIndex={tabIndex}>
      {layout === "list" ? (
        <ListCard activity={activity} />
      ) : (
        <GridCard activity={activity} className={className} />
      )}
    </Link>
  );
}
