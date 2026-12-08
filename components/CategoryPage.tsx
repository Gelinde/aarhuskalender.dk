import ActivityCard from "@/components/ActivityCard";
import type { FeaturedEvent } from "@/lib/events";

export default function CategoryPage({
  title,
  description,
  events,
}: {
  title: string;
  description: string;
  events: FeaturedEvent[];
}) {
  return (
    <main className="container pt-section section-space">
      <h1>{title}</h1>
      <p className="mt-4 max-w-3xl text-zinc-600">{description}</p>
      <ul className="mt-10 grid gap-element sm:grid-cols-2 xl:grid-cols-3">
        {events.map((event) => (
          <li key={event.id}>
            <ActivityCard activity={event} />
          </li>
        ))}
      </ul>
    </main>
  );
}
