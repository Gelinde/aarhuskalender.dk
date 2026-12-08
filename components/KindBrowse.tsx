import ActivityListing from "@/components/ActivityListing";
import type { FeaturedEvent } from "@/lib/events";

export default function KindBrowse({
  activities,
  categories,
  activeSlug = null,
  emptyLabel,
  showDates = true,
  showKinds = false,
}: {
  activities: FeaturedEvent[];
  categories: { slug: string; name: string }[];
  activeSlug?: string | null;
  emptyLabel: string;
  showDates?: boolean;
  showKinds?: boolean;
}) {
  return (
    <ActivityListing
      activities={activities}
      categories={categories}
      activeSlug={activeSlug}
      emptyLabel={emptyLabel}
      showDates={showDates}
      showKinds={showKinds}
    />
  );
}
