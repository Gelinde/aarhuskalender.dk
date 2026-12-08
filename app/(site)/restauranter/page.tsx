import type { Metadata } from "next";
import PlaceListing from "@/components/PlaceListing";
import PageTitle from "@/components/PageTitle";
import SeoText from "@/components/SeoText";
import { listPublishedPlaces } from "@/lib/public/queries";

export const metadata: Metadata = {
  title: "Bedste restauranter & takeaway i Aarhus",
  description:
    "Caféer, restauranter og steder vi godt kan lide — fra street food på Godsbanen til pasta i Latinerkvarteret.",
};

export default async function MadOgDrikkePage() {
  const places = await listPublishedPlaces();
  const cuisines = [...new Set(places.flatMap((place) => place.categories))].sort((a, b) =>
    a.localeCompare(b, "da"),
  );

  return (
    <main>
      <div className="container section-space">
        <PageTitle
          title="Restauranter & takeaway i Aarhus"
          description="Her finder du en oversigt restauranter og takeaway steder i Aarhus. De restauranter og caféer vi selv har prøvet, vil have en bedømmelse og en pris. Du er velkommen til at anbefale os nogle restauranter eller caféer du synes godt om."
        />
        <PlaceListing
          places={places}
          cuisines={cuisines}
          emptyLabel="Ingen anmeldelser endnu."
        />
      </div>
      <SeoText
        columns={[
          {
            title: "Spisesteder i Aarhus",
            text: "Fra street food på Godsbanen til pasta i Latinerkvarteret, caféer i midtbyen og takeaway når du hellere vil hjem. Her er et overblik over restauranter og steder at spise i Aarhus — ikke hele byen, men dem vi kender og kan stå inde for.",
          },
          {
            title: "Pris, køkken og beliggenhed",
            text: "Brug filtrene til at sortere efter køkken, prisniveau eller om der er Wolt. Hvert sted har adresse, og de steder vi selv har spist, har en bedømmelse og en pris, så du hurtigt kan se om det passer til aftenen.",
          },
          {
            title: "Anbefal et sted",
            text: "Listen er vores egne besøg og de steder, vi synes hører til et ærligt overblik. Mangler din favorit? Send gerne en anbefaling — så kigger vi forbi, og kalenderen bliver bedre for alle, der skal spise i byen.",
          },
        ]}
      />
    </main>
  );
}
