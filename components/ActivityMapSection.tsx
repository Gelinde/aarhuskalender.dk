"use client";

import dynamic from "next/dynamic";
import type { FeaturedEvent } from "@/lib/events";
import { activityMapPoints } from "@/lib/public/activity-map";

const ActivityMap = dynamic(() => import("./ActivityMap"), {
  ssr: false,
  loading: () => <div className="size-full bg-background" />,
});

export default function ActivityMapSection({ activities }: { activities: FeaturedEvent[] }) {
  const points = activityMapPoints(activities);
  if (points.length === 0) return null;

  return (
    <section
      aria-label="Kort over aktiviteter"
      className="relative isolate z-0 h-[70vh] min-h-[24rem] w-full overflow-hidden"
    >
      <ActivityMap points={points} />
    </section>
  );
}
