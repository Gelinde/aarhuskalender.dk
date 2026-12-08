import FeaturedEventCard from "@/components/FeaturedEventCard";
import HeroSection from "@/components/HeroSection";
import SectionHeading from "@/components/SectionHeading";
import TicketSlider from "@/components/TicketSlider";
import type { FeaturedEvent } from "@/lib/events";
import { listFeaturedCards, listHeroActivities, listLatestTickets } from "@/lib/public/queries";
import { Metadata } from "next";

function FeaturedMasonry({
  items,
  columnCount,
  className,
}: {
  items: FeaturedEvent[];
  columnCount: number;
  className: string;
}) {
  const columns = Array.from({ length: columnCount }, (_, col) =>
    items.filter((_, i) => i % columnCount === col),
  );

  return (
    <div className={className}>
      {columns.map((column, col) => (
        <ul
          key={col}
          className={`flex flex-col gap-element ${columnCount === 3 && col === 1 ? "mt-8" : ""}`}
        >
          {column.map((event) => (
            <li key={event.id}>
              <FeaturedEventCard event={event} />
            </li>
          ))}
        </ul>
      ))}
    </div>
  );
}

export const metadata: Metadata = {
  title: "Aarhus Kalender - Alt der sker i Aarhus samlet ét sted",
  description:
    "Find noget at lave i Aarhus med vores kalender. Find aktiviteter, oplevelser og seværdigheder i Aarhus.",
};

export default async function Home() {
  const [tickets, featured, hero] = await Promise.all([
    listLatestTickets(),
    listFeaturedCards(),
    listHeroActivities(),
  ]);

  return (
    <main>
      <HeroSection activities={hero} />

      {tickets.length > 0 ? (
        <section className="relative z-20 -mt-6 pt-section section-space sm:-mt-10 lg:-mt-14">
          <h2 className="container mx-auto mb-10 max-w-3xl text-center">
            Senest tilføjede aktiviteter i Aarhus
          </h2>
          <div className="flex flex-col gap-element">
            <TicketSlider events={tickets} />
            <TicketSlider events={tickets} reverse />
          </div>
        </section>
      ) : null}

      {featured.length > 0 ? (
        <section className="container section-space">
          <SectionHeading
            title="Fremhævede aktiviteter"
            description="Et udvalg af de aktiviteter, vi synes du skal opleve lige nu — fra kunst og byliv til historiske steder."
            href="/aktiviteter"
            linkLabel="Se alle aktiviteter"
          />

          <FeaturedMasonry columnCount={1} items={featured} className="grid gap-element md:hidden" />
          <FeaturedMasonry
            columnCount={2}
            items={featured}
            className="hidden grid-cols-2 gap-element md:grid xl:hidden"
          />
          <FeaturedMasonry
            columnCount={3}
            items={featured}
            className="hidden grid-cols-3 gap-element xl:grid"
          />
        </section>
      ) : null}
    </main>
  );
}
