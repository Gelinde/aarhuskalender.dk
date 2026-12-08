import { finiteCoord } from "@/lib/coords";
import type { FeaturedEvent } from "@/lib/events";

export type ActivityMapItem = {
  slug?: string;
  name: string;
  date?: string;
};

export type ActivityMapPoint = {
  lat: number;
  lng: number;
  items: ActivityMapItem[];
};

function addPoint(
  groups: Map<string, ActivityMapPoint>,
  lat: number,
  lng: number,
  item: ActivityMapItem,
) {
  const key = `${lat.toFixed(5)},${lng.toFixed(5)}`;
  const existing = groups.get(key);
  if (existing) {
    existing.items.push(item);
    return;
  }
  groups.set(key, { lat, lng, items: [item] });
}

export function activityMapPoints(activities: FeaturedEvent[]): ActivityMapPoint[] {
  const groups = new Map<string, ActivityMapPoint>();

  for (const activity of activities) {
    if (activity.places && activity.places.length > 0) {
      for (const place of activity.places) {
        addPoint(groups, place.lat, place.lng, {
          slug: activity.slug,
          name: activity.name,
          date: place.name,
        });
      }
      continue;
    }

    if (activity.lat == null || activity.lng == null) continue;
    addPoint(groups, activity.lat, activity.lng, {
      slug: activity.slug,
      name: activity.name,
      date: activity.date,
    });
  }

  return [...groups.values()];
}

export function venueMapPoints(
  places: { name: string; lat: unknown; lng: unknown }[],
): ActivityMapPoint[] {
  const groups = new Map<string, ActivityMapPoint>();

  for (const place of places) {
    const lat = finiteCoord(place.lat);
    const lng = finiteCoord(place.lng);
    if (lat == null || lng == null) continue;
    addPoint(groups, lat, lng, { name: place.name });
  }

  return [...groups.values()];
}
