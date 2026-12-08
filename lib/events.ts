export type Event = {
  id: string;
  slug: string;
  name: string;
  date: string;
  startsAt: string;
  address: string;
  price: string;
  image: string;
};

import type { ActivityKind, OpeningHour, WeeklySlot } from "@/lib/types";

export type FeaturedEvent = {
  id: string;
  slug: string;
  name: string;
  description: string;
  price: string;
  image: string;
  category: string;
  categorySlugs: string[];
  kinds: ActivityKind[];
  date?: string;
  startsAt?: string;
  occurrenceStarts?: string[];
  hours?: OpeningHour[];
  weekdays?: WeeklySlot[];
  sortAt?: number;
  special?: boolean;
  lat?: number;
  lng?: number;
  places?: { lat: number; lng: number; name: string }[];
};
