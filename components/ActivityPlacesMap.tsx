"use client";

import dynamic from "next/dynamic";
import type { ActivityMapPoint } from "@/lib/public/activity-map";

const ActivityMap = dynamic(() => import("./ActivityMap"), {
  ssr: false,
  loading: () => <div className="size-full bg-background" />,
});

export default function ActivityPlacesMap({ points }: { points: ActivityMapPoint[] }) {
  if (points.length === 0) return null;

  return (
    <div className="overflow-hidden rounded-3xl bg-white">
      <div className="relative aspect-[4/3]">
        <div className="absolute inset-0">
          <ActivityMap points={points} />
        </div>
      </div>
    </div>
  );
}
